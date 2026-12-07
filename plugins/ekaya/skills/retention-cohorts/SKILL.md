---
name: retention-cohorts
description: Use when someone wants to know on Ekaya whether the people who join keep coming back, such as customer, subscriber, member or user retention by signup month or week, a cohort triangle or retention curve, or churn by plan or channel.
license: Apache-2.0
---

# Retention cohorts

**REQUIRED:** follow `building-apps` for the build order and rules. This skill supplies the tables, the Requests
and the page for its steps 4 to 6.

## What the person gets

The cohort triangle: one row per month or week people joined, one column per period since, each cell the share
still active, shaded from light to dark. The current period is marked as not over yet. Above it, a switch between
months and weeks, between shares and counts, and a segment filter (plan, channel); headline numbers for retention
after one and three periods. A Curves view draws the same numbers as lines. The page only reads.

## Settle these with the person

- **Who is counted** (customers, subscribers, members) and **what counts as active** in a period: logged in,
  bought, opened, anything at all. Write that definition down for them; it decides every number.
- **Segments**, if any, such as plan or channel.
- Months or weeks first, and how many periods back.

## Tables: `assets/schema.sql`

`cohort_members` (who joined when, with an optional segment) and `cohort_activity` (one row per person per day
they were active). Period 0, the period someone joined in, counts as active by definition.

## Requests: `assets/requests.json`

Replace `[[group_key]]` and `[[group_name]]` in every entry.

| Key | Who runs it |
| --- | --- |
| `retention` | The page: the whole triangle for every segment in one read per grain |
| `addMember`, `recordActivity` | You or an integration, one person or day at a time |
| `importMembers`, `importActivity` | You, to bring in an export, 500 rows per run |

One active day per person per period is enough. When importing a long history, send one day per person per month
(or week) they were active, not every day, to keep the number of runs small.

## The page: `assets/index.html`

Options: `title`, `subtitle`, `noun`, `labels: { kept }` (the words for staying, such as "Still subscribed"),
`grains` (the first is shown on load), `periods: { month, week }`, `segment: { label, all }`, `compareAt` (the
period the headline numbers use, 3 by default), and `requests: { retention }`. The page loads
`kit/vendor/echarts.min.js`, so stage the chart files too.
