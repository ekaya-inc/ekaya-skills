---
name: planning-calendar
description: Use when someone wants dated work on a month view on Ekaya, such as a content or social media calendar, an editorial or newsletter plan, launches, client bookings, renewals or invoices due, or replacing the calendar view of a scheduling or project tool.
license: Apache-2.0
---

# Planning calendar

**REQUIRED:** follow `building-apps` for the build order and rules. Use this pattern's assets in
**Store data and author Requests** and **Write the page, publish it, and share it**.

## What the person gets

A month grid starting on Monday, with today marked and each item as a chip colored by its category, with a marker
for its status that does not rely on color. Overdue items are flagged. Items move to another day by drag (or by the
date in their drawer), open in a drawer to change their status or details, and are added by clicking a day. Category
chips above the grid filter it and double as the legend. An Agenda view lists the same items by week. On a phone the
grid shows dots and the chosen day's items below it.

## Settle these with the person

- **What one item is** (post, launch, booking) and **what a category is** (channel, client, product), with the
  categories in order. The first eight get distinct colors.
- **The steps an item moves through**, each marked `open`, `done` or `dropped`. For content: Idea, Drafted,
  Scheduled (open), Published (done), Dropped (dropped).
- Whether weeks start on Monday or Sunday.

## Tables: `assets/schema.sql`

`calendar_categories`, `calendar_statuses` and `calendar_items` (one row per dated item).

## Requests: `assets/requests.json`

Replace `[[calendar_key]]` and `[[calendar_name]]` in every entry.

| Key | Who runs it |
| --- | --- |
| `calendar` | The page: a range of items with every category and status, in one read |
| `addItem`, `editItem`, `moveItem`, `setStatus`, `archiveItem` | The page, and you on request ("plan four posts for next week" is four runs of `addItem`) |
| `saveCategories`, `saveStatuses` | You: once each to set the calendar up, and again to change them |

Run `saveCategories` and `saveStatuses` with the agreed lists right after creating the Requests.

## The page: `assets/index.html`

Options: `title`, `subtitle`, `noun` (`"post"` or `{ one, many }`), `weekStart` (`1` Monday or `0` Sunday),
`labels` (`category`, `status`, `notStarted` and others named in the component), `view` (`"month"` or `"agenda"`),
and `requests`. Only `calendar` is required.
