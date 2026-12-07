import { test } from "node:test";
import assert from "node:assert/strict";
import { postgresAvailable, setup } from "./helpers.mjs";

const skip = postgresAvailable();
const cardsOf = (run) => run("board").rows.filter((row) => row.id).map((row) => ({ ...row, stage_key: row.stage_key }));

test("kanban: the board reads back what the schema and sample data put there", { skip }, () => {
  const { run } = setup("examples/investor-pipeline");
  const rows = run("board").rows;
  const stages = [...new Map(rows.map((r) => [r.stage_key, r.stage_kind])).entries()];
  assert.deepEqual(stages.map(([key]) => key), ["researching", "contacted", "meeting", "diligence", "committed", "passed"]);
  assert.deepEqual(stages.map(([, kind]) => kind), ["open", "open", "open", "open", "won", "lost"]);

  const cards = rows.filter((r) => r.id);
  assert.equal(cards.length, 17);
  const elena = cards.find((c) => c.title === "Elena Petrova");
  assert.equal(elena.stage_key, "diligence");
  assert.equal(elena.next_kind, "task", "the open step that is due first is the card's next step");
  assert.deepEqual(elena.labels, ["Lead", "Warm intro"]);
  assert.equal(elena.details.email, "elena@ironbridge.example");
  const tomas = cards.find((c) => c.title === "Tomás Rivera");
  assert.equal(tomas.next_due_on, null, "a card with nothing scheduled has no next step");
});

test("kanban: moving a card records its history in the same statement", { skip }, () => {
  const { run } = setup("examples/investor-pipeline");
  const card = cardsOf(run).find((c) => c.title === "Elena Petrova");
  const before = run("activity", { card_id: card.id }).rows.filter((a) => a.kind === "stage").length;

  const moved = run("moveCard", { card_id: card.id, from_stage_key: "diligence", to_stage_key: "committed", position: 4096 });
  assert.equal(moved.rows_affected, 1);
  assert.equal(moved.rows[0].stage_key, "committed", "the move returns the stored row, so the page need not re-read");
  const history = run("activity", { card_id: card.id }).rows.filter((a) => a.kind === "stage");
  assert.equal(history.length, before + 1);
  assert.equal(history[0].from_stage_key, "diligence");
  assert.equal(history[0].to_stage_key, "committed");

  const stale = run("moveCard", { card_id: card.id, from_stage_key: "diligence", to_stage_key: "passed", position: 1 });
  assert.equal(stale.rows_affected, 0, "a move from a stage the card has already left changes nothing");

  const reorder = run("moveCard", { card_id: card.id, from_stage_key: "committed", to_stage_key: "committed", position: 10 });
  assert.equal(reorder.rows_affected, 1);
  assert.equal(run("activity", { card_id: card.id }).rows.filter((a) => a.kind === "stage").length, before + 1, "reordering within a stage is not a stage change");
});

test("kanban: add, edit, schedule, complete and archive a card", { skip }, () => {
  const { run } = setup("examples/investor-pipeline");
  const added = run("addCard", { stage_key: "researching", position: 9000, title: "Dara O'Neill", subtitle: null, amount: 1000.5, owner: null,
    labels: ["Angel", "Warm intro"], details: { email: "dara@example.example" } });
  assert.equal(added.rows_affected, 1);
  const id = added.rows[0].id;

  let card = cardsOf(run).find((c) => c.id === id);
  assert.equal(card.title, "Dara O'Neill");
  assert.equal(Number(card.amount), 1000.5);
  assert.equal(run("activity", { card_id: id }).rows[0].to_stage_key, "researching", "a new card's first stage is in its history");

  assert.equal(run("addActivity", { card_id: id, kind: "call", body: "Intro call", due_on: "2031-01-05", done: false }).rows_affected, 1);
  assert.equal(run("addActivity", { card_id: id, kind: "note", body: "Met at a dinner", due_on: null, done: true }).rows_affected, 1);
  card = cardsOf(run).find((c) => c.id === id);
  assert.equal(card.next_kind, "call");
  assert.equal(String(card.next_due_on).slice(0, 10), "2031-01-05");

  assert.equal(run("completeActivity", { activity_id: card.next_activity_id }).rows_affected, 1);
  assert.equal(run("completeActivity", { activity_id: card.next_activity_id }).rows_affected, 0, "completing twice changes nothing");
  assert.equal(cardsOf(run).find((c) => c.id === id).next_due_on, null);

  assert.equal(run("editCard", { card_id: id, title: "Dara O'Neill", subtitle: "Harbour Row", amount: null, owner: "Sam", labels: null, details: null }).rows_affected, 1);
  card = cardsOf(run).find((c) => c.id === id);
  assert.deepEqual([card.subtitle, card.amount, card.owner, card.labels, card.details], ["Harbour Row", null, "Sam", [], {}]);

  assert.equal(run("archiveCard", { card_id: id }).rows_affected, 1);
  assert.equal(cardsOf(run).some((c) => c.id === id), false);
  assert.equal(run("moveCard", { card_id: id, from_stage_key: "researching", to_stage_key: "contacted", position: 1 }).rows_affected, 0, "an archived card cannot be moved");
});

test("kanban: a stage with no cards still appears on the board", { skip }, () => {
  const { run } = setup("examples/investor-pipeline");
  for (const card of cardsOf(run).filter((c) => c.stage_key === "diligence")) run("archiveCard", { card_id: card.id });
  const empty = run("board").rows.filter((r) => r.stage_key === "diligence");
  assert.equal(empty.length, 1);
  assert.equal(empty[0].id, null);
  assert.equal(empty[0].stage_name, "Diligence");
});

test("kanban: an export comes in as cards with their real history", { skip }, () => {
  const { run } = setup("examples/investor-pipeline");
  const entered = "2026-01-12T10:00:00Z";
  const imported = run("importCards", { cards: [
    { title: "Rosa Lindgren", subtitle: "Quarry Hill Capital", stage_key: "meeting", amount: 300000, labels: ["Lead"],
      details: { email: "rosa@quarryhill.example" }, stage_entered_at: entered, position: 5000 },
    { title: "Ola Brennan", subtitle: "Tidewater Angels", stage_key: "no-such-stage" },
    { title: "Ines Duarte", subtitle: "Mapleline Seed", stage_key: "researching" },
  ] });
  assert.equal(imported.rows_affected, 2, "a card for a stage the board does not have is skipped");
  const rosa = imported.rows.find((r) => r.title === "Rosa Lindgren");
  assert.deepEqual(rosa.labels, ["Lead"]);
  assert.equal(new Date(rosa.stage_entered_at).toISOString(), "2026-01-12T10:00:00.000Z");
  const first = run("activity", { card_id: rosa.id }).rows.find((a) => a.kind === "stage");
  assert.equal(new Date(first.created_at).toISOString(), "2026-01-12T10:00:00.000Z", "history starts when the card entered its stage");

  const steps = run("importActivities", { activities: [
    { card_id: rosa.id, kind: "meeting", body: "First meeting, asked for the deck", done_at: "2026-01-12T10:00:00Z" },
    { card_id: rosa.id, kind: "email", body: "Send the deck", due_on: "2031-02-02" },
    { card_id: rosa.id, kind: "stage", body: "forged", done_at: "2026-01-12T10:00:00Z" },
    { card_id: "00000000-0000-4000-8000-000000000999", kind: "note", body: "not on this board", done_at: "2026-01-12T10:00:00Z" },
  ] });
  assert.equal(steps.rows_affected, 2, "only kinds a person can log, for cards on this board");
  const card = cardsOf(run).find((c) => c.id === rosa.id);
  assert.equal(card.next_kind, "email");
  assert.throws(() => run("importCards", { cards: Array.from({ length: 201 }, (_, i) => ({ title: "Bulk " + i, stage_key: "researching" })) }), /write cap exceeded/);
});

test("kanban: a Request cannot reach another board's cards", { skip }, () => {
  const { run } = setup("examples/investor-pipeline");
  const card = cardsOf(run)[0];
  assert.throws(() => run("addActivity", { card_id: card.id, kind: "stage", body: "forged", due_on: null, done: true }), /must be one of/);
  assert.throws(() => run("board", { board_key: "other" }), /undeclared parameter/);
});
