import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { postgresAvailable, setup } from "./helpers.mjs";
import { loadRequests, execute, psql } from "../scripts/lib/sql.mjs";
import { serve } from "../scripts/preview.mjs";
import { launch, findChrome } from "../scripts/lib/browser.mjs";
import { loadKit } from "../scripts/lib/kit.mjs";

const skip = postgresAvailable();
const EXAMPLE = "examples/weekly-scorecard";
const KEYS = ["mrr", "new-customers", "churned-customers", "qualified-leads", "website-visitors", "cash-in-bank", "hours-billed", "satisfaction"];
const MRR = [9360, 9480, 9480, 9720, 9960, 10080, 10320, 10320, 10680, 10920, 11160, 11400, 11400, 11760, 12080, 12480];

/** A calendar day some days after another, both as "2026-03-09". */
const addDays = (iso, days) => new Date(Date.parse(iso + "T00:00:00Z") + days * 86400000).toISOString().slice(0, 10);
const of = (rows, key) => rows.filter((r) => r.metric_key === key);

/** The kit's own code, loaded without a page: the scorecard's model and wording are plain functions.
    What they return belongs to another realm, so local() copies it before it is compared. */
const local = (value) => JSON.parse(JSON.stringify(value));
function loadScorecard() {
  const kit = loadKit();
  const context = vm.createContext({ window: {}, navigator: { language: "en-US" } });
  for (const filename of ["src/core.js", "src/scorecard.js"]) {
    vm.runInContext(kit.get(filename).toString("utf8"), context, { filename });
  }
  return context.window.Ekaya.scorecard;
}

test("scorecard: one read returns the scorecard, its metrics and sixteen weeks of numbers", { skip }, () => {
  const { run } = setup(EXAMPLE);
  const rows = run("scorecard", { periods: 16 }).rows;
  const { board_name, grain, current_period: monday, first_period } = rows[0];
  assert.deepEqual([board_name, grain], ["Weekly scorecard", "week"]);
  assert.equal(new Date(monday + "T00:00:00Z").getUTCDay(), 1, "the current period starts on a Monday");
  assert.equal(first_period, addDays(monday, -15 * 7));

  assert.deepEqual([...new Set(rows.map((r) => r.metric_key))], KEYS, "metrics come in their order on the scorecard");
  assert.equal(rows.length, 8 * 16 - 3, "three numbers were never logged, and they have no row");
  const mrr = of(rows, "mrr");
  assert.deepEqual(mrr.map((r) => r.value), MRR);
  assert.deepEqual(mrr.map((r) => r.period_start), MRR.map((_, i) => addDays(monday, (i - 15) * 7)), "one row per week, oldest first");
  assert.deepEqual([mrr[0].name, mrr[0].unit, mrr[0].currency, mrr[0].direction, mrr[0].target, mrr[0].target_kind],
    ["Monthly recurring revenue", "currency", "USD", "up", 12000, "at_least"]);
  assert.equal(mrr[15].note, "Juniper Bakery upgraded to the team plan");
  const churn = of(rows, "churned-customers")[0];
  assert.deepEqual([churn.direction, churn.target, churn.target_kind], ["down", 2, "at_most"]);
  assert.equal(of(rows, "satisfaction")[14].value, 93, "a percent is stored in percentage points");

  const visitors = of(rows, "website-visitors");
  assert.equal(visitors.length, 15);
  assert.equal(visitors.some((r) => r.period_start === addDays(monday, -6 * 7)), false, "the week nobody logged has no row");
  assert.equal(visitors.some((r) => r.value === 0), false, "and is not a zero either");
  assert.equal(of(rows, "hours-billed").some((r) => r.period_start === monday), false, "this week's hours are not in yet");
});

test("scorecard: the read is bounded, and a metric with nothing in range still appears", { skip }, () => {
  const { run } = setup(EXAMPLE);
  const one = run("scorecard", { periods: 1 }).rows;
  assert.equal(one.length, 8);
  assert.equal(one.filter((r) => r.period_start === one[0].current_period).length, 6);
  const hours = of(one, "hours-billed");
  assert.deepEqual([hours.length, hours[0].period_start, hours[0].value, hours[0].name], [1, null, null, "Hours billed"]);
  assert.equal(run("scorecard", { periods: 0 }).rows[0].first_period, one[0].current_period, "fewer than one period reads one");

  const many = run("scorecard", { periods: 5000 }).rows;
  assert.equal(many[0].first_period, addDays(many[0].current_period, -103 * 7), "at most 104 periods are read");
  assert.equal(many.length, 8 * 16 - 3);

  for (const key of KEYS) run("archiveMetric", { metric_key: key });
  const empty = run("scorecard", { periods: 12 }).rows;
  assert.equal(empty.length, 1, "a scorecard with no metrics is one row");
  assert.deepEqual([empty[0].board_name, empty[0].grain, empty[0].metric_key], ["Weekly scorecard", "week", null]);
});

test("scorecard: the page lays the rows on the calendar, so a missing week is a gap and never a zero", { skip }, () => {
  const { run } = setup(EXAMPLE);
  const rows = run("scorecard", { periods: 16 }).rows;
  const state = loadScorecard().model(rows);
  const monday = rows[0].current_period;
  assert.deepEqual(local(state.periods), MRR.map((_, i) => addDays(monday, (i - 15) * 7)));
  assert.deepEqual(Array.from(state.metrics, (m) => m.metric_key), KEYS);
  const series = (key) => Array.from(state.periods, (p) => (state.values.has(key + "|" + p) ? state.values.get(key + "|" + p).value : null));
  assert.deepEqual(series("mrr"), MRR);
  assert.deepEqual(series("website-visitors"), [1420, 1510, 1480, 1630, 1710, 1690, 1840, 1920, 2010, null, 1980, 2140, 2230, 2190, 2310, 2380]);
  assert.equal(series("hours-billed")[15], null);
  assert.equal(series("hours-billed")[14], 33.5);

  const none = loadScorecard().model(run("scorecard", { periods: 1 }).rows.filter((r) => r.metric_key === "hours-billed"));
  assert.deepEqual([none.metrics.length, none.values.size, none.periods.length], [1, 0, 1], "a metric with a null period has no numbers");
});

test("scorecard: numbers, changes and targets read in the metric's own unit", () => {
  const { show, change, standing, targetText, periodName } = loadScorecard();
  const mrr = { unit: "currency", currency: "USD", direction: "up", target: 12000, target_kind: "at_least" };
  const churn = { unit: "number", direction: "down", target: 2, target_kind: "at_most" };
  const leads = { unit: "number", direction: "up", target: 25, target_kind: "at_least" };
  const happy = { unit: "percent", direction: "up", target: 90, target_kind: "at_least" };
  const hours = { unit: "duration_hours", direction: "up", target: null, target_kind: null };

  assert.equal(show(happy, 92), "92%", "92 is stored for 92%, not 0.92");
  assert.equal(show(happy, 92.5), "92.5%");
  assert.equal(show(mrr, 12480), "$12,480");
  assert.equal(show({ unit: "currency", currency: "EUR" }, 1234.5), "€1,234.50");
  assert.equal(show(mrr, 9000, { short: true }), "$9K");
  assert.equal(show(hours, 31.5), "31.5 hr");
  assert.equal(show(leads, 2380), "2,380");
  assert.equal(show(leads, null), "—");

  const up = change(mrr, 12480, 12080);
  assert.deepEqual([up.text, up.tone, up.up], ["+$400 (3.3%)", "good", true]);
  const worse = change(churn, 2, 1);
  assert.deepEqual([worse.text, worse.tone, worse.up], ["+1", "bad", true], "more churn is up, and bad");
  assert.deepEqual([change(churn, 0, 1).text, change(churn, 0, 1).tone], ["−1", "good"]);
  assert.deepEqual([change(leads, 14, 15).text, change(leads, 14, 15).tone], ["−1 (6.7%)", "bad"]);
  assert.equal(change(happy, 94, 93).text, "+1 point", "a percent changes in points, not in percent of a percent");
  assert.equal(change(happy, 90.5, 93).text, "−2.5 points");
  assert.equal(change(hours, 29.5, 33.5).text, "−4 hr (12%)");
  assert.equal(change(leads, 14, 14).tone, "flat");
  assert.equal(change(leads, 14, null), null);

  assert.deepEqual(local(standing(mrr, 12480)), { on: true, text: "On target" });
  assert.deepEqual(local(standing(leads, 14)), { on: false, text: "44% below target" });
  assert.equal(standing(churn, 2).on, true, "at most 2 is met by 2");
  assert.equal(standing(churn, 3).text, "50% above target");
  assert.equal(standing(happy, 86).text, "4 points below target");
  assert.equal(standing(hours, 20), null, "no target, no standing");
  assert.equal(standing(leads, null), null);
  assert.equal(targetText(churn), "Target at most 2");
  assert.equal(targetText(mrr), "Target at least $12,000");
  assert.equal(targetText(happy), "Target at least 90%");

  const year = new Date().getFullYear();
  assert.equal(periodName(year + "-03-09", "week"), "Week of Mar 9");
  assert.equal(periodName(year + "-03-09", "week", "short"), "Mar 9");
  assert.equal(periodName("2019-03-01", "month"), "March 2019");
});

test("scorecard: logging stores each number against the first day of its week, once", { skip }, () => {
  const { run, example } = setup(EXAMPLE);
  const monday = run("scorecard", { periods: 1 }).rows[0].current_period;

  const logged = run("logValues", { period_start: addDays(monday, 3), entries: [
    { metric_key: "hours-billed", value: 29.5, note: "  Short week  " }, { metric_key: "satisfaction", value: 94 }] });
  assert.equal(logged.rows_affected, 2, "two metrics, one statement");
  assert.deepEqual(logged.rows, [
    { metric_key: "hours-billed", period_start: monday, value: 29.5, note: "Short week" },
    { metric_key: "satisfaction", period_start: monday, value: 94, note: null }], "a Thursday is stored as its Monday, and the stored rows come back");

  const again = run("logValues", { period_start: addDays(monday, 6), entries: [{ metric_key: "hours-billed", value: 31, note: null }] });
  assert.deepEqual(again.rows, [{ metric_key: "hours-billed", period_start: monday, value: 31, note: null }]);
  const hours = of(run("scorecard", { periods: 1 }).rows, "hours-billed");
  assert.deepEqual(hours.map((r) => [r.period_start, r.value, r.note]), [[monday, 31, null]], "logging the same week again replaces the number");

  assert.equal(run("logValues", { period_start: monday, entries: [{ metric_key: "no-such-metric", value: 1 }] }).rows_affected, 0);
  assert.throws(() => run("logValues", { period_start: monday, entries: [{ metric_key: "mrr", value: 1 }, { metric_key: "mrr", value: 2 }] }),
    /second time/, "the same metric twice in one call is refused, not half applied");
  assert.equal(of(run("scorecard", { periods: 1 }).rows, "mrr")[0].value, 12480);

  // Any other writer is held to the same rule by the table itself.
  const gap = addDays(monday, -6 * 7);
  psql(`INSERT INTO scorecard_values (board_key, metric_key, period_start, value) VALUES ('weekly', 'website-visitors', DATE '${addDays(gap, 4)}', 1999);`, { searchPath: example.schema });
  const filled = of(run("scorecard", { periods: 16 }).rows, "website-visitors").find((r) => r.value === 1999);
  assert.equal(filled.period_start, gap);

  assert.deepEqual(run("clearValue", { metric_key: "website-visitors", period_start: addDays(gap, 2) }).rows, [{ metric_key: "website-visitors", period_start: gap }]);
  assert.equal(run("clearValue", { metric_key: "website-visitors", period_start: gap }).rows_affected, 0, "clearing twice changes nothing");
  assert.equal(of(run("scorecard", { periods: 16 }).rows, "website-visitors").some((r) => r.period_start === gap), false, "the week is a gap again");
});

test("scorecard: a monthly scorecard keeps to months, and each scorecard to itself", { skip }, () => {
  const { run, example } = setup(EXAMPLE);
  psql(`INSERT INTO scorecard_boards (board_key, name, grain) VALUES ('monthly', 'Monthly review', 'month');
        INSERT INTO scorecard_metrics (board_key, metric_key, name, position) VALUES ('monthly', 'invoices', 'Invoices sent', 1);`, { searchPath: example.schema });
  const requests = loadRequests(new URL("../plugins/ekaya/skills/metrics-scorecard/assets/requests.json", import.meta.url).pathname, { board_key: "monthly", board_name: "Monthly review" });
  const monthly = (key, parameters = {}) => execute(requests.find((r) => r.key === key), parameters, { searchPath: example.schema });

  const logged = monthly("logValues", { period_start: "2026-03-19", entries: [{ metric_key: "invoices", value: 7 }] });
  assert.deepEqual(logged.rows, [{ metric_key: "invoices", period_start: "2026-03-01", value: 7, note: null }], "a day in March is stored as the first of March");
  const head = monthly("scorecard", { periods: 3 }).rows[0];
  assert.deepEqual([head.board_name, head.grain, head.metric_key], ["Monthly review", "month", "invoices"]);
  assert.match(head.current_period, /-01$/);
  const [y, m] = head.current_period.split("-").map(Number);
  assert.equal(head.first_period, new Date(Date.UTC(y, m - 3, 1)).toISOString().slice(0, 10), "three periods back is two months before this one");

  assert.equal(run("scorecard", { periods: 16 }).rows.some((r) => r.metric_key === "invoices"), false, "the weekly scorecard does not see the monthly metric");
  assert.equal(run("logValues", { period_start: "2026-03-19", entries: [{ metric_key: "invoices", value: 9 }] }).rows_affected, 0, "nor can it write to it");
  assert.equal(run("archiveMetric", { metric_key: "invoices" }).rows_affected, 0);
  assert.throws(() => run("scorecard", { periods: 12, board_key: "monthly" }), /undeclared parameter/);
});

test("scorecard: add, edit, archive and bring back a metric", { skip }, () => {
  const { run } = setup(EXAMPLE);
  const added = run("addMetric", { metric_key: "refunds", name: "Refunds", unit: "currency", currency: "eur", direction: "down", target: 100, target_kind: null });
  assert.deepEqual(added.rows, [{ metric_key: "refunds", name: "Refunds", unit: "currency", currency: "EUR", direction: "down", target: 100, target_kind: "at_most", position: 9, restored: false }],
    "a new metric goes last, and a target follows the good direction unless told otherwise");
  assert.equal(run("addMetric", { metric_key: "refunds", name: "Refunds again", unit: "number", currency: null, direction: "up", target: null, target_kind: null }).rows_affected, 0,
    "a key already on the scorecard changes nothing");
  assert.throws(() => run("addMetric", { metric_key: "x", name: "X", unit: "furlongs", currency: null, direction: "up", target: null, target_kind: null }), /must be one of/);
  assert.throws(() => run("addMetric", { metric_key: "x", name: "X", unit: "currency", currency: null, direction: "up", target: null, target_kind: null }), /check constraint/,
    "a money metric needs its currency");

  const monday = run("scorecard", { periods: 1 }).rows[0].current_period;
  run("logValues", { period_start: monday, entries: [{ metric_key: "refunds", value: 42.5, note: null }] });

  const edited = run("editMetric", { metric_key: "refunds", name: "Refund rate", unit: "percent", currency: "EUR", direction: "down", target: null, target_kind: "at_most" });
  assert.deepEqual(edited.rows, [{ metric_key: "refunds", name: "Refund rate", unit: "percent", currency: null, direction: "down", target: null, target_kind: null, position: 9 }],
    "a metric that is not money keeps no currency, and no target keeps no target kind");
  assert.equal(run("editMetric", { metric_key: "refunds", name: "Refund rate", unit: "percent", currency: null, direction: "down", target: 5, target_kind: "at_least" }).rows[0].target_kind, "at_least");

  assert.deepEqual(run("archiveMetric", { metric_key: "refunds" }).rows, [{ metric_key: "refunds" }]);
  assert.equal(run("archiveMetric", { metric_key: "refunds" }).rows_affected, 0, "archiving twice changes nothing");
  assert.equal(run("scorecard", { periods: 4 }).rows.some((r) => r.metric_key === "refunds"), false);
  assert.equal(run("logValues", { period_start: monday, entries: [{ metric_key: "refunds", value: 1 }] }).rows_affected, 0, "an archived metric takes no numbers");
  assert.equal(run("editMetric", { metric_key: "refunds", name: "Z", unit: "number", currency: null, direction: "up", target: null, target_kind: null }).rows_affected, 0);

  const back = run("addMetric", { metric_key: "refunds", name: "Refunds", unit: "number", currency: null, direction: "down", target: 3, target_kind: null });
  assert.deepEqual([back.rows[0].restored, back.rows[0].position, back.rows[0].target_kind], [true, 10, "at_most"]);
  const kept = of(run("scorecard", { periods: 4 }).rows, "refunds");
  assert.deepEqual(kept.map((r) => [r.period_start, r.value]), [[monday, 42.5]], "the numbers it had come back with it");
});

/* Every read and every change counts against the Project's daily Requests, so the page is held to a budget:
   one Request to load, none to look around, one to save a whole week. */
const chrome = findChrome();
test("scorecard: the page loads with one Request, looks around with none and saves a week with one",
  { skip: skip || (chrome ? false : "Chrome is not installed (set CHROME to its path)") }, async () => {
    const { example, run } = setup(EXAMPLE);
    const server = await serve(example, 0);
    let executes = 0;
    server.on("request", (request) => { if (/\/execute$/.test(request.url)) executes++; });
    const url = `http://127.0.0.1:${server.address().port}/`;
    const browser = await launch();
    try {
      const page = await browser.page({ width: 1280, height: 800, scale: 1 });
      await page.goto(url);
      await page.until("document.querySelectorAll('.ek-sc-tile').length === 8");
      assert.equal(executes, 1, "loading the page is one Request");
      const text = (selector) => page.evaluate(`document.querySelector(${JSON.stringify(selector)}).textContent`);
      assert.equal(await text("[data-metric=mrr] .ek-sc-value"), "$12,480");
      assert.equal(await text("[data-metric=hours-billed] .ek-sc-value"), "Not logged yet");
      assert.match(await text("[data-metric=churned-customers] .ek-sc-delta"), /^\+1vs last week\(worse\)$/);
      assert.match(await text("[data-metric=qualified-leads] .ek-sc-target-words"), /^44% below target/);

      await page.evaluate("document.querySelector('[data-metric=mrr] .ek-sc-open').click()");
      await page.until("document.querySelector('.ek-drawer[open] .ek-sc-chart svg')");
      assert.equal(await page.evaluate("document.querySelectorAll('.ek-drawer .ek-table tbody tr').length"), 16, "the drawer shows every week since the first number");
      await page.evaluate("document.querySelector('.ek-drawer').close()");
      await page.click(".ek-sc-period button");
      assert.equal(await text(".ek-sc-tally"), "8 of 8 logged, 1 off target");
      assert.equal(await text("[data-metric=hours-billed] .ek-sc-value"), "33.5 hr");
      await page.click(".ek-seg button[data-view=table]");
      assert.equal(await page.evaluate("document.querySelectorAll('.ek-sc-table tbody tr').length"), 8);
      await page.click(".ek-seg button[data-view=tiles]");
      await page.evaluate("[...document.querySelectorAll('.ek-sc-bar .ek-btn')].find((b) => /Back to this week/.test(b.textContent)).click()");
      assert.equal(executes, 1, "the drawer, an earlier week and the table are worked out from the one read");

      await page.click(".ek-header .ek-btn--primary");
      await page.until("document.querySelector('.ek-sc-logbox[open]')");
      assert.equal(await page.evaluate("document.querySelectorAll('.ek-sc-logbox input').length"), 8, "the dialog lists every metric");
      await page.evaluate(`(() => {
        const set = (key, value) => { document.querySelector('.ek-sc-logbox input[id$="-' + key + '"]').value = value; };
        set("hours-billed", "29.5"); set("satisfaction", "94"); set("mrr", "12480");
        document.querySelector(".ek-sc-logbox form").requestSubmit();
      })()`);
      await page.until("!document.querySelector('.ek-sc-logbox')");
      assert.equal(executes, 2, "two changed numbers among eight listed are one Request");
      assert.equal(await text("[data-metric=hours-billed] .ek-sc-value"), "29.5 hr", "the tile shows the stored number without a re-read");
      assert.equal(await text(".ek-sc-tally"), "8 of 8 logged, 2 off target");
      const stored = of(run("scorecard", { periods: 1 }).rows, "satisfaction")[0];
      assert.equal(stored.value, 94);
      assert.equal(of(run("scorecard", { periods: 1 }).rows, "mrr")[0].note, "Juniper Bakery upgraded to the team plan", "an unchanged number keeps its note");
      assert.deepEqual(page.errors, []);
      await page.close();

      const phone = await browser.page({ width: 390, height: 844, scale: 1, touch: true });
      await phone.goto(url);
      await phone.until("document.querySelectorAll('.ek-sc-tile').length === 8");
      assert.equal(await phone.evaluate("document.documentElement.scrollWidth <= innerWidth"), true, "nothing overflows sideways on a phone");
      assert.deepEqual(phone.errors, []);
      await phone.close();
    } finally {
      await browser.close();
      server.close();
    }
  });
