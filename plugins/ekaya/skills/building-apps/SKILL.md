---
name: building-apps
description: Use when someone asks for an app, board, tracker, pipeline, dashboard, chart, funnel, report or calendar built on Ekaya, wants to replace a spreadsheet or a SaaS tool with an app on their own data, or asks to change or fix an Ekaya Hosted App. Also use before any Ekaya tool call that creates database tables, Requests or a Hosted App.
license: Apache-2.0
---

# Building apps on Ekaya

Follow Ekaya's build-app recipe in `references/build-app-recipe.md` for the order of work and which tool's
description states each rule. A pattern skill adds a tested data model and page in its `assets` folder.

## Choose the pattern first

| The person wants | Use |
| --- | --- |
| Things that move through stages: deals, investors, candidates, clients, tasks | `kanban-board` |
| Where people come from and where they drop off | `sankey-funnel` |
| Whether the people who join keep coming back | `retention-cohorts` |
| The handful of numbers they check every week, against targets | `metrics-scorecard` |
| Dated work on a month view: content, launches, bookings | `planning-calendar` |

If none fits, build the page from the kit's shell, table and chart helpers (`references/kit.md`) and keep every rule
below. Ask what the person will do with the app before choosing: the same data can be a board or a scorecard.

## Ekaya's tools

The Ekaya tools have a different prefix in each assistant. Match on the name after the last `__`. Read each tool's
description before calling it. If no Ekaya tool is available, tell the person to connect Ekaya
(https://mcp.ekaya.ai/mcp) and stop.

## Build order

### Open the Application

Building needs a Project Administrator. The answer from `describe_project` shows whether the person is an
Administrator. If they lack that Role, say so and stop.

If `describe_project` lists an Application for this app, use it. Otherwise create one with `create_application`,
with the outcome in the person's own words. Either way, open it with `describe_application` and follow its next
action.

### Store data and author Requests

1. Check `get_schema` first. Each pattern's prefixed tables hold every instance of that pattern, so a second board
   reuses them. If the tables are missing, tell the person what each table will hold and that you will add it to
   their Project Database. Once they agree, pass the pattern's `schema.sql` to `propose_project_database_migration`
   (each blank-line-separated block is one statement), then use `apply_project_database_migration`.
2. Create each entry of the pattern's `requests.json` with `create_approved_query`. Replace every `[[name]]` with
   the value for this instance, pass `parameters` and `max_affected_rows` as given, tag each with the file's tags,
   and keep each returned id.

### Write the page, publish it, and share it

Read `describe_hosted_app_publishing` before writing the page. Copy the pattern's `index.html` and change the words
to the person's. Fill each `{{request:<key>}}` with its Request id and `{{kit}}` with the kit base from
`references/kit.md`.

Publish with `publish_app_version`, setting `strict_recording` to `true`. The Request ids the page calls are the ones
you fill into its `{{request:<key>}}` placeholders; declare those. The pattern's other Requests are for you to run as
needed.

On the first publication, pass the Application from **Open the Application** as `application_id`.

Give the person the app's address. Before sharing it with `set_app_access`, explain what the Role will be able to
read and change, and let the person decide whether to share it.

## Rules every app keeps

- **The data model comes from the pattern.** Do not invent tables or Requests for a pattern that has them. Fit the
  person's words into the pattern's settings (stage names, labels, currency, extra fields).
- **One instance key per app.** `[[board_key]]` and its kind scope every Request to one instance, so sharing one app
  never exposes another's rows.
- **One read per page load.** Every read and every change counts against the Project's daily Request allowance. A
  pattern's page loads everything it shows with one read, applies its own changes from the row each write returns,
  and never polls. Do not add reads to a pattern page.
- **Real data only.** Never put made-up records into the person's database. If they bring an export, use the
  pattern's import Requests; otherwise the app starts empty and its empty state says what to do.
- **Writes go through Requests the person approved.** Name each change before you make it. Requests from
  `requests.json` already carry the write caps and guards that make them safe to run from the page.

## The page

- The kit is the design. Do not restyle it, add a CSS framework, or load anything from another host. Ekaya serves
  the kit to every app, so the people who open it load nothing from outside Ekaya.
- Keep the kit's look as it is. Only when the person names a brand color, call
  `Ekaya.theme.accent("#hex", "#hexForDark")` after the kit loads; the accent is the one thing that changes.
- Text from data goes in with `textContent` (the kit's `h()` does this), never `innerHTML`.
- Keep the words plain and the person's: "Add investor", not "Create record".

## Common mistakes

| Mistake | Instead |
| --- | --- |
| Writing a new board, chart or table UI from scratch | Use the pattern's page and the kit |
| Generic table names such as `investors` | The pattern's prefixed tables, scoped by its key |
| Two Requests for one change (move, then log history) | The pattern's single Request; its trigger records history |
| A `WITH` clause or a second statement in a write | One statement; see `references/platform.md` |
| Loading data on every tab switch, or polling | One read, then apply changes locally |
| Seeding sample data into the person's Project | Import their real data, or start empty |
| A library or font from another host | Use the kit's charts and fonts from `references/kit.md` |
| A `{{…}}` left in the published page | Fill every one: Request ids, and the kit's path |

`references/platform.md` lists the platform rules behind these. `references/kit.md` documents the kit for pages that
no pattern covers.
