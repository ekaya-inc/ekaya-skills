import { test } from "node:test";
import assert from "node:assert/strict";
import { postgresAvailable, setup } from "./helpers.mjs";
import { psql } from "../scripts/lib/sql.mjs";
import { serve } from "../scripts/preview.mjs";
import { launch, findChrome } from "../scripts/lib/browser.mjs";

const skip = postgresAvailable();
const EXAMPLE = "examples/acquisition-funnel";

// The sample data, as examples/acquisition-funnel/seed.sql states it: people per channel who got at least as far
// as Visited, Signed up, Activated and Paying.
const SEED = {
  "Organic search": [430, 172, 95, 38],
  "Newsletter": [190, 99, 61, 28],
  "Referral": [150, 105, 76, 44],
  "Paid search": [300, 96, 45, 14],
  "Paid social": [260, 39, 13, 2],
  "Podcast sponsorship": [74, 30, 16, 6],
};

/** { channel: [reached per stage, in stage order] } from the rows of a flows read. */
function byChannel(rows) {
  const out = {};
  for (const row of [...rows].sort((a, b) => a.position - b.position)) (out[row.channel] ||= []).push(row.reached);
  return out;
}
const spendOf = (rows, channel) => rows.find((r) => r.channel === channel).spend;

test("flow: one read returns every channel at every stage, counting people up to the furthest stage they reached", { skip }, () => {
  const { run } = setup(EXAMPLE);
  const rows = run("flows", { from: null, to: null }).rows;
  assert.equal(rows.length, 24, "six channels times four stages");
  // A third of the sample people have only their furthest stage recorded, so these totals hold only if a
  // person at Paying is also counted at Signed up and Activated.
  assert.deepEqual(byChannel(rows), SEED);
  const stages = rows.filter((r) => r.channel === "Referral").map((r) => [r.position, r.stage_key, r.stage_name]);
  assert.deepEqual(stages, [[1, "visited", "Visited"], [2, "signed_up", "Signed up"], [3, "activated", "Activated"], [4, "paying", "Paying"]]);
  const total = (i) => Object.values(byChannel(rows)).reduce((sum, reached) => sum + reached[i], 0);
  assert.deepEqual([0, 1, 2, 3].map(total), [1404, 541, 306, 132]);
  // Five months of spend each: 1500 rising by 150, 1600 falling by 100, and a flat 500.
  assert.deepEqual(["Paid search", "Paid social", "Podcast sponsorship", "Referral"].map((c) => spendOf(rows, c)), [9000, 7000, 2500, 0]);
  assert.ok(rows.every((r) => /^\d{4}-\d{2}-\d{2}/.test(r.first_seen_on)), "every channel says when it first brought someone");
});

test("flow: a date range counts only the people who started inside it, and keeps every channel in the answer", { skip }, () => {
  const { run, example } = setup(EXAMPLE);
  const [from, to] = psql("SELECT current_date - 29, current_date;", { searchPath: example.schema }).trim().split("|");
  const recent = run("flows", { from, to }).rows;
  // Person i of a channel started (i - 1) mod 120 days ago, so the last 30 days hold 30 people per full 120
  // and up to 30 of the remainder: 430 -> 120, 190 -> 60, 150 -> 60, 300 -> 90, 260 -> 80, 74 -> 30.
  const started = Object.fromEntries(Object.entries(byChannel(recent)).map(([channel, reached]) => [channel, reached[0]]));
  assert.deepEqual(started, { "Organic search": 120, "Newsletter": 60, "Referral": 60, "Paid search": 90, "Paid social": 80, "Podcast sponsorship": 30 });
  for (const reached of Object.values(byChannel(recent))) {
    assert.deepEqual(reached, [...reached].sort((a, b) => b - a), "a later stage never holds more people than the one before");
  }
  assert.ok(spendOf(recent, "Paid search") > 0 && spendOf(recent, "Paid search") < 9000, "a range takes only its part of the spend");

  const before = run("flows", { from: "2000-01-01", to: "2000-01-31" }).rows;
  assert.equal(before.length, 24, "a range with nobody in it still names every channel and stage");
  assert.ok(before.every((r) => r.reached === 0 && r.spend === 0));
  assert.deepEqual(byChannel(run("flows", { from: "2000-01-01", to: null }).rows), SEED, "an empty limit is no limit");
});

test("flow: a month's spend is spread over its days, and recording it again replaces it", { skip }, () => {
  const { run } = setup(EXAMPLE);
  const first = run("recordSpend", { channel: "Paid search", month: "2031-03-15", amount: 310 });
  assert.equal(first.rows_affected, 1);
  assert.deepEqual([String(first.rows[0].month).slice(0, 10), Number(first.rows[0].amount)], ["2031-03-01", 310], "the stored row comes back, on the first of its month");
  // March has 31 days: ten of them carry 10/31 of 310.
  assert.equal(spendOf(run("flows", { from: "2031-03-01", to: "2031-03-10" }).rows, "Paid search"), 100);
  run("recordSpend", { channel: "Paid search", month: "2031-04-01", amount: 300 });
  // The last ten days of March and the first ten of April: 100 + 300 * 10/30.
  assert.equal(spendOf(run("flows", { from: "2031-03-22", to: "2031-04-10" }).rows, "Paid search"), 200);

  const again = run("recordSpend", { channel: "Paid search", month: "2031-03-01", amount: 620 });
  assert.equal(again.rows_affected, 1);
  assert.equal(Number(again.rows[0].amount), 620);
  assert.equal(spendOf(run("flows", { from: "2031-03-01", to: "2031-03-10" }).rows, "Paid search"), 200, "the month holds the new amount, not the sum");

  // Spend on a channel that has brought nobody yet still shows up, with nobody at any stage.
  run("recordSpend", { channel: "Billboard", month: "2031-03-01", amount: 31 });
  const billboard = run("flows", { from: "2031-03-01", to: "2031-03-31" }).rows.filter((r) => r.channel === "Billboard");
  assert.deepEqual(billboard.map((r) => [r.reached, r.spend, String(r.first_seen_on).slice(0, 10)]), Array(4).fill([0, 31, "2031-03-01"]));
});

test("flow: adding a person and recording a stage are safe to repeat", { skip }, () => {
  const { run } = setup(EXAMPLE);
  const added = run("addJourney", { subject: "dana@harbour.example", channel: "Referral", campaign: "Invite link", started_on: null });
  assert.equal(added.rows_affected, 1);
  assert.equal(added.rows[0].channel, "Referral");
  assert.equal(run("addJourney", { subject: "dana@harbour.example", channel: "Paid social", campaign: null, started_on: null }).rows_affected, 0,
    "the same person a second time changes nothing");
  assert.equal(run("addJourney", { subject: "walk-in 17" }).rows[0].channel, "Unknown", "no channel given means Unknown");

  let flows = byChannel(run("flows", {}).rows);
  assert.deepEqual(flows["Referral"], [151, 105, 76, 44], "entering the funnel is reaching its first stage");
  assert.deepEqual(flows["Unknown"], [1, 0, 0, 0]);

  // Only the furthest stage is recorded; the stages before it are implied.
  const paying = run("recordProgress", { subject: "dana@harbour.example", stage_key: "paying" });
  assert.equal(paying.rows_affected, 1);
  assert.equal(paying.rows[0].stage_key, "paying");
  assert.equal(run("recordProgress", { subject: "dana@harbour.example", stage_key: "paying" }).rows_affected, 0, "reaching a stage twice changes nothing");
  assert.deepEqual(byChannel(run("flows", {}).rows)["Referral"], [151, 106, 77, 45]);

  assert.equal(run("recordProgress", { subject: "dana@harbour.example", stage_key: "activated", reached_at: "2031-01-05T10:00:00Z" }).rows_affected, 1);
  assert.deepEqual(byChannel(run("flows", {}).rows)["Referral"], [151, 106, 77, 45], "recording an earlier stage afterwards does not count the person twice");

  assert.equal(run("recordProgress", { subject: "nobody@nowhere.example", stage_key: "paying" }).rows_affected, 0, "a person who was never added");
  assert.equal(run("recordProgress", { subject: "dana@harbour.example", stage_key: "retired" }).rows_affected, 0, "a stage the funnel does not have");
});

test("flow: the optional stages and channels reads agree with the one the app uses", { skip }, () => {
  const { run } = setup(EXAMPLE);
  assert.deepEqual(run("stages").rows.map((s) => s.stage_key), ["visited", "signed_up", "activated", "paying"]);
  const channels = run("channels", {}).rows;
  assert.deepEqual(channels.map((c) => c.channel), ["Referral", "Organic search", "Newsletter", "Paid search", "Podcast sponsorship", "Paid social"],
    "the channel that won the most customers comes first");
  const row = (name) => channels.find((c) => c.channel === name);
  assert.deepEqual(row("Referral"), { channel: "Referral", started: 150, customers: 44, conversion: 0.2933, spend: 0, cost_per_customer: null });
  assert.deepEqual([row("Paid search").cost_per_customer, row("Podcast sponsorship").cost_per_customer, row("Paid social").cost_per_customer],
    [642.86, 416.67, 3500], "9000 / 14, 2500 / 6 and 7000 / 2");
  assert.equal(run("channels", { from: "2000-01-01", to: "2000-01-31" }).rows.length, 0);
});

test("flow: a Request cannot reach another funnel's people or spend", { skip }, () => {
  const { run, example } = setup(EXAMPLE);
  psql(`INSERT INTO funnel_stages (funnel_key, stage_key, name, position) VALUES ('hiring', 'applied', 'Applied', 1), ('hiring', 'paying', 'Hired', 2);
    INSERT INTO funnel_journeys (funnel_key, subject, channel) VALUES ('hiring', 'candidate 1', 'Job board');
    INSERT INTO funnel_spend (funnel_key, channel, month, amount) VALUES ('hiring', 'Job board', '2031-03-01', 400);`, { searchPath: example.schema });
  const rows = run("flows", {}).rows;
  assert.equal(rows.length, 24);
  assert.equal(rows.some((r) => r.channel === "Job board" || r.stage_key === "applied"), false);
  assert.equal(run("recordProgress", { subject: "candidate 1", stage_key: "paying" }).rows_affected, 0, "a person in another funnel is not this funnel's to move");
  assert.equal(run("channels", {}).rows.some((c) => c.channel === "Job board"), false);
  assert.throws(() => run("flows", { funnel_key: "hiring" }), /undeclared parameter/);
});

test("flow: the page reads once per load and once per new date range, and never overflows a phone", { skip: skip || (findChrome() ? false : "Chrome was not found (set CHROME to its path)") }, async () => {
  const { example } = setup(EXAMPLE);
  const server = await serve(example, 0);
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await launch();
  const executions = "performance.getEntriesByType('resource').filter((e) => /\\/execute$/.test(e.name)).length";
  const drawn = "document.querySelectorAll('.ek-fl-plot svg path').length > 10 && document.querySelectorAll('.ek-table tbody tr').length > 0";
  const firstStat = "document.querySelector('.ek-stat-value').textContent";
  try {
    const page = await browser.page({ width: 1440, height: 900 });
    await page.goto(url); await page.until(drawn);
    assert.equal(await page.evaluate(executions), 1, "opening the app is one Request execution");
    assert.equal(await page.evaluate(firstStat), "1,404");
    assert.equal(await page.evaluate("document.querySelectorAll('.ek-table tbody tr').length"), 7, "six channels and their total");

    await page.click(".ek-seg button[data-range='30d']");
    await page.until(firstStat + " === '440'");
    assert.equal(await page.evaluate(executions), 2, "a range not seen yet is one more");
    await page.click(".ek-seg button[data-range='all']");
    await page.until(firstStat + " === '1,404'");
    await page.click(".ek-seg button[data-range='30d']");
    await page.until(firstStat + " === '440'");
    assert.equal(await page.evaluate(executions), 2, "ranges already seen cost nothing");

    // Everyone now started more than 30 days ago: Refresh re-reads once and the page says so and offers the wider range.
    psql("UPDATE funnel_journeys SET started_on = started_on - 60;", { searchPath: example.schema });
    await page.click("button[title='Refresh']");
    await page.until("!!document.querySelector('.ek-empty')");
    assert.equal(await page.evaluate(executions), 3, "Refresh is one read");
    assert.equal(await page.evaluate("document.querySelector('.ek-empty strong').textContent"), "No people started in the last 30 days");
    await page.click(".ek-empty .ek-btn");
    await page.until(drawn + " && " + firstStat + " === '1,404'");
    assert.equal(await page.evaluate(executions), 4);
    assert.deepEqual(page.errors, []);
    await page.close();

    const phone = await browser.page({ width: 390, height: 844, touch: true });
    await phone.goto(url); await phone.until(drawn);
    assert.equal(await phone.evaluate("document.documentElement.scrollWidth > innerWidth"), false, "the page itself does not scroll sideways");
    assert.equal(await phone.evaluate("(() => { const box = document.querySelector('.ek-fl-scroll'); return box.scrollWidth > box.clientWidth; })()"), true,
      "the chart keeps its size and scrolls inside its own container");
    assert.deepEqual(phone.errors, []);
    await phone.close();
  } finally {
    await browser.close();
    server.close();
  }
});
