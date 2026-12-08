---
name: metrics-scorecard
description: Use when someone wants on Ekaya the handful of numbers they check every week or month in one place, such as a weekly business scorecard, KPI or metrics dashboard, revenue, customers, churn, leads, cash or hours against targets, or replacing the spreadsheet tab or dashboard they look at on Monday.
license: Apache-2.0
---

# Metrics scorecard

**REQUIRED:** follow `building-apps` for the build order and rules. This skill supplies the tables, the Requests
and the page for its steps 4 to 6.

## What the person gets

A tile per metric: the latest number, the change against the previous period (marked better or worse by which way is
good for that metric), a trend line, and progress to its target. One "Log this week's numbers" dialog saves every
number for the period at once. Opening a tile shows its history as a chart and a table, where a period can be logged
or corrected. A Table view lists every metric by period.

## Settle these with the person

- **Weekly or monthly** (weeks start on Monday).
- **The metrics**, three to eight to start: name, unit (`number`, `currency`, `percent`, `duration_hours`), which
  way is good (`up`, or `down` for things like churn), and a target if they have one (`at_least` or `at_most`).
- Where the numbers come from: typed in each week, told to you in chat, or read from a connected source.

## Tables: `assets/schema.sql`

`scorecard_boards` (the scorecard's name and whether it is weekly or monthly), `scorecard_metrics` and
`scorecard_values` (one number per metric per period). A trigger moves any date to the start of its week or month.
Percent metrics store points: 92 means 92%.

## Requests: `assets/requests.json`

Replace `[[board_key]]` and `[[board_name]]` in every entry.

| Key | Who runs it |
| --- | --- |
| `scorecard` | The page: every metric and its recent numbers in one read |
| `logValues` | The page's dialog, and you: every number for one period in one run (up to 50) |
| `clearValue`, `addMetric`, `editMetric`, `archiveMetric` | The page, and you on request |
| `saveScorecard` | You: once to set the scorecard up, before adding metrics |

Set up with `saveScorecard`, then `addMetric` once per agreed metric. When the person tells you this week's numbers
in chat, one `logValues` run saves them all.

## The page: `assets/index.html`

Options: `title` (defaults to the scorecard's name), `subtitle`, `periods` (how many weeks or months of history to
load, 26 by default), `currency` (the default for a new money metric), and `requests`. Only `scorecard` is
required; leave the writes out for a read-only scorecard to share. The page loads `kit/vendor/echarts.min.js`, so
stage the chart files too.
