/* Ekaya Kit: Flow (a Sankey funnel).
   Where the people you acquire come from and where they drop off: channels on the left, the funnel's stages
   from left to right, and the people lost after each stage as a quiet drop-off. A channel table below carries
   the same numbers, with spend and cost per customer when spend is recorded.

   Ekaya.flow({
     mount, projectId, title, subtitle,
     noun: { one: "person", many: "people" },           // who moves through the funnel
     outcome: { one: "customer", many: "customers" },   // what someone who reaches the last stage is called
     currency: "USD",                 // omit to hide spend and cost per customer
     range: "90d",                    // the range shown first: "30d" | "90d" | "year" | "all"
     channels: ["Organic search"],    // optional: pin channel colors in this order; the rest follow by first seen
     requests: { flows },
   })

   The page is read-only and frugal with Request executions: opening it is one read, a date range not seen yet
   is one more, and a range already seen is none (answers are kept in memory). It never polls; Refresh re-reads.

   Rows the read Request returns (the view contract):
     flows (parameters from, to: dates; either may be null for no limit): one row per channel and stage
       channel, first_seen_on (the first day the channel ever brought anyone; it fixes the channel's color),
       spend (the channel's spend inside the range), stage_key, stage_name, position,
       reached (people from the channel who started inside the range and got at least this far)
     Every channel the funnel has ever had comes back for every stage, with zeros where nobody started in the
     range, so colors stay attached to channel names whatever the range.
*/
(function (global) {
  "use strict";
  const Ekaya = global.Ekaya;
  const { h, fmt, ui, isoDay } = Ekaya;

  const RANGES = [
    { id: "30d", label: "30 days", long: "the last 30 days", days: 30 },
    { id: "90d", label: "90 days", long: "the last 90 days", days: 90 },
    { id: "year", label: "This year", long: "this year" },
    { id: "all", label: "All time", long: "all time" },
  ];
  const SERIES = 8;              // color tokens; with more channels than this, the newest fold into "Other"
  const NODE = 12, GAP = 18;     // node thickness, and the space between nodes in a column (a label's height)
  const TOP = 50;                // room for the two-line stage labels above the nodes

  const clip = (text, max) => { const s = String(text); return s.length > max ? s.slice(0, max - 1) + "…" : s; };
  const plain = (text) => String(text).replace(/[{}|\n]/g, " ");          // keeps a name from being read as label markup
  const pct = (ratio) => fmt.pct(ratio, ratio > 0 && ratio < 0.1 ? 1 : 0);
  const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const sum = (list) => list.reduce((total, n) => total + n, 0);
  const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

  function flow(options) {
    const config = { noun: { one: "person", many: "people" }, outcome: { one: "customer", many: "customers" }, range: "90d", channels: [], ...options };
    const R = config.requests || {};
    const data = Ekaya.connect({ projectId: config.projectId, base: config.base });
    const money = (v) => fmt.money(Math.round(v), config.currency);

    const cache = new Map();     // "from|to" -> { model, mocked, at }: one read per range, none for a range already seen
    let rangeId = RANGES.some((r) => r.id === config.range) ? config.range : "90d";
    let view = null, shownRange = null, ticket = 0, plot = null, layout = null, drawn = { nodes: [], links: [] }, lit = null, hot = null;

    const refreshButton = ui.button("", { icon: "refresh", kind: "quiet", title: "Refresh", onClick: () => load({ fresh: true }) });
    const shell = ui.shell({ mount: config.mount, title: config.title, subtitle: config.subtitle, actions: [refreshButton] });
    const notice = h("div");
    const seg = h("div", { class: "ek-seg", role: "group", "aria-label": cap(config.noun.many) + " who started in" },
      RANGES.map((r) => h("button", { type: "button", "data-range": r.id, "aria-pressed": String(r.id === rangeId), onClick: () => setRange(r.id) }, r.label)));
    const rangeNote = h("span", { class: "ek-fl-range" });
    const toolbar = h("div", { class: "ek-toolbar" }, seg, rangeNote);
    const summary = h("div", { class: "ek-fl-stats" });
    const legend = h("div", { class: "ek-legend ek-fl-legend" });
    const plotEl = h("div", { class: "ek-fl-plot" });
    const canvas = h("div", { class: "ek-fl-canvas" }, plotEl);
    const panel = h("section", { class: "ek-panel ek-fl-panel", hidden: true }, legend, h("div", { class: "ek-fl-scroll" }, canvas));
    const tip = ui.tooltip(panel);
    const below = h("div");
    shell.main.append(notice, toolbar, summary, panel, below);

    /* ---------- Loading ---------- */

    function resolve(id) {
      const range = RANGES.find((r) => r.id === id);
      const today = new Date(), day = (date) => isoDay(date);
      if (range.days) return { ...range, from: day(new Date(today.getFullYear(), today.getMonth(), today.getDate() - range.days + 1)), to: day(today) };
      if (id === "year") return { ...range, from: day(new Date(today.getFullYear(), 0, 1)), to: day(today) };
      return { ...range, from: null, to: null };
    }
    function press(id) { for (const b of seg.children) b.setAttribute("aria-pressed", String(b.getAttribute("data-range") === id)); }
    function setRange(id) { rangeId = id; press(id); load(); }

    async function load({ fresh = false } = {}) {
      const range = resolve(rangeId), key = range.from + "|" + range.to, mine = ++ticket;
      if (fresh) cache.clear();
      let entry = cache.get(key);
      if (!entry) {
        shell.busy(true);
        try {
          const result = await data.read(R.flows, { from: range.from, to: range.to });
          entry = { model: shape(result.rows), mocked: result.mocked, at: new Date() };
          cache.set(key, entry);
        } catch (error) {
          if (mine !== ticket) return;
          shell.busy(false);
          notice.replaceChildren(ui.failed(error, () => setRange(range.id)));
          if (shownRange) { rangeId = shownRange; press(rangeId); }   // what is on screen is still the earlier range
          return;
        }
        if (mine !== ticket) return;
      }
      shell.busy(false);
      notice.replaceChildren(entry.mocked ? ui.banner("Showing sample data. Real data appears once the Request behind this app runs.", { tone: "warn" }) : "");
      shell.setSync("Updated " + new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(entry.at));
      shownRange = range.id;
      render(entry.model, range);
    }

    /* ---------- Derived ---------- */

    /* Rows to { stages in order, channels with a count per stage }. A count never exceeds the stage before it. */
    function shape(rows) {
      const stages = new Map(), channels = new Map();
      for (const row of rows) {
        if (!stages.has(row.stage_key)) stages.set(row.stage_key, { key: row.stage_key, name: row.stage_name || row.stage_key, position: Number(row.position) || 0 });
        if (!channels.has(row.channel)) channels.set(row.channel, { name: String(row.channel), firstSeen: isoDay(row.first_seen_on) || "9999", spend: Number(row.spend) || 0, at: {} });
        channels.get(row.channel).at[row.stage_key] = Number(row.reached) || 0;
      }
      const ordered = [...stages.values()].sort((a, b) => a.position - b.position || byText(a.key, b.key));
      const list = [...channels.values()].map((ch) => {
        const reached = [];
        ordered.forEach((s, i) => reached.push(i ? Math.min(ch.at[s.key] || 0, reached[i - 1]) : ch.at[s.key] || 0));
        return { name: ch.name, firstSeen: ch.firstSeen, spend: ch.spend, reached };
      });
      /* A color belongs to a channel's name: pinned names first, then the order channels first appeared in,
         which never changes with the range or with how well a channel is doing. */
      const pin = (ch) => { const i = config.channels.indexOf(ch.name); return i < 0 ? config.channels.length : i; };
      list.sort((a, b) => pin(a) - pin(b) || byText(a.firstSeen, b.firstSeen) || byText(a.name, b.name));
      const own = list.length > SERIES ? SERIES - 1 : list.length;
      list.forEach((ch, i) => { ch.slot = i < own ? i + 1 : SERIES; ch.folded = i >= own; });
      return { stages: ordered, channels: list };
    }

    /* What the chart, the stats and the table all read: the series drawn (folded channels as one "Other"),
       every channel as a table row, and the totals per stage. */
    function derive(model, range) {
      const count = model.stages.length;
      const live = model.channels.filter((ch) => ch.reached[0] > 0);
      const series = live.filter((ch) => !ch.folded).sort((a, b) => b.reached[0] - a.reached[0] || a.slot - b.slot);
      const folded = live.filter((ch) => ch.folded);
      if (folded.length) {
        series.push({ name: "Other", slot: SERIES, spend: sum(folded.map((ch) => ch.spend)),
          reached: model.stages.map((_, i) => sum(folded.map((ch) => ch.reached[i]))) });
      }
      const totals = model.stages.map((_, i) => sum(live.map((ch) => ch.reached[i])));
      const rows = model.channels.filter((ch) => ch.reached[0] > 0 || ch.spend > 0)
        .sort((a, b) => b.reached[count - 1] - a.reached[count - 1] || b.reached[0] - a.reached[0] || byText(a.name, b.name));
      const spend = sum(model.channels.map((ch) => ch.spend));
      return { stages: model.stages, series, rows, totals, spend, hasSpend: !!config.currency && spend > 0, range, active: live.length, known: model.channels.length };
    }

    function biggestDrop(v) {
      let worst = null;
      for (let i = 1; i < v.stages.length; i++) {
        const before = v.totals[i - 1], lost = before - v.totals[i];
        if (before > 0 && lost > 0 && (!worst || lost / before > worst.share)) worst = { share: lost / before, lost, name: v.stages[i - 1].name };
      }
      return worst;
    }

    /* ---------- Rendering ---------- */

    function render(model, range) {
      view = derive(model, range);
      lit = null; hot = null; tip.hide();
      rangeNote.textContent = range.from ? "Started " + fmt.date(range.from) + " to " + fmt.date(range.to) : "Everyone who ever started";
      if (!view.totals.length || !view.totals[0]) {
        panel.hidden = true;
        summary.replaceChildren();
        const never = !view.known || range.id === "all";
        below.replaceChildren(ui.empty(never
          ? { title: "No " + config.noun.many + " in this funnel yet", body: cap(config.noun.many) + " show up here as they are added, each with the channel that brought them." }
          : { title: "No " + config.noun.many + " started in " + range.long, body: "A wider range shows the " + config.noun.many + " who started earlier.",
              action: { label: "Show all time", run: () => setRange("all") } }));
        return;
      }
      renderStats();
      renderLegend();
      renderChart();
      renderTable();
    }

    function renderStats() {
      const v = view, last = v.stages.length - 1, started = v.totals[0], won = v.totals[last];
      const items = [{ label: cap(config.noun.many) + " who started", value: fmt.int(started),
        note: "from " + v.active + (v.active === 1 ? " channel" : " channels") }];
      if (last > 0) {
        items.push({ label: "Reached " + v.stages[last].name, value: pct(won / started), note: fmt.int(won) + " of " + fmt.int(started) });
        const worst = biggestDrop(v);
        if (worst) items.push({ label: "Biggest drop", value: pct(worst.share), note: fmt.int(worst.lost) + " left after " + worst.name });
      }
      if (v.hasSpend) {
        const paid = v.rows.filter((ch) => ch.spend > 0).length;
        items.push({ label: "Spend", value: money(v.spend), note: "on " + paid + (paid === 1 ? " channel" : " channels") });
        items.push({ label: "Cost per " + config.outcome.one, value: won ? money(v.spend / won) : "—",
          note: won ? "all channels together" : "No " + config.outcome.many + " yet" });
      }
      summary.replaceChildren(ui.stats(items));
    }

    function renderLegend() {
      legend.replaceChildren(
        ...view.series.map((s, i) => {
          const key = h("button", { type: "button", class: "ek-fl-key" },
            h("i", { class: "ek-swatch", style: { "--ek-swatch": "var(--ek-series-" + s.slot + ")" } }), s.name);
          const on = () => { const r = key.getBoundingClientRect(), p = panel.getBoundingClientRect(); point({ kind: "channel", channel: i }, r.left - p.left, r.bottom - p.top); };
          key.addEventListener("pointerenter", on); key.addEventListener("focus", on);
          key.addEventListener("pointerleave", leave); key.addEventListener("blur", leave);
          return key;
        }),
        h("span", { class: "ek-fl-key" }, h("i", { class: "ek-swatch", style: { "--ek-swatch": "var(--ek-context)" } }), "Dropped off"));
    }

    function renderTable() {
      const v = view, last = v.stages.length - 1;
      const strong = (row, content) => (row.total ? h("strong", null, content) : content);
      const columns = [{ key: "name", label: "Channel", render: (row) => h("span", { class: "ek-fl-channel" },
        row.total ? null : h("i", { class: "ek-swatch", style: { "--ek-swatch": "var(--ek-series-" + row.slot + ")" } }), h("strong", null, row.name)) }];
      v.stages.forEach((stage, i) => columns.push({ key: stage.key, label: stage.name, align: "right",
        render: (row) => h("span", { class: "ek-fl-cell" }, strong(row, fmt.int(row.reached[i])), i && row.reached[0] ? h("small", null, pct(row.reached[i] / row.reached[0])) : null) }));
      if (v.hasSpend) {
        columns.push({ key: "spend", label: "Spend", align: "right", render: (row) => (row.spend > 0 ? strong(row, money(row.spend)) : "—") });
        columns.push({ key: "cost", label: "Cost per " + config.outcome.one, align: "right",
          render: (row) => (row.spend > 0 && row.reached[last] > 0 ? strong(row, money(row.spend / row.reached[last])) : "—") });
      }
      const rows = v.rows.length > 1 ? [...v.rows, { total: true, name: "All channels", reached: v.totals, spend: v.spend }] : v.rows;
      below.replaceChildren(
        h("div", { class: "ek-fl-heading" }, h("h2", null, "Channels"),
          h("p", null, "Most " + config.outcome.many + " first. Percentages are the share of the " + config.noun.many + " each channel started with.")),
        ui.table(columns, rows, { label: "Channels" }));
    }

    /* ---------- The Sankey ---------- */

    function renderChart() {
      const v = view, font = Ekaya.theme.token("font");
      const ruler = document.createElement("canvas").getContext("2d");
      const wide = (text, weight, size) => { ruler.font = weight + " " + size + "px " + font; return ruler.measureText(text).width; };
      const channelLabel = Math.max(...v.series.map((s) => wide(clip(s.name, 26), 600, 13) + 10 + wide(fmt.int(s.reached[0]), 400, 13)));
      const stageLabel = Math.max(...v.stages.map((s, i) => Math.max(wide(clip(s.name, 24), 600, 13), wide(fmt.int(v.totals[i]) + " " + pct(1), 400, 13))));
      const dropLabel = Math.max(0, ...v.stages.slice(0, -1).map((s) => Math.max(wide("100% of " + clip(s.name, 24), 400, 12), wide(fmt.int(v.totals[0]) + " dropped", 600, 12))));
      const left = Math.ceil(channelLabel) + 16, right = Math.ceil(Math.max(dropLabel + 14, stageLabel / 2)) + 8;
      const column = Math.ceil(Math.max(132, dropLabel + NODE + 30, stageLabel + 24));
      const inner = Math.max(340, v.series.length * 46), bottom = v.series.length >= 4 ? 12 : 40;
      layout = { left, right, top: TOP, bottom };
      canvas.style.minWidth = left + right + NODE + column * v.stages.length + "px";
      canvas.style.height = TOP + inner + bottom + "px";
      panel.hidden = false;
      if (plot) { plot.update(); return; }
      plot = Ekaya.chart(plotEl, option);
      bind();
      Ekaya.theme.onChange(bind);   // the chart is rebuilt on a theme change; this runs after it and listens to the new one
      if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => { if (view && !panel.hidden) renderChart(); });
    }

    /* The ECharts option, rebuilt from tokens whenever the data or the theme changes. Each data item carries
       ek, what it stands for, which the hover handlers read back. */
    function option() {
      const v = view, t = Ekaya.theme.token, colors = Ekaya.theme.series();
      const ink = t("ink"), muted = t("muted"), context = t("context");
      const started = v.totals[0];
      const nodes = [], links = [];
      v.series.forEach((s, i) => nodes.push({ name: "c" + i, depth: 0, ek: { kind: "channel", channel: i },
        itemStyle: { color: colors[s.slot - 1], borderRadius: 3 },
        label: { position: "left", distance: 8, formatter: "{n|" + plain(clip(s.name, 26)) + "}  {c|" + fmt.int(s.reached[0]) + "}",
          rich: { n: { fontSize: 13, fontWeight: 600, color: ink }, c: { fontSize: 13, color: muted } } } }));
      v.stages.forEach((stage, i) => {
        nodes.push({ name: "s" + i, depth: i + 1, ek: { kind: "stage", stage: i }, itemStyle: { color: ink, borderRadius: 3 },
          label: { position: "top", distance: 8, formatter: "{n|" + plain(clip(stage.name, 24)) + "}\n{c|" + fmt.int(v.totals[i]) + "} {p|" + pct(v.totals[i] / started) + "}",
            rich: { n: { fontSize: 13, fontWeight: 600, color: ink, lineHeight: 18 }, c: { fontSize: 13, color: ink, lineHeight: 18 }, p: { fontSize: 13, color: muted } } } });
        if (!i) { v.series.forEach((s, c) => links.push(link("c" + c, "s0", s.reached[0], c, 0, false))); return; }
        const lost = v.totals[i - 1] - v.totals[i];
        /* Sits under the next stage, labelled from its top edge: the flows into this column all pass above it. */
        if (lost > 0) nodes.push({ name: "d" + i, depth: i + 1, ek: { kind: "drop", stage: i }, itemStyle: { color: context, borderRadius: 3 },
          label: { position: [NODE + 8, -1], align: "left", verticalAlign: "top",
            formatter: "{c|" + fmt.int(lost) + " dropped}\n{p|" + pct(lost / v.totals[i - 1]) + " of " + plain(clip(v.stages[i - 1].name, 24)) + "}",
            rich: { c: { fontSize: 12, fontWeight: 600, color: muted, lineHeight: 16 }, p: { fontSize: 12, color: muted, lineHeight: 16 } } } });
        v.series.forEach((s, c) => { if (s.reached[i] > 0) links.push(link("s" + (i - 1), "s" + i, s.reached[i], c, i, false)); });
        v.series.forEach((s, c) => { if (s.reached[i - 1] > s.reached[i]) links.push(link("s" + (i - 1), "d" + i, s.reached[i - 1] - s.reached[i], c, i, true)); });
      });
      function link(source, target, value, channel, stage, drop) {
        const color = colors[v.series[channel].slot - 1];
        return { source, target, value, ek: { kind: "link", channel, stage, drop },
          lineStyle: { color: drop ? context : color, opacity: drop ? 0.55 : 0.5 },
          emphasis: { lineStyle: { color, opacity: drop ? 0.32 : 0.78 } } };
      }
      const reduce = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const last = v.stages.length - 1;
      drawn = { nodes, links };
      return {
        animation: !reduce,
        aria: { enabled: true, label: { description: "Sankey chart. " + fmt.int(started) + " " + config.noun.many + " started from " + v.active +
          (v.active === 1 ? " channel and " : " channels and ") + fmt.int(v.totals[last]) + " reached " + v.stages[last].name + ". The table below carries the same numbers." } },
        series: [{
          type: "sankey", left: layout.left, right: layout.right, top: layout.top, bottom: layout.bottom,
          nodeWidth: NODE, nodeGap: GAP, nodeAlign: "left", layoutIterations: 0, draggable: false,
          animationDuration: 420, animationEasing: "cubicOut",
          lineStyle: { curveness: 0.5 },
          emphasis: { focus: "self" },
          blur: { itemStyle: { opacity: 0.3 }, lineStyle: { opacity: 0.07 }, label: { opacity: 0.35 } },
          data: nodes, links,
        }],
      };
    }

    /* ---------- Hover and focus ---------- */

    /* Everything a hovered mark belongs to: a channel's whole way through the funnel, or what flows into and
       out of a stage. Returns the indexes of the links and nodes to keep lit. */
    function pathOf(target) {
      const edges = [], nodes = new Set();
      const add = (name) => nodes.add(drawn.nodes.findIndex((n) => n.name === name));
      drawn.links.forEach((l, index) => {
        const on = target.kind === "stage" ? l.source === "s" + target.stage || l.target === "s" + target.stage
          : target.kind === "drop" ? l.target === "d" + target.stage : l.ek.channel === target.channel;
        if (on) { edges.push(index); add(l.source); add(l.target); }
      });
      return { edges, nodes: [...nodes].filter((i) => i >= 0) };
    }

    function light(path) {
      const chart = plot && plot.chart;
      if (!chart) return;
      const send = (type, set) => {
        chart.dispatchAction({ type, seriesIndex: 0, dataType: "edge", dataIndex: set.edges });
        chart.dispatchAction({ type, seriesIndex: 0, dataType: "node", dataIndex: set.nodes });
      };
      if (lit) send("downplay", lit);
      lit = path;
      if (path) send("highlight", path);
    }

    function readout(target) {
      const v = view, last = v.stages.length - 1, people = config.noun.many;
      const perChannel = (count) => (v.series.length > 1 ? v.series.map((s, c) => ({ color: "var(--ek-series-" + s.slot + ")", value: fmt.int(count(s, c)), name: s.name })).filter((r) => r.value !== "0") : []);
      if (target.kind === "stage") {
        const i = target.stage, rows = [{ value: fmt.int(v.totals[i]), name: people }];
        if (i > 0) rows.push({ value: pct(v.totals[i] / v.totals[i - 1]), name: "of the " + fmt.int(v.totals[i - 1]) + " at " + v.stages[i - 1].name });
        if (i > 1) rows.push({ value: pct(v.totals[i] / v.totals[0]), name: "of everyone who started" });
        return { title: v.stages[i].name, rows: [...rows, ...perChannel((s) => s.reached[i])] };
      }
      if (target.kind === "drop") {
        const i = target.stage, before = v.totals[i - 1], lost = before - v.totals[i];
        return { title: "Dropped after " + v.stages[i - 1].name, rows: [{ value: fmt.int(lost), name: people },
          { value: pct(lost / before), name: "of the " + fmt.int(before) + " at " + v.stages[i - 1].name }, ...perChannel((s) => s.reached[i - 1] - s.reached[i])] };
      }
      const s = v.series[target.channel], color = "var(--ek-series-" + s.slot + ")";
      if (target.kind === "link" && target.stage > 0) {
        const i = target.stage, before = s.reached[i - 1], count = target.drop ? before - s.reached[i] : s.reached[i];
        return { title: s.name, rows: [{ color: target.drop ? "var(--ek-context)" : color, value: fmt.int(count), name: target.drop ? "dropped after " + v.stages[i - 1].name : "reached " + v.stages[i].name },
          { value: pct(count / before), name: "of the " + fmt.int(before) + " at " + v.stages[i - 1].name }] };
      }
      const rows = [{ color, value: fmt.int(s.reached[0]), name: people + " started" }];
      if (last > 0) rows.push({ value: fmt.int(s.reached[last]), name: "reached " + v.stages[last].name + ", " + pct(s.reached[last] / s.reached[0]) + " of them" });
      if (v.hasSpend && s.spend > 0) rows.push({ value: money(s.spend), name: s.reached[last] ? "spent, " + money(s.spend / s.reached[last]) + " per " + config.outcome.one : "spent, no " + config.outcome.many + " yet" });
      return { title: s.name, rows };
    }

    /* point(target, x, y): light the target's path and show its readout at x, y in the panel. */
    function point(target, x, y) {
      if (!view || !plot || !plot.chart) return;
      const id = target.kind + ":" + (target.channel ?? "") + ":" + (target.stage ?? "") + ":" + !!target.drop;
      if (hot !== id) { hot = id; light(pathOf(target)); }
      const text = readout(target);
      tip.show(text.title, text.rows, x, y);
    }
    function leave() { hot = null; light(null); tip.hide(); }

    function bind() {
      const chart = plot && plot.chart;
      if (!chart) return;
      lit = null; hot = null;
      const over = (params) => {
        const target = params.data && params.data.ek, event = params.event;
        if (!target || !event) return;
        const a = plotEl.getBoundingClientRect(), p = panel.getBoundingClientRect();
        point(target, event.offsetX + a.left - p.left, event.offsetY + a.top - p.top);
      };
      chart.on("mouseover", over);
      chart.on("mousemove", over);
      chart.on("mouseout", leave);
      chart.on("globalout", leave);
    }

    load();
    return { reload: () => load({ fresh: true }), setRange, shell };
  }

  Ekaya.flow = flow;
})(window);
