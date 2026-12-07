// The Requests an assistant runs itself: setting a funnel's stages, and bringing an export into a funnel or a
// retention group in batches.
import { test } from "node:test";
import assert from "node:assert/strict";
import { postgresAvailable, setup } from "./helpers.mjs";

const skip = postgresAvailable();

test("funnel: stages are saved and renamed by one Request", { skip }, () => {
  const { run } = setup("examples/acquisition-funnel");
  const saved = run("saveStages", { stages: [{ stage_key: "visited", name: "Landed", position: 1 }, { stage_key: "trial", name: "Started a trial", position: 5 }] });
  assert.equal(saved.rows_affected, 2);
  const stages = run("stages").rows;
  assert.equal(stages.find((s) => s.stage_key === "visited").name, "Landed");
  assert.ok(stages.some((s) => s.stage_key === "trial"));
});

test("funnel: an export of people and how far they got comes in two calls", { skip }, () => {
  const { run } = setup("examples/acquisition-funnel");
  const before = run("flows").rows.filter((r) => r.channel === "Webinar");
  assert.equal(before.length, 0);
  const people = run("importJourneys", { people: [
    { subject: "ana@one.example", channel: "Webinar", started_on: new Date().toISOString().slice(0, 10) },
    { subject: "ben@two.example", channel: "Webinar", started_on: new Date().toISOString().slice(0, 10) },
    { subject: "ben@two.example", channel: "Webinar" },
  ] });
  assert.equal(people.rows_affected, 2, "a person listed twice is added once");
  const progress = run("importProgress", { progress: [
    { subject: "ana@one.example", stage_key: "paying" },
    { subject: "nobody@else.example", stage_key: "paying" },
    { subject: "ben@two.example", stage_key: "no-such-stage" },
  ] });
  assert.equal(progress.rows_affected, 1, "unknown people and stages are skipped");
  const webinar = Object.fromEntries(run("flows").rows.filter((r) => r.channel === "Webinar").map((r) => [r.stage_key, r.reached]));
  assert.deepEqual([webinar.visited, webinar.signed_up, webinar.activated, webinar.paying].map(Number), [2, 1, 1, 1], "the furthest stage counts for every stage before it");
});

test("cohorts: an export of people and their active days comes in two calls", { skip }, () => {
  const { run } = setup("examples/customer-retention");
  const month = (back) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - back); return d.toISOString().slice(0, 10); };
  const members = run("importMembers", { members: [
    { member_key: "c-1", joined_on: month(2), segment: "Imported" },
    { member_key: "c-2", joined_on: month(2), segment: "Imported" },
  ] });
  assert.equal(members.rows_affected, 2);
  const days = run("importActivity", { days: [
    { member_key: "c-1", active_on: month(1) },
    { member_key: "c-1", active_on: month(1) },
    { member_key: "ghost", active_on: month(1) },
  ] });
  assert.equal(days.rows_affected, 1, "a repeated day and an unknown person are skipped");
  const rows = run("retention", { grain: "month", periods: 6 }).rows.filter((r) => r.segment === "Imported");
  const cell = (period) => rows.find((r) => r.period === period);
  assert.deepEqual([cell(0).size, cell(0).active, cell(1).active, cell(2).active].map(Number), [2, 2, 1, 0]);
});

test("scorecard: the scorecard is set up by one Request, and its metrics follow", { skip }, () => {
  const { run, example } = setup("examples/weekly-scorecard");
  const saved = run("saveScorecard", { name: "Monday numbers", grain: "week" });
  assert.equal(saved.rows_affected, 1);
  assert.equal(saved.rows[0].name, "Monday numbers");
  const rows = run("scorecard", { periods: 4 }).rows;
  assert.ok(rows.length > 0 && rows.every((r) => r.board_name === "Monday numbers"));
  assert.ok(example);
});

test("calendar: categories and statuses are set up by Requests", { skip }, () => {
  const { run } = setup("examples/content-calendar");
  assert.equal(run("saveCategories", { categories: [{ category_key: "newsletter", name: "Weekly letter", position: 1 }, { category_key: "talks", name: "Talks", position: 6 }] }).rows_affected, 2);
  assert.equal(run("saveStatuses", { statuses: [{ status_key: "idea", name: "Someday", position: 1, kind: "open" }] }).rows_affected, 1);
  const today = new Date().toISOString().slice(0, 10);
  const rows = run("calendar", { from: today, to: today, today }).rows;
  assert.ok(rows.some((r) => r.category_key === "talks" && r.category_name === "Talks"), "a new category shows even with nothing in it");
  assert.ok(rows.some((r) => r.category_key === "newsletter" && r.category_name === "Weekly letter"));
  assert.ok(rows.some((r) => r.status_key === "idea" && r.status_name === "Someday"));
});
