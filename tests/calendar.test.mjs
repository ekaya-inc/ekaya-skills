import { test } from "node:test";
import assert from "node:assert/strict";
import { postgresAvailable, setup } from "./helpers.mjs";
import { psql } from "../scripts/lib/sql.mjs";
import { prepare, serve } from "../scripts/preview.mjs";
import { findChrome, launch } from "../scripts/lib/browser.mjs";

const skip = postgresAvailable();
const EXAMPLE = "examples/content-calendar";

const shift = (day, n) => { const d = new Date(day + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dayOf = (row) => String(row.on_date).slice(0, 10);
const itemsOf = (rows) => rows.filter((row) => row.id);
/** The database's own today, and the Monday the sample data counts its weeks from. */
function clock(schema) {
  const [today, monday] = psql("SELECT current_date, date_trunc('week', current_date)::date", { searchPath: schema }).trim().split("|");
  return { today, monday };
}
const NOBODY_IS_LATE = "1990-01-01"; // a "today" before every item, so a read returns the range and nothing else

test("calendar: one read answers with the range's items, every category and status, and what is overdue", { skip }, () => {
  const { example, run } = setup(EXAMPLE);
  const { today, monday } = clock(example.schema);

  const week = run("calendar", { from: monday, to: shift(monday, 6), today }).rows;
  const categories = [...new Map(week.map((r) => [r.category_key, r.category_position])).entries()].sort((a, b) => a[1] - b[1]);
  assert.deepEqual(categories.map(([key]) => key), ["newsletter", "linkedin", "blog", "video", "podcast"]);
  const statuses = [...new Map(week.map((r) => [r.status_key, r])).values()].sort((a, b) => a.status_position - b.status_position);
  assert.deepEqual(statuses.map((r) => [r.status_key, r.status_kind]),
    [["idea", "open"], ["drafted", "open"], ["scheduled", "open"], ["published", "done"], ["dropped", "dropped"]]);

  assert.equal(itemsOf(week).filter((r) => dayOf(r) >= monday).length, 7, "seven items are planned for the current week");
  const overdue = itemsOf(week).filter((r) => dayOf(r) < monday);
  assert.deepEqual(overdue.map((r) => r.title).sort(), ["A year of retainers, in numbers", "Carousel: the kickoff checklist",
    "Ep 23: Subscriptions for designers with Lena Okoro", "What a discovery call should cover"],
    "open items from earlier weeks come back whatever the range, and nothing else from before it does");
  assert.ok(overdue.every((r) => r.status_kind === "open"));

  const busyDay = shift(monday, 9);
  assert.equal(itemsOf(run("calendar", { from: busyDay, to: busyDay, today: NOBODY_IS_LATE }).rows).length, 5, "next week's Wednesday holds five items");

  const all = itemsOf(run("calendar", { from: shift(monday, -35), to: shift(monday, 41), today }).rows);
  assert.equal(all.length, 47);
  assert.equal(new Set(all.map((r) => r.id)).size, 47, "an item that is both in the range and overdue is returned once");
  const perCategory = Object.fromEntries(["newsletter", "linkedin", "blog", "video", "podcast"].map((key) => [key, all.filter((r) => r.category_key === key).length]));
  assert.deepEqual(perCategory, { newsletter: 12, linkedin: 14, blog: 8, video: 5, podcast: 8 });
  assert.equal(all.filter((r) => r.status_kind === "dropped").length, 2);

  const empty = run("calendar", { from: "2100-01-01", to: "2100-01-31", today: NOBODY_IS_LATE }).rows;
  assert.equal(itemsOf(empty).length, 0);
  assert.equal(empty.length, 25, "an empty range still lists every category with every status: five times five rows");
  assert.equal(itemsOf(run("calendar", { from: "2100-01-01", to: "2100-01-31", today }).rows).length, 4, "only the overdue items");
});

test("calendar: a move answers with the stored row, and a stale move changes nothing", { skip }, () => {
  const { example, run } = setup(EXAMPLE);
  const { monday } = clock(example.schema);
  const tuesday = shift(monday, 1), thursday = shift(monday, 3);
  const on = (day) => itemsOf(run("calendar", { from: day, to: day, today: NOBODY_IS_LATE }).rows).map((r) => r.title).sort();
  const item = itemsOf(run("calendar", { from: tuesday, to: tuesday, today: NOBODY_IS_LATE }).rows).find((r) => r.category_key === "newsletter");
  assert.equal(item.title, "Issue 43: A calmer plan for busy weeks");

  const moved = run("moveItem", { item_id: item.id, from_date: tuesday, to_date: thursday });
  assert.equal(moved.rows_affected, 1);
  assert.deepEqual([moved.rows[0].id, dayOf(moved.rows[0]), moved.rows[0].title, moved.rows[0].category_key, moved.rows[0].status_key],
    [item.id, thursday, item.title, "newsletter", item.status_key]);
  assert.deepEqual(on(tuesday), ["Why my proposals have three options"]);
  assert.deepEqual(on(thursday), ["A simple way to price rush work", "Issue 43: A calmer plan for busy weeks"]);

  const stale = run("moveItem", { item_id: item.id, from_date: tuesday, to_date: shift(monday, 5) });
  assert.equal(stale.rows_affected, 0, "a move from a day the item has already left changes nothing");
  assert.deepEqual(stale.rows, []);
  assert.deepEqual(on(shift(monday, 5)), []);
});

test("calendar: add, edit, set status and archive, each answering with what was stored", { skip }, () => {
  const { example, run } = setup(EXAMPLE);
  const { today } = clock(example.schema);
  const overdueNow = () => itemsOf(run("calendar", { from: "2100-01-01", to: "2100-01-31", today }).rows);

  const added = run("addItem", { title: "Guest post for the Tidewater letter", on_date: shift(today, -2), category_key: "blog", status_key: "idea",
    notes: null, url: "https://tidewater.example/guest" });
  assert.equal(added.rows_affected, 1);
  const row = added.rows[0];
  assert.deepEqual([row.title, dayOf(row), row.category_key, row.status_key, row.notes, row.url],
    ["Guest post for the Tidewater letter", shift(today, -2), "blog", "idea", null, "https://tidewater.example/guest"]);
  assert.equal(overdueNow().length, 5, "an open item dated before today is overdue");

  const done = run("setStatus", { item_id: row.id, status_key: "published" });
  assert.deepEqual([done.rows_affected, done.rows[0].status_key, dayOf(done.rows[0])], [1, "published", shift(today, -2)]);
  assert.equal(overdueNow().length, 4, "once it is done it is no longer overdue");
  assert.throws(() => run("setStatus", { item_id: row.id, status_key: "nonsense" }), /foreign key/, "a status the calendar does not have is refused");
  assert.throws(() => run("addItem", { title: "  ", on_date: today, category_key: "blog", status_key: "idea", notes: null, url: null }), /check constraint/);
  assert.throws(() => run("addItem", { title: "No such channel", on_date: today, category_key: "radio", status_key: "idea", notes: null, url: null }), /foreign key/);

  const edited = run("editItem", { item_id: row.id, title: "Guest post: Tidewater", on_date: shift(today, 3), category_key: "newsletter", notes: "Send by Friday", url: null });
  assert.equal(edited.rows_affected, 1);
  assert.deepEqual([edited.rows[0].title, dayOf(edited.rows[0]), edited.rows[0].category_key, edited.rows[0].status_key, edited.rows[0].notes, edited.rows[0].url],
    ["Guest post: Tidewater", shift(today, 3), "newsletter", "published", "Send by Friday", null], "an edit leaves the status alone");

  const archived = run("archiveItem", { item_id: row.id });
  assert.deepEqual([archived.rows_affected, archived.rows[0].id], [1, row.id]);
  assert.equal(run("archiveItem", { item_id: row.id }).rows_affected, 0, "archiving twice changes nothing");
  assert.equal(itemsOf(run("calendar", { from: shift(today, 3), to: shift(today, 3), today }).rows).some((r) => r.id === row.id), false);
  assert.equal(run("moveItem", { item_id: row.id, from_date: shift(today, 3), to_date: today }).rows_affected, 0, "an archived item cannot be moved");
  assert.equal(run("setStatus", { item_id: row.id, status_key: "idea" }).rows_affected, 0);
  assert.equal(run("editItem", { item_id: row.id, title: "Back again", on_date: today, category_key: "blog", notes: null, url: null }).rows_affected, 0);
});

test("calendar: a Request cannot reach another calendar's items", { skip }, () => {
  const { example, run } = setup(EXAMPLE);
  const { today } = clock(example.schema);
  psql(`INSERT INTO calendar_categories (calendar_key, category_key, name, position) VALUES ('launches', 'milestone', 'Milestone', 1);
    INSERT INTO calendar_statuses (calendar_key, status_key, name, position, kind) VALUES ('launches', 'planned', 'Planned', 1, 'open'), ('launches', 'idea', 'Idea', 2, 'open');
    INSERT INTO calendar_items (calendar_key, title, on_date, category_key, status_key) VALUES ('launches', 'Public beta', current_date - 3, 'milestone', 'planned');`,
  { searchPath: example.schema });
  const other = psql("SELECT id FROM calendar_items WHERE calendar_key = 'launches'", { searchPath: example.schema }).trim();

  const rows = run("calendar", { from: shift(today, -10), to: shift(today, 10), today }).rows;
  assert.equal(rows.some((r) => r.id === other || r.category_key === "milestone" || r.status_key === "planned"), false,
    "neither the other calendar's overdue item nor its categories and statuses come back");
  assert.equal(run("moveItem", { item_id: other, from_date: shift(today, -3), to_date: today }).rows_affected, 0);
  assert.equal(run("setStatus", { item_id: other, status_key: "idea" }).rows_affected, 0);
  assert.equal(run("editItem", { item_id: other, title: "Taken over", on_date: today, category_key: "blog", notes: null, url: null }).rows_affected, 0);
  assert.equal(run("archiveItem", { item_id: other }).rows_affected, 0);
  assert.throws(() => run("calendar", { calendar_key: "launches", from: today, to: today, today }), /undeclared parameter/);
});

/* Every read and every change counts against a Project's daily Requests, so the page is held to a budget:
   one read to load, nothing to look around, one write per change. */
const noChrome = findChrome() ? false : "Chrome is not installed (set CHROME to its path)";
test("calendar: the page spends one Request to load, none to look around and one per change", { skip: skip || noChrome }, async () => {
  const example = prepare(EXAMPLE);
  const server = await serve(example, 0);
  const calls = [];
  server.prependListener("request", (req) => {
    const hit = /\/requests\/([^/]+)\/execute$/.exec(req.url || "");
    if (hit) calls.push((example.requests.find((r) => r.id === hit[1]) || { key: hit[1] }).key);
  });
  const url = `http://127.0.0.1:${server.address().port}/`;
  const ready = "document.querySelectorAll('.ek-cal-item, .ek-cal-dot').length > 0 && !document.querySelector('.ek-loading')";
  const chip = "[...document.querySelectorAll('.ek-cal-item')].find((el) => el.textContent.includes('Issue 43'))";
  const browser = await launch();
  try {
    const page = await browser.page({ width: 1440, height: 900 });
    await page.goto(url);
    await page.until(ready);
    assert.deepEqual(calls, ["calendar"], "loading the page is one read");

    await page.click(".ek-cal-nav button[title='Next month']");
    await page.sleep(300);
    await page.click(".ek-cal-nav button[title='Previous month']");
    await page.sleep(300);
    await page.click(".ek-seg button[data-view=agenda]");
    await page.sleep(200);
    await page.click(".ek-seg button[data-view=month]");
    await page.until(ready);
    assert.deepEqual(calls, ["calendar"], "stepping to the next month and back, and switching views, reads nothing");

    await page.evaluate(chip + ".click()");
    await page.until("!!document.querySelector('.ek-drawer[open]')");
    assert.equal(await page.evaluate("document.querySelector('.ek-drawer h2').textContent"), "Issue 43: A calmer plan for busy weeks");
    await page.evaluate("document.querySelector('.ek-drawer').close()");
    assert.deepEqual(calls, ["calendar"], "opening an item reads nothing");

    const from = await page.evaluate(`(() => { const el = ${chip}; const r = el.getBoundingClientRect(); return { x: r.left + 40, y: r.top + r.height / 2, day: el.closest('.ek-cal-day').dataset.date }; })()`);
    const target = shift(from.day, 2);
    const to = await page.evaluate(`(() => { const r = document.querySelector('.ek-cal-day[data-date="${target}"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.bottom - 16 }; })()`);
    await page.drag(from, to);
    await page.until("!!document.querySelector('.ek-toast')");
    assert.deepEqual(calls, ["calendar", "moveItem"], "dragging an item to another day is one write and no read");
    assert.match(await page.evaluate("document.querySelector('.ek-toast').textContent"), /^Moved to /);
    assert.equal(await page.evaluate(`${chip}.closest('.ek-cal-day').dataset.date`), target, "the page shows the item on its new day");
    const stored = psql("SELECT on_date FROM calendar_items WHERE title LIKE 'Issue 43%'", { searchPath: example.schema }).trim();
    assert.equal(stored, target, "and the database agrees");

    assert.equal(await page.evaluate("document.documentElement.scrollWidth > innerWidth"), false);
    assert.deepEqual(page.errors, []);
    await page.close();

    const phone = await browser.page({ width: 390, height: 844, touch: true });
    await phone.goto(url);
    await phone.until(ready);
    assert.equal(await phone.evaluate("document.querySelectorAll('.ek-cal-week .ek-cal-day').length % 7"), 0, "the month keeps seven columns on a phone");
    assert.equal(await phone.evaluate("document.documentElement.scrollWidth > innerWidth"), false, "nothing overflows sideways at 390px");
    assert.deepEqual(phone.errors, []);
    await phone.close();
  } finally {
    await browser.close();
    if (server.closeAllConnections) server.closeAllConnections();
    server.close();
  }
});
