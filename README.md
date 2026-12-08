# Ekaya skills

![A card dragged to the next stage of a pipeline board, then its drawer showing the next step and history](media/kanban-in-use.gif)

A plugin that connects your AI assistant to [Ekaya](https://ekaya.ai) and teaches it to build five kinds of app on
your own data, hosted by Ekaya: a pipeline board, a funnel, retention cohorts, a weekly scorecard and a planning
calendar. Ask for one, for example "Build me an investor pipeline board in Ekaya".

## Install

You need an Ekaya account and an Ekaya Project; building apps needs you to be an Administrator of the Project. The
plugin is named `ekaya` and connects to `https://mcp.ekaya.ai/mcp`. You sign in to Ekaya in your browser; there are no
keys or tokens to paste.

### Claude

#### Claude.ai, the Claude desktop app and Cowork

Paid plans. Skills in chat need **Code execution and file creation** turned on under **Settings > Capabilities**.

1. Open **Customize** in the sidebar, then **Plugins** (on the web: claude.ai/customize/plugins).
2. Click **Add**, then **Add marketplace**, and enter `ekaya-inc/ekaya-skills`.
3. Select **Ekaya** and click **Add**.
4. On the plugin's **Connectors** tab, connect Ekaya and sign in. It shows as a custom connector until Ekaya is listed
   in Anthropic's directory.
5. Ask for an app, for example "Build me an investor pipeline board in Ekaya", or type `/` and pick a skill.

Team and Enterprise: an Owner adds the connector first under **Organization settings > Connectors**.

#### Claude Code (terminal, VS Code, JetBrains)

Claude Code 2.1.275 or later:

```
/plugin install ekaya --marketplace ekaya-inc/ekaya-skills
```

Older versions:

```
/plugin marketplace add ekaya-inc/ekaya-skills
/plugin install ekaya@ekaya-skills
```

From a shell:

```
claude plugin marketplace add ekaya-inc/ekaya-skills && claude plugin install ekaya@ekaya-skills
```

Sign in: run `/mcp`, choose `plugin:ekaya:ekaya` and sign in.

Check: `claude mcp list` shows `plugin:ekaya:ekaya: https://mcp.ekaya.ai/mcp (HTTP)`, with `Needs authentication`
until you sign in.

### ChatGPT and Codex

#### ChatGPT desktop app and Codex CLI

Both use the same `codex` marketplace list:

```
codex plugin marketplace add ekaya-inc/ekaya-skills
codex plugin add ekaya@ekaya-skills
codex mcp login ekaya
```

In the ChatGPT desktop app:

1. Restart the app after adding the marketplace.
2. Open **Plugins**, choose the **Ekaya** marketplace and install **Ekaya**.
3. Sign in when asked.
4. In chat, type `@` and pick the plugin or a skill.

In Codex, use `$kanban-board` (or describe the app) to invoke a skill.

Check: `codex mcp list` shows `ekaya https://mcp.ekaya.ai/mcp ... Not logged in` until you run `codex mcp login ekaya`.

Update:

```
codex plugin marketplace upgrade ekaya-skills
```

#### ChatGPT on the web and on phones

Until Ekaya's plugin is listed in ChatGPT's plugin directory, only the connector can be added there, without the
skills:

1. Open **Plugins**, click **+**, then **Add custom MCP server**.
2. Name: `Ekaya`. Server URL: `https://mcp.ekaya.ai/mcp`. Authentication: **OAuth**.
3. Click **Create as a plugin** and sign in.

Which ChatGPT plans allow custom MCP servers varies; Ekaya's docs list ChatGPT business, enterprise and education
workspaces. A plugin imported from GitHub that declares an MCP server is labelled "Desktop only" by ChatGPT.

#### Workspace admins (ChatGPT Business, Enterprise, Edu)

**Admin** > **Plugins** > **Add** > **Import marketplace**, source `https://github.com/ekaya-inc/ekaya-skills`.

### Other assistants

Skills only, into 70+ other agents:

1. Run `npx skills add ekaya-inc/ekaya-skills`.
2. Add the MCP server `https://mcp.ekaya.ai/mcp` in the assistant's MCP settings and sign in.

## What it builds

- `kanban-board`: things that move through stages (deals, investors, candidates, clients, tasks), with next steps
  and the full history on every card; can import a CRM export.
- `sankey-funnel`: where the people you acquire come from and where they drop off, by channel, with cost per customer.
- `retention-cohorts`: whether the people who join keep coming back, as a cohort triangle by month or week.
- `metrics-scorecard`: the handful of numbers a business checks every week, with trends and targets.
- `planning-calendar`: dated work on a month view (content, launches, bookings).

`building-apps` holds the shared rules every app follows and covers apps no pattern fits. Each pattern ships a tested
data model and Request catalogue; the app's page is about forty lines that call the shared UI kit in `kit/`, which the
assistant stages into each app from this repository's release tag.

<table>
  <tr>
    <td width="50%"><img src="media/kanban-board-dark.png" alt="Investor pipeline board in dark mode, with cards in stage columns"><br><code>kanban-board</code></td>
    <td width="50%"><img src="media/sankey-funnel.png" alt="Funnel showing where acquired people come from by channel and where they drop off"><br><code>sankey-funnel</code></td>
  </tr>
  <tr>
    <td width="50%"><img src="media/retention-cohorts.png" alt="Cohort triangle showing how many people who joined each period keep coming back"><br><code>retention-cohorts</code></td>
    <td width="50%"><img src="media/metrics-scorecard.png" alt="Weekly scorecard of business numbers with trends and targets"><br><code>metrics-scorecard</code></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="media/planning-calendar.png" width="50%" alt="Month calendar of dated content, launches and bookings"><br><code>planning-calendar</code></td>
  </tr>
</table>

All pictures show invented data (made-up people and firms on `.example` domains).

Walkthrough: [build an investor pipeline from a CRM export](articles/investor-pipeline/), step by step, with a mock
export to try it on.

## Working on this repository

### Requirements

- Node 22 or later. No `npm install`: there are no dependencies.
- PostgreSQL 14 or later, a throwaway database reachable through `PGHOST`, `PGPORT`, `PGUSER`, `PGDATABASE`. Each
  example builds its own schema `preview_<name>` and drops it first.
- Chrome for page tests and pictures (or set `CHROME=<path>`).
- ffmpeg for the animation.

### Tests

```
node --test "tests/*.test.mjs"
```

Database tests skip when PostgreSQL is not reachable; page tests skip without Chrome. `tests/csp.test.mjs` compares
the page policy with Gateway's own source when a checkout of `ekaya-gateway` sits beside this repository, or when
`EKAYA_GATEWAY_DIR` names one; otherwise that one check is skipped.

### Preview

```
node scripts/preview.mjs examples/investor-pipeline
```

Open the address it prints; no Ekaya account needed. It serves the page under the same page policy Ekaya serves
(built in `scripts/lib/csp.mjs` the way Ekaya's Gateway builds it) and answers the app's calls by running the skill's
own Requests against PostgreSQL. An example can declare outside origins it loads from in its `example.json` as
`"external_hosts": [...]`; none does today. Other examples: `examples/acquisition-funnel`,
`examples/customer-retention`, `examples/weekly-scorecard`, `examples/content-calendar`.

### Kit build

`kit/` is frozen: it is kit 0.1.0, byte for byte the kit Ekaya's Engine will serve at `_ekaya/kit/0.1.0/`, and its
files never change in this repository. Changes to the kit go to Engine as a new kit version; see `AGENTS.md`. The kit
has its own version number (`Ekaya.version` in `kit/src/core.js`, 0.1.0), separate from the plugin's version.

```
node scripts/build-kit.mjs
```

It rewrites the built kit files (`kit/ekaya-kit.css`, `kit/ekaya-kit.js`), which must come out unchanged, and the kit
file list in `plugins/ekaya/skills/building-apps/references/kit-files.md`. `node scripts/build-kit.mjs --check` exits 1
if either is out of date; a test runs it.

Page templates link the kit through a `{{kit}}` placeholder. `KIT_BASE` in `scripts/build-kit.mjs` is the one place
that says where the kit sits in an app (`kit/` today); the preview and the kit file list both read it.

### Pictures

```
node scripts/media.mjs
node scripts/media.mjs kanban
```

The second form makes only the kanban pictures.

### Release

1. Bump `version` in `plugins/ekaya/plugin.json` and `plugins/ekaya/.claude-plugin/plugin.json` (a test keeps them
   equal). Do not bump `Ekaya.version`.
2. Run `node scripts/build-kit.mjs --check` and the tests.
3. Tag `v<version>` and push the tag.

Apps fetch the kit from the `v0.1.0` tag (`https://raw.githubusercontent.com/ekaya-inc/ekaya-skills/v0.1.0/kit/...`),
which carries kit 0.1.0, whatever the plugin's version is.

## Licenses

Apache-2.0 (`LICENSE`). Vendored in `kit/`: Apache ECharts 6.1.0 (Apache-2.0; `kit/vendor/echarts-LICENSE.txt`,
`kit/vendor/echarts-NOTICE.txt`) and Atkinson Hyperlegible Next (SIL Open Font License 1.1; `kit/fonts/OFL.txt`).
