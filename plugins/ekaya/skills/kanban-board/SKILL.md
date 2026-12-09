---
name: kanban-board
description: Use when someone wants a board of things that move through stages on Ekaya, such as a sales or deal pipeline, an investor or fundraising pipeline, hiring candidates, client onboarding or a task board; when they want to replace the pipeline view of a CRM or project tool; or when they bring a CRM export of deals and activities to turn into a board.
license: Apache-2.0
---

# Kanban board

**REQUIRED:** follow `building-apps` for the build order and rules. Use this pattern's assets in
**Store data and author Requests** and **Write the page, publish it, and share it**.

## What the person gets

- A board: a column per stage with its count, total value and a meter of its share of everything in play. Each card
  shows its name and second line, value, days in the stage, its next step (overdue in red), and labels. Cards move by
  drag, by touch-and-hold, or with Shift and an arrow key.
- A card drawer: stage, value and details; log a note, call, email, meeting or task as done; schedule the next step;
  the full history, including every stage change, recorded by the database in the same step as the move.
- A list view, a "Next steps" view (overdue, today, this week, later, nothing scheduled), and headline tiles that
  filter the board to what is overdue, unplanned or stuck.

## Settle these with the person

Propose answers from what they said and ask once:

- **Stages**, in order, and which are closed: `won` (for example Committed, Signed, Hired) and `lost` (Passed,
  Rejected). For investors: Researching, Contacted, Meeting, Diligence, Committed (won), Passed (lost).
- **What one card is** (the noun), its two lines (for example name and firm), and whether it has a value and in
  which currency.
- **Extra fields** kept on each card, such as email, website or LinkedIn.
- **When a card is stuck**: days in one stage, 14 by default.

## Tables: `assets/schema.sql`

`kanban_stages`, `kanban_cards` and `kanban_activities`, plus a trigger that records every stage a card enters.
They hold every board in the Project, so create them once; a second board needs only its own Requests.

## Requests: `assets/requests.json`

Replace `[[board_key]]` (lowercase letters, digits and hyphens, unique in the Project, such as `investors`) and
`[[board_name]]` in every entry. All of a board's Requests use the same key.

| Key | Who runs it |
| --- | --- |
| `board`, `activity` | The page: the whole board in one read, and a card's history when it is opened |
| `addCard`, `editCard`, `moveCard`, `archiveCard`, `addActivity`, `completeActivity` | The page, as the person works |
| `saveStages` | You: once to set the board up, and again to rename, reorder or add stages |
| `importCards`, `importActivities` | You: to bring in an export, up to 200 rows per run |

After creating `saveStages`, run it with `execute_approved_request` and the agreed stages. The board is empty until
it has stages.

## Bringing in an export

A CRM or spreadsheet export usually has one file of deals and one of activities. Map the columns, show the person
the mapping and how many cards land in each stage, then import:

| Export | Card field |
| --- | --- |
| Deal or person name | `title` |
| Organization or firm | `subtitle` |
| Value | `amount` |
| Stage, or Won / Lost status | `stage_key`; a won deal goes to the won stage and a lost one to the lost stage, whatever stage it closed in |
| Last stage change; created | `stage_entered_at`; `created_at` |
| Labels or tags | `labels` |
| Email, website, phone, lost reason | `details`, under the keys the page shows |

Run `importCards` in batches of at most 200 and keep the ids it returns by title. Then `importActivities`: done
activities with `done_at`, planned ones with `due_on`, each with its card's id and a kind of `note`, `call`,
`email`, `meeting` or `task`. Rows for a stage or card the board does not have are skipped, so compare the counts
returned with the counts you expected and tell the person about any difference.

## The page: `assets/index.html`

Copy it, change the words, and fill `{{request:<key>}}` and `{{kit}}` as described under
**Write the page, publish it, and share it** in `building-apps`.

| Option | Meaning |
| --- | --- |
| `title`, `subtitle` | The header |
| `noun` | `{ one: "investor", many: "investors" }`, used in buttons and messages |
| `labels` | Names for `title`, `subtitle`, `amount` and `owner` |
| `currency` | An ISO code such as `"USD"`; leave it out to hide values |
| `staleAfterDays` | When a card counts as stuck |
| `details` | Extra fields: `{ key, label, type }`, type `text`, `email`, `url` or `textarea` |
| `requests` | The Request ids; `board` is the only one required |

Leave a write Request out of `requests` and its control disappears. That makes a read-only board to share with
someone who should see the pipeline but not change it.

## Working on the board from the conversation

The board's Requests are approved, so the person can ask you to read or change it in chat: "who is overdue?" is one
run of `board`; "I spoke with Elena, she wants references; remind me Friday" is two runs of `addActivity`, one done
and one due. Say which change you are about to make before you run it.

## Common mistakes

| Mistake | Instead |
| --- | --- |
| Creating stages with `INSERT` in the migration | `saveStages`, run after the Requests exist |
| A Request that moves a card and another that logs the move | `moveCard` alone; the trigger records the history |
| Different `[[board_key]]` values across one board's Requests | One key for every Request of the board |
| Adding imported cards one at a time with `addCard` | `importCards`, 200 per run |
| Re-reading the board after a change | The page applies the row each write returns |
