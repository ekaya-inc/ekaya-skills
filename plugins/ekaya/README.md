# Ekaya

Connects your assistant to [Ekaya](https://ekaya.ai) and gives it skills that build five kinds of app on your own
data, hosted by Ekaya:

- `kanban-board`: things that move through stages (deals, investors, candidates, clients, tasks), with next steps and
  the full history on every card; can import a CRM export.
- `sankey-funnel`: where the people you acquire come from and where they drop off, by channel, with cost per customer.
- `retention-cohorts`: whether the people who join keep coming back, as a cohort triangle by month or week.
- `metrics-scorecard`: the handful of numbers a business checks every week, with trends and targets.
- `planning-calendar`: dated work on a month view (content, launches, bookings).

`building-apps` holds the shared rules every app follows and covers apps no pattern fits.

## What you need

An Ekaya account and an Ekaya Project; building apps needs you to be an Administrator of the Project. The plugin
connects to `https://mcp.ekaya.ai/mcp`, and you sign in to Ekaya in your browser. There are no keys or tokens to paste.

## What it sends

Your assistant sends Ekaya the requests to create tables, Requests and apps in your own Ekaya Project. The apps read
and change only that Project's data, through Requests you approved. The assistant stages the shared UI kit into each
app from the release tag of https://github.com/ekaya-inc/ekaya-skills.

## Use

Ask for an app, for example "Build me an investor pipeline board in Ekaya". Or pick a skill: type `/` in Claude, `@`
in ChatGPT, or `$kanban-board` in Codex.

## Install

Claude Code 2.1.275 or later:

```
/plugin install ekaya --marketplace ekaya-inc/ekaya-skills
```

Then run `/mcp`, choose `plugin:ekaya:ekaya` and sign in.

For Claude.ai, the Claude desktop app, Cowork, ChatGPT, Codex and other assistants, see the install steps in the
[repository README](https://github.com/ekaya-inc/ekaya-skills#install).

## License

Apache-2.0 (`LICENSE`).
