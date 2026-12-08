import { test } from "node:test";
import assert from "node:assert/strict";
import { postgresAvailable, setup } from "./helpers.mjs";
import { psql } from "../scripts/lib/sql.mjs";
import { serve } from "../scripts/preview.mjs";
import { launch, findChrome } from "../scripts/lib/browser.mjs";

const skip = postgresAvailable();
const EXAMPLE = "examples/customer-retention";

/** A day worked out by the database, so the tests and the Requests agree on what today is. */
const day = (expression) => psql(`SELECT (${expression})::date`).trim();
const monthStart = (monthsAgo, plusDays = 0) => day(`(date_trunc('month', current_date) - make_interval(months => ${monthsAgo}))::date + ${plusDays}`);
const weekStart = (weeksAgo, plusDays = 0) => day(`(date_trunc('week', current_date) - make_interval(weeks => ${weeksAgo}))::date + ${plusDays}`);

/** Fold retention rows into { cohort_start: { size, active: [per period], partial: [per period] } }, for one segment or for everyone. */
function triangle(rows, segment) {
  const cohorts = {};
  for (const row of rows) {
    if (segment !== undefined && row.segment !== segment) continue;
    const key = String(row.cohort_start).slice(0, 10);
    const cohort = cohorts[key] || (cohorts[key] = { size: 0, active: [], partial: [] });
    if (row.period === 0) cohort.size += row.size;
    cohort.active[row.period] = (cohort.active[row.period] || 0) + row.active;
    cohort.partial[row.period] = row.is_partial;
  }
  return cohorts;
}

test("cohorts: the monthly triangle is the sample data, worked out by hand", { skip }, () => {
  const { run } = setup(EXAMPLE);
  const rows = run("retention", { grain: "month", periods: 12 }).rows;
  const all = triangle(rows);
  const ages = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0];

  // Ten cohorts, oldest first. A cohort that is n months old has periods 0 to n: nothing from the future.
  assert.deepEqual(Object.keys(all), ages.map((n) => monthStart(n)));
  assert.deepEqual(ages.map((n) => all[monthStart(n)].active.length), ages.map((n) => n + 1));
  assert.deepEqual(ages.slice(0, 9).map((n) => all[monthStart(n)].size), [60, 70, 70, 80, 90, 90, 100, 110, 110]);

  // The oldest cohort is 30 Starter, 18 Plus and 12 Pro customers with no lift (see seed.sql):
  //   month 1: floor(30 * 58%) + floor(18 * 72%) + floor(12 * 86%) = 17 + 12 + 10 = 39
  //   month 3: floor(30 * 39%) + floor(18 * 55%) + floor(12 * 74%) = 11 +  9 +  8 = 28
  //   month 8: floor(30 * 25%) + floor(18 * 39%) + floor(12 * 62%) =  7 +  7 +  7 = 21
  const oldest = all[monthStart(9)];
  assert.deepEqual([oldest.active[0], oldest.active[1], oldest.active[3], oldest.active[8]], [60, 39, 28, 21]);
  const starter = triangle(rows, "Starter")[monthStart(9)];
  assert.deepEqual([starter.size, starter.active[1], starter.active[3], starter.active[8]], [30, 17, 11, 7]);
  const pro = triangle(rows, "Pro")[monthStart(9)];
  assert.deepEqual([pro.size, pro.active[1], pro.active[5], pro.active[8]], [12, 10, 8, 7], "86%, 67% and 62% of 12, rounded down");

  // Four months ago: 45 Starter, 27 Plus, 18 Pro, lift 6.
  //   month 1: floor(45 * 64%) + floor(27 * 78%) + floor(18 * 92%) = 28 + 21 + 16 = 65
  //   month 2: floor(45 * 52%) + floor(27 * 68%) + floor(18 * 85%) = 23 + 18 + 15 = 56
  //   month 3: floor(45 * 45%) + floor(27 * 61%) + floor(18 * 80%) = 20 + 16 + 14 = 50
  assert.deepEqual(all[monthStart(4)].active.slice(0, 4), [90, 65, 56, 50]);
  // Two months ago: 55 Starter, 33 Plus, 22 Pro, lift 8: floor(55 * 66%) + floor(33 * 80%) + floor(22 * 94%) = 36 + 26 + 20 = 82
  assert.equal(all[monthStart(2)].active[1], 82);

  for (const [key, cohort] of Object.entries(all)) {
    assert.equal(cohort.active[0], cohort.size, `${key}: everyone counts as active in the month they joined`);
    cohort.active.forEach((active) => assert.ok(active <= cohort.size));
    cohort.partial.forEach((partial, period) => assert.equal(partial, period === cohort.active.length - 1, `${key}: only the month in progress is partial`));
  }
  // The month in progress can only undercount. For the oldest cohort it ends at 7 + 6 + 7 = 20 (24%, 38% and 61%).
  assert.ok(oldest.active[9] <= 20);
});

test("cohorts: weekly cohorts start on Monday and go back as far as asked", { skip }, () => {
  const { run } = setup(EXAMPLE);
  const all = triangle(run("retention", { grain: "week", periods: 4 }).rows);
  const keys = Object.keys(all);
  assert.ok(keys.length >= 4 && keys.length <= 5, "four finished weeks, and this week once somebody has joined in it");
  assert.equal(keys[0], weekStart(4));
  for (const [n, key] of [[4, weekStart(4)], [3, weekStart(3)], [2, weekStart(2)], [1, weekStart(1)]]) {
    assert.equal(new Date(key + "T00:00:00Z").getUTCDay(), 1, `${key} is a Monday`);
    assert.equal(all[key].active.length, n + 1);
    assert.equal(all[key].active[0], all[key].size);
    assert.deepEqual(all[key].partial, [...Array(n).fill(false), true]);
  }
  // Asking for more than there is, or for nonsense, is bounded rather than an error.
  const monthly = (periods) => Object.keys(triangle(run("retention", { grain: "month", periods }).rows)).length;
  assert.equal(monthly(1000), 10);
  assert.equal(monthly(0), 2);
});

test("cohorts: people added and days recorded build a triangle that can be checked by hand", { skip }, () => {
  const { run } = setup(EXAMPLE);
  const handmade = () => triangle(run("retention", { grain: "month", periods: 12 }).rows, "Handmade");

  // Ada and Ben joined two months ago, Cy last month. Ada came back last month and today. Ben was only ever
  // active in the month he joined. Cy has no activity at all.
  const added = run("addMember", { member_key: "ada", joined_on: monthStart(2, 2), segment: "Handmade" });
  assert.equal(added.rows_affected, 1);
  assert.deepEqual([added.rows[0].member_key, String(added.rows[0].joined_on).slice(0, 10), added.rows[0].segment], ["ada", monthStart(2, 2), "Handmade"]);
  run("addMember", { member_key: "ben", joined_on: monthStart(2, 19), segment: "Handmade" });
  run("addMember", { member_key: "cy", joined_on: monthStart(1, 9), segment: "Handmade" });
  assert.equal(run("recordActivity", { member_key: "ada", active_on: monthStart(1, 4) }).rows_affected, 1);
  const today = run("recordActivity", { member_key: "ada", active_on: null });
  assert.equal(String(today.rows[0].active_on).slice(0, 10), day("current_date"), "with no day given, the day recorded is today");
  assert.equal(run("recordActivity", { member_key: "ben", active_on: monthStart(2, 24) }).rows_affected, 1);

  const expected = {
    [monthStart(2)]: { size: 2, active: [2, 1, 1], partial: [false, false, true] },
    [monthStart(1)]: { size: 1, active: [1, 0], partial: [false, true] },
  };
  assert.deepEqual(handmade(), expected, "period 0 needs no activity; a period nobody came back in is 0, not missing");

  // Recording is safe to repeat, and never invents a person.
  assert.equal(run("recordActivity", { member_key: "ada", active_on: monthStart(1, 4) }).rows_affected, 0);
  assert.equal(run("recordActivity", { member_key: "nobody", active_on: null }).rows_affected, 0);
  // A day that has not happened yet adds no period and counts for nothing.
  assert.equal(run("recordActivity", { member_key: "cy", active_on: day("current_date + 40") }).rows_affected, 1);
  assert.deepEqual(handmade(), expected);

  // Adding someone again keeps the day they first joined; the segment changes only when one is given.
  const again = run("addMember", { member_key: "ada", joined_on: day("current_date"), segment: null }).rows[0];
  assert.deepEqual([String(again.joined_on).slice(0, 10), again.segment], [monthStart(2, 2), "Handmade"]);
  assert.deepEqual(handmade(), expected);
  assert.equal(run("addMember", { member_key: "ben", joined_on: null, segment: "Moved" }).rows[0].segment, "Moved");
  assert.deepEqual(handmade()[monthStart(2)], { size: 1, active: [1, 1, 1], partial: [false, false, true] }, "Ben left the segment, Ada remains");

  // Weeks: Dee joined on the Monday two weeks ago and Eli on the Sunday that ends that week, so they share a
  // cohort. Dee was active that Sunday (still week 0) and the Monday after (week 1). Nobody has been back this week.
  run("addMember", { member_key: "dee", joined_on: weekStart(2), segment: "By week" });
  run("addMember", { member_key: "eli", joined_on: weekStart(2, 6), segment: "By week" });
  run("recordActivity", { member_key: "dee", active_on: weekStart(2, 6) });
  run("recordActivity", { member_key: "dee", active_on: weekStart(1) });
  assert.deepEqual(triangle(run("retention", { grain: "week", periods: 12 }).rows, "By week"),
    { [weekStart(2)]: { size: 2, active: [2, 1, 0], partial: [false, false, true] } });
});

test("cohorts: a Request takes only what it declares", { skip }, () => {
  const { run } = setup(EXAMPLE);
  assert.throws(() => run("retention", { grain: "day", periods: 12 }), /must be one of/);
  assert.throws(() => run("retention", { grain: "month" }), /missing required parameter/);
  assert.throws(() => run("retention", { grain: "month", periods: 12, group_key: "other" }), /undeclared parameter/);
});

test("cohorts: the page reads once per load, and its filters read nothing", { skip: skip || (findChrome() ? false : "Chrome is not installed") }, async () => {
  const { example } = setup(EXAMPLE);
  const server = await serve(example, 0);
  let executions = 0;
  server.on("request", (request) => { if (request.method === "POST" && request.url.endsWith("/execute")) executions += 1; });
  const browser = await launch();
  const url = `http://127.0.0.1:${server.address().port}/`;
  const ready = "document.querySelectorAll('.ek-co-chip').length > 0 && !document.querySelector('.ek-loading')";
  const cell = (row, column) => `document.querySelectorAll('.ek-co-rows tr')[${row}].querySelector('td[data-col="${column}"]')`;
  try {
    const page = await browser.page({ width: 1280, height: 800, scale: 1 });
    await page.goto(url);
    await page.until(ready);
    assert.equal(executions, 1, "loading the page is one read");
    assert.match(await page.evaluate(`${cell(0, 1)}.getAttribute('aria-label')`), /39 of 60 customers/, "the grid shows the cell worked out by hand");

    // Focusing a cell shows its numbers and lights up its headers.
    await page.evaluate(`${cell(0, 1)}.focus()`);
    assert.equal(await page.evaluate("document.querySelector('.ek-tip').hidden"), false);
    assert.match(await page.evaluate("document.querySelector('.ek-tip').textContent"), /65%.*39 of 60/);
    assert.equal(await page.evaluate("document.querySelectorAll('th.ek-co-on').length"), 2);

    // Segment, share or people, and the view are all worked out from the rows already read.
    await page.evaluate("(() => { const s = document.querySelector('.ek-co-filters select'); s.value = 'Pro'; s.dispatchEvent(new Event('change', { bubbles: true })); })()");
    assert.match(await page.evaluate(`${cell(0, 1)}.getAttribute('aria-label')`), /10 of 12 customers/);
    await page.click(".ek-co-filters button[data-value=people]");
    assert.equal(await page.evaluate(`${cell(0, 1)}.textContent`), "10");
    await page.click(".ek-seg button[data-view=curves]");
    await page.until("document.querySelector('.ek-co-chart svg')");
    await page.click(".ek-seg button[data-view=grid]");
    await page.click(".ek-co-filters button[data-value=share]");
    assert.equal(executions, 1, "segment, share or people, and Grid or Curves read nothing");

    // Weeks are one more read, kept in memory after that.
    await page.click(".ek-co-filters button[data-value=week]");
    await page.until("document.querySelector('.ek-co-grid thead th[data-col]').textContent === 'Week 0' && !document.querySelector('.ek-loading')");
    assert.equal(executions, 2);
    await page.click(".ek-co-filters button[data-value=month]");
    await page.click(".ek-co-filters button[data-value=week]");
    await page.click(".ek-co-filters button[data-value=month]");
    assert.equal(await page.evaluate("document.querySelector('.ek-co-grid thead th[data-col]').textContent"), "Month 0");
    assert.equal(executions, 2, "switching back and forth costs nothing");
    assert.deepEqual(page.errors, []);
    await page.close();

    // On a phone the grid scrolls inside its own frame; the page does not.
    const phone = await browser.page({ width: 390, height: 844, scale: 1, touch: true });
    await phone.goto(url);
    await phone.until(ready);
    assert.equal(await phone.evaluate("document.documentElement.scrollWidth <= innerWidth"), true);
    assert.equal(await phone.evaluate("(() => { const wrap = document.querySelector('.ek-co-wrap'); return wrap.scrollWidth > wrap.clientWidth; })()"), true);
    assert.deepEqual(phone.errors, []);
  } finally {
    await browser.close();
    server.closeAllConnections();
    server.close();
  }
});
