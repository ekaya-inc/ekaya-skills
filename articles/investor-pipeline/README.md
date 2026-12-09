# Replace Pipedrive for your fundraise with an investor pipeline you own

When you raise money on your own, you need a few things from a CRM: every investor on a board by stage, the
cheque size, the next follow-up and when it is due, and a record of what was said. A general sales CRM does all of
that and a great deal you will never use, and your pipeline lives in someone else's product.

This walkthrough builds the same board on Ekaya, on your own data, by asking your AI assistant for it. You bring a
CRM export (or use the mock one here), and a few minutes later you have this:

![The investor pipeline board: six stages from Researching to Committed and Passed, with each investor's cheque size, next step and days in stage](board.png)

<!-- Before: the Pipedrive pipeline this replaced. Add your own screenshot here: before-pipeline.png -->

## What you need

- An Ekaya account with a Project you administer.
- Claude or ChatGPT with the Ekaya plugin installed. The [repository's README](../../README.md#install) has the
  steps for each assistant.
- Your CRM export as CSV: one file of deals, one of activities. To try it first, use the mock export in
  [`examples/investor-pipeline/crm-export`](../../examples/investor-pipeline/crm-export/): 17 made-up investors at
  made-up firms, with their history and next follow-ups.

## Ask for it

Attach `deals.csv` and `activities.csv` and paste:

```text
Use Ekaya to build me an investor pipeline to replace my CRM. Stages: Researching, Contacted, Meeting, Diligence,
Committed, and Passed for the ones who said no. Each investor has a firm and a cheque size in USD. I've attached
my CRM export: bring everyone in with their history and their next follow-up.
```

Your assistant uses the plugin's `kanban-board` skill. Before it changes anything it tells you what it will create:

- three tables in your Project Database, for stages, investors and their activity;
- the Requests the app runs, each one a single approved statement;
- how your export maps onto the board, and how many investors land in each stage. A closed deal goes to Committed
  if it was won and to Passed if it was lost.

Once you agree, it creates them, imports the export in two calls, publishes the app and gives you its address.

## Your board

Drag an investor to the next stage, or hold and drag on a phone. The move and its place in the history are saved
together.

![A card dragged from Contacted to Meeting, then opened to show its next step and history](../../media/kanban-in-use.gif)

Open an investor to log what happened or schedule the next step. Their full history is there, including every
stage they moved through:

![An investor's details: stage, cheque size, links, a form to log or schedule, and the history](drawer.png)

The tiles at the top answer the question you open a CRM for: what needs you today. Click one to see only those
investors. **Next steps** lists every follow-up by when it is due:

![Next steps: overdue follow-ups first, then today, the next seven days, later, and investors with nothing scheduled](next-steps.png)

It follows your system's dark mode, and works on your phone:

<table>
  <tr>
    <td><img src="board-dark.png" alt="The board in dark mode" width="600"></td>
    <td><img src="phone.png" alt="The board on a phone" width="220"></td>
  </tr>
</table>

## What you get beyond a CRM board

**Your assistant works the pipeline with you.** The board's Requests are approved, so in the same conversation you
can ask:

- "Who is overdue for a follow-up, and what did I last say to them?"
- "I just spoke with Elena. She wants two customer references. Log the call and remind me on Friday."
- "Which investors have been stuck in Meeting for more than two weeks?"

Each answer or change is one run of a Request you approved, and your assistant names a change before it makes it.

**It is your data.** The pipeline lives in your Ekaya Project's database, in three plain tables. Other apps you
build on Ekaya can read it, and so can your assistant.

**It changes when you do.** Ask for a new stage ("add Term sheet between Diligence and Committed"), new fields on
each investor, or a second board for hiring that reuses the same tables.

**Share it on your terms.** Give a co-founder the board, or an advisor a read-only copy that shows the pipeline
without the buttons that change it. Sharing is a choice you make in Ekaya, Role by Role.

## Under the hood

The skill gives your assistant a tested starting point instead of a blank page:

- **Tables:** `kanban_stages`, `kanban_cards` and `kanban_activities`, plus a trigger that records each stage a card
  enters in the same step as the move.
- **Requests:** one read for the whole board, one for a card's history, the writes the page makes as you work, and
  the setup and import Requests your assistant runs. Each is scoped to this board, so sharing it never exposes
  another.
- **The page** uses about forty lines of settings on top of the Apache-2.0-licensed kit. Ekaya serves kit 0.1.0 to every
  app at `_ekaya/kit/0.1.0/` relative to its root. The page loads the board with one read and applies your changes from
  what each write returns, so a day of work uses few of your Project's Requests.

All of it is in this repository: [`plugins/ekaya/skills/kanban-board`](../../plugins/ekaya/skills/kanban-board/).

---

Screens show the example board with invented investors, rendered from this repository.
