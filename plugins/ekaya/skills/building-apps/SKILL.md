---
name: building-apps
description: Use when someone asks for an app, board, tracker, pipeline, dashboard, chart, funnel, report or calendar built on Ekaya, wants to replace a spreadsheet or a SaaS tool with an app on their own data, or asks to change or fix an Ekaya Hosted App. Also use before any Ekaya tool call that creates database tables, Requests or a Hosted App.
license: Apache-2.0
---

# Building apps on Ekaya

Ekaya hosts small web apps that read and change a person's data only through approved Requests. This skill is the
ground rules every Ekaya app follows. A pattern skill adds the tested data model and page for one kind of app, in
its `assets` folder: `schema.sql`, `requests.json` and `index.html`.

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

The Ekaya tools have a different prefix in each assistant. Match on the name after the last `__`, for example
`publish_app_version`. Each tool's description is the contract: read it before the first call and follow it where it
is more specific than this skill. If no Ekaya tool is available, tell the person to connect Ekaya
(https://mcp.ekaya.ai/mcp) and stop.

## Build order

1. `describe_project`. Building needs an Administrator; if the person is not one, say so and stop.
2. If `describe_project` lists an Application for this app, call `describe_application` and follow its next action.
   Otherwise call `create_application` with the person's outcome in their own words, then `describe_application`.
3. Tell the person, in their words, what you will create: the tables and what each holds, and that you will add them
   to their Project Database. Go ahead once they agree.
4. Tables: check `get_schema` first. Each pattern's tables carry its prefix (`kanban_`, `funnel_` ...) and hold
   every instance of that pattern, so a second board reuses them. Otherwise pass the pattern's `schema.sql`
   to `propose_project_database_migration` (each blank-line-separated block is one statement), then
   `apply_project_database_migration`.
5. Requests: create each entry of the pattern's `requests.json` with `create_approved_query`. Replace every
   `[[name]]` with the value for this instance, pass `parameters` and `max_affected_rows` as given, tag each with the
   file's tags, and keep each returned id.
6. Page: copy the pattern's `index.html`, change the words to the person's, put each Request id where the page
   says `{{request:<key>}}`, and the kit's path from `references/kit-files.md` where it says `{{kit}}`.
7. Kit: stage the kit files into the app (`references/kit-files.md`).
8. Publish: read `describe_hosted_app_publishing` once, then `publish_app_version` with the page, `application_id` on
   the first publication, every Request id in `requests`, and `strict_recording: true`. Check each kit file's
   `sha256` in the answer against `references/kit-files.md`.
9. Give the person the app's address. Sharing it is their decision: offer `set_app_access` and explain what the Role
   will be able to read and change.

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

- The kit is the design. Do not restyle it, add a CSS framework, or load anything from another host: the kit's
  files go into the app, so the people who open it load nothing from outside Ekaya.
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
| A library or font from another host | The kit's files, as `references/kit-files.md` says |
| A `{{…}}` left in the published page | Fill every one: Request ids, and the kit's path |

`references/platform.md` lists the platform rules behind these. `references/kit.md` documents the kit for pages that
no pattern covers.
