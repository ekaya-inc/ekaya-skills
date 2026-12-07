---
name: sankey-funnel
description: Use when someone wants to see on Ekaya where the people they acquire come from and where they drop off, such as an acquisition, sign-up, sales or hiring funnel by channel, conversion between stages, or what each channel costs per customer, drawn as a Sankey diagram.
license: Apache-2.0
---

# Sankey funnel

**REQUIRED:** follow `building-apps` for the build order and rules. This skill supplies the tables, the Requests
and the page for its steps 4 to 6.

## What the person gets

A Sankey diagram: each channel on the left flowing through the funnel's stages, with the people lost after each
stage as a quiet drop-off. Above it, date presets (30 days, 90 days, this year, all time) and headline numbers:
people who started, conversion to the last stage, the biggest drop, spend and cost per customer. Below it, a table
per channel with the same numbers. The page only reads.

## Settle these with the person

- **Stages** in order, the first being where everyone enters (for example Visited, Signed up, Activated, Paying).
- **Channels**, spelled the same way every time (Referral, Newsletter, Paid search ...).
- What to call the people and what reaching the last stage means (`noun`, `outcome`), and whether spend is
  recorded and in which currency.

## Tables: `assets/schema.sql`

`funnel_stages`, `funnel_journeys` (one row per person, with the channel that brought them), `funnel_progress`
(the stages each person reached; only the furthest is needed) and `funnel_spend` (per channel per month).

## Requests: `assets/requests.json`

Replace `[[funnel_key]]` and `[[funnel_name]]` in every entry.

| Key | Who runs it |
| --- | --- |
| `flows` | The page: everything it shows, in one read per date range |
| `stages`, `channels` | You, to answer questions in chat ("which channel is worth its money?") |
| `saveStages` | You: once to set the funnel up, and again to rename or add stages |
| `addJourney`, `recordProgress`, `recordSpend` | You or an integration, one person, stage or month at a time |
| `importJourneys`, `importProgress` | You, to bring in an export, 200 rows per run |

Run `saveStages` with the agreed stages right after creating the Requests. To bring in a sign-up export, run
`importJourneys` (who, which channel, which day), then `importProgress` with each person's furthest stage.

## The page: `assets/index.html`

Options: `title`, `subtitle`, `noun`, `outcome`, `currency` (leave out to hide spend), `range` (`"30d"`, `"90d"`,
`"year"` or `"all"`, the one shown first), `channels` (optional list that fixes the color order), and
`requests: { flows }`. The page loads `kit/vendor/echarts.min.js`, so stage the chart files too.
