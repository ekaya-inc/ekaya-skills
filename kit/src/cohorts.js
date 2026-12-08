/* Ekaya Kit: Cohorts.
   A retention grid: people grouped by when they joined, and the share of each group still active in every period
   since. The Grid view is the triangle; the Curves view draws the same numbers as lines.

   Ekaya.cohorts({
     mount, projectId, title, subtitle,
     noun: { one: "customer", many: "customers" },   // who is being counted
     labels: { kept: "Still active" },               // the words for coming back, such as "Still subscribed"
     grains: ["month", "week"],                      // the period lengths to offer; the first is shown on load
     periods: { month: 12, week: 12 },               // how many periods back each one goes
     segment: { label: "Plan", all: "All plans" },   // names the segment filter; it hides when no row has a segment
     compareAt: 3,                                   // the period the stats and the highlighted curve are judged at
     scale: "fit",                                   // "fit": the ramp spans the shares on screen; "full": 0 to 100%
     requests: { retention },
   })

   One read per page load. The stats, the grid, its summary row, the segment filter and the curves are all worked
   out in the browser from the retention rows. Switching between months and weeks reads once more and is then kept
   in memory, so switching back costs nothing; nothing else on the page calls a Request. The page is read-only and
   never refreshes on its own: the Refresh button reads again.

   Rows the Request returns (the view contract):
     retention: parameters grain ("month" | "week") and periods (integer).
                One row per segment, cohort and period: segment (null for people who have none), cohort_start,
                period (0 is the period they joined in), period_start, size (people in that segment of the cohort),
                active (how many of them were active in the period; equal to size in period 0, by definition),
                is_partial (true for the current period, which is not over yet).
   Requests an integration or the assistant calls, never the page, and the row each returns:
     addMember       member_key, joined_on, segment   -> member_key, joined_on, segment
     recordActivity  member_key, active_on            -> member_key, active_on (no row when already recorded)
*/
(function (global) {
  "use strict";
  const Ekaya = global.Ekaya;
  const { h, fmt, ui, toDate, isoDay, theme } = Ekaya;

  const STEPS = 9;
  const NONE = "";
  const GRAINS = {
    month: { pick: "Monthly", one: "month", many: "months", head: "Month", now: "this month",
      name: (d) => fmt.month(d), during: (d) => fmt.month(d) },
    week: { pick: "Weekly", one: "week", many: "weeks", head: "Week", now: "this week",
      name: (d) => "Week of " + fmt.date(d, "short"), during: (d) => "the week of " + fmt.date(d, "short") },
  };

  const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const sum = (list, key) => list.reduce((total, item) => total + item[key], 0);
  const count = (n, unit) => n + " " + (n === 1 ? unit.one : unit.many);
  const share = (cell) => (cell && cell.size ? cell.active / cell.size : 0);
  const truthy = (value) => value === true || value === "t" || value === "true" || value === 1;
  const clock = (date) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);

  function normalise(row) {
    const start = toDate(row.cohort_start);
    return {
      segment: row.segment === null || row.segment === undefined ? NONE : String(row.segment),
      key: isoDay(start), start, period: Number(row.period) || 0, periodStart: toDate(row.period_start),
      size: Number(row.size) || 0, active: Number(row.active) || 0, partial: truthy(row.is_partial),
    };
  }

  /* The segments in the rows, biggest first, with the people in each. */
  function segmentsOf(rows) {
    const members = new Map();
    for (const row of rows) if (row.period === 0) members.set(row.segment, (members.get(row.segment) || 0) + row.size);
    return [...members].map(([value, size]) => ({ value, size }))
      .sort((a, b) => (a.value === NONE) - (b.value === NONE) || b.size - a.size || a.value.localeCompare(b.value));
  }

  /* Fold the rows into the triangle for one segment (null: everyone). A member is in exactly one segment, so
     adding segments together counts nobody twice. The summary of a period uses only the cohorts that have
     finished it; when none has, it shows what there is so far and says so. */
  function fold(rows, segment, scale) {
    const byKey = new Map();
    for (const row of rows) {
      if (segment !== null && row.segment !== segment) continue;
      let cohort = byKey.get(row.key);
      if (!cohort) { cohort = { key: row.key, start: row.start, size: 0, cells: [] }; byKey.set(row.key, cohort); }
      if (row.period === 0) cohort.size += row.size;
      const cell = cohort.cells[row.period] || (cohort.cells[row.period] = { period: row.period, start: row.periodStart, active: 0, size: 0, partial: row.partial });
      cell.active += row.active; cell.size += row.size;
    }
    const list = [...byKey.values()].sort((a, b) => a.start - b.start);
    const span = list.reduce((most, cohort) => Math.max(most, cohort.cells.length), 0);
    const all = range(span).map((period) => {
      const have = list.map((cohort) => cohort.cells[period]).filter(Boolean);
      /* Period 0 is everyone who joined, including the cohort still filling up. */
      const done = period === 0 ? have : have.filter((cell) => !cell.partial);
      const use = done.length ? done : have;
      return { period, active: sum(use, "active"), size: sum(use, "size"), partial: !done.length, cohorts: use.length };
    });
    let lo = 1, hi = 0;
    for (const cohort of list) for (const cell of cohort.cells) {
      if (!cell || cell.period === 0 || cell.partial || !cell.size) continue;
      lo = Math.min(lo, share(cell)); hi = Math.max(hi, share(cell));
    }
    if (hi < lo || scale === "full") { lo = 0; hi = 1; }
    lo = Math.floor(lo * 100) / 100; hi = Math.ceil(hi * 100) / 100;
    const step = (value) => (hi > lo ? Math.min(STEPS - 1, Math.max(0, Math.floor(((value - lo) / (hi - lo)) * STEPS))) : Math.floor(STEPS / 2));
    /* The period cohorts are compared at: the furthest one, up to the configured period, that two cohorts have finished. */
    const finished = (period) => list.filter((cohort) => cohort.cells[period] && !cohort.cells[period].partial);
    const compare = (target) => { for (let p = Math.min(target, span - 1); p >= 1; p--) if (finished(p).length >= 2) return p; return 0; };
    return { cohorts: list, span, all, lo, hi, step, finished, compare, members: sum(list, "size") };
  }

  /* How bright a color is, read back from a canvas so any CSS color a token holds can be measured. */
  let probe = null;
  function luminance(color) {
    try {
      if (!probe) { const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1; probe = canvas.getContext("2d", { willReadFrequently: true }); }
      probe.clearRect(0, 0, 1, 1); probe.fillStyle = color; probe.fillRect(0, 0, 1, 1);
      const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
      const linear = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    } catch { return null; }
  }
  const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

  function cohorts(options) {
    const config = { noun: { one: "person", many: "people" }, labels: {}, periods: {}, compareAt: 3, scale: "fit", ...options };
    const noun = config.noun;
    const L = { kept: "Still active", ...config.labels };
    const kept = L.kept.charAt(0).toLowerCase() + L.kept.slice(1);
    const words = { label: "Segment", all: "Everyone", ...(config.segment || {}) };
    const R = config.requests || {};
    const grains = (config.grains || ["month", "week"]).filter((name) => GRAINS[name]);
    if (!grains.length) grains.push("month");
    const periodsFor = (name) => Number(config.periods[name]) || 12;
    const data = Ekaya.connect({ projectId: config.projectId, base: config.base });

    let grain = grains[0], mode = "share", segment = null, shown = null, tickets = 0, chart = null, optionsKey = null;
    const cache = new Map();   // grain -> { rows, at, mocked }: what has been read, so going back to it costs nothing

    const refreshButton = ui.button("", { icon: "refresh", kind: "quiet", title: "Refresh", onClick: () => load({ fresh: true }) });
    const shell = ui.shell({
      mount: config.mount, title: config.title, subtitle: config.subtitle,
      views: [{ id: "grid", label: "Grid", icon: "table" }, { id: "curves", label: "Curves", icon: "chart" }],
      onView: () => render(), actions: [refreshButton],
    });

    function segmented(label, items, current, pick) {
      const el = h("div", { class: "ek-seg", role: "group", "aria-label": label }, items.map((item) =>
        h("button", { type: "button", "data-value": item.value, "aria-pressed": String(item.value === current), onClick: () => pick(item.value) }, item.label)));
      return { el, set(value) { for (const b of el.children) b.setAttribute("aria-pressed", String(b.getAttribute("data-value") === value)); } };
    }
    const grainPick = segmented("Cohorts by", grains.map((name) => ({ value: name, label: GRAINS[name].pick })), grain, (value) => pickGrain(value));
    const modePick = segmented("Show", [{ value: "share", label: "Share" }, { value: "people", label: cap(noun.many) }], mode,
      (value) => { mode = value; modePick.set(value); render(); });
    const segmentPick = h("select", { class: "ek-select", "aria-label": words.label,
      onChange: (event) => { segment = event.target.value === "*" ? null : event.target.value; render(); } });
    grainPick.el.hidden = grains.length < 2;

    const notice = h("div");
    const summary = h("div", { class: "ek-co-summary" });
    const toolbar = h("div", { class: "ek-toolbar ek-co-filters", hidden: true }, grainPick.el, modePick.el, segmentPick);
    const stage = h("div", { class: "ek-co-stage" });
    shell.main.append(notice, summary, toolbar, stage);
    const tip = ui.tooltip(shell.main);

    /* The text on a cell is ink or paper, whichever reads better on that step of the ramp. It is worked out from
       the step's own color, because the ramp runs light to dark in light mode and the other way in dark. */
    function inks() {
      const pens = ["ink", "surface", "sunken"].map((name) => ({ name, lum: luminance(theme.token(name)) }));
      theme.sequential().forEach((color, i) => {
        const lum = luminance(color);
        let best = pens[0], most = 0;
        for (const pen of pens) {
          const ratio = lum === null || pen.lum === null ? 0 : contrast(lum, pen.lum);
          if (ratio > most) { best = pen; most = ratio; }
        }
        stage.style.setProperty("--ek-co-on-" + (i + 1), "var(--ek-" + best.name + ")");
      });
    }
    inks();
    theme.onChange(inks);

    /* ---------- Loading ---------- */

    function pickGrain(value) {
      if (value === grain && cache.has(value)) return;
      grain = value; grainPick.set(value);
      if (cache.has(value)) render(); else load();
    }

    async function load({ fresh = false } = {}) {
      const wanted = grain, ticket = ++tickets;
      shell.busy(true);
      let result;
      try { result = await data.read(R.retention, { grain: wanted, periods: periodsFor(wanted) }); }
      catch (error) {
        if (ticket !== tickets) return;
        shell.busy(false);
        notice.replaceChildren(ui.failed(error, () => { grain = wanted; grainPick.set(wanted); load({ fresh }); }));
        /* What is on screen stays; the switch goes back to the grain it shows. */
        if (shown) { grain = shown; grainPick.set(shown); } else { summary.replaceChildren(); stage.replaceChildren(); toolbar.hidden = true; }
        return;
      }
      if (ticket !== tickets) return;
      shell.busy(false);
      if (fresh) cache.clear();
      cache.set(wanted, { rows: result.rows.map(normalise), at: new Date(), mocked: result.mocked });
      render();
    }

    /* ---------- Rendering ---------- */

    function render() {
      const entry = cache.get(grain);
      if (!entry) return;
      shown = grain;
      const g = GRAINS[grain], view = shell.view();
      notice.replaceChildren(entry.mocked ? ui.banner("Showing sample data. Real data appears once the Requests behind this app run.", { tone: "warn" }) : "");
      shell.setSync("Updated " + clock(entry.at));
      tip.hide();
      if (chart) { chart.dispose(); chart = null; }
      toolbar.hidden = false;
      modePick.el.hidden = view === "curves";
      renderSegments(segmentsOf(entry.rows));

      const model = fold(entry.rows, segment, config.scale);
      const window = "the last " + count(periodsFor(grain), g);
      if (!model.cohorts.length) {
        summary.replaceChildren();
        stage.replaceChildren(entry.rows.length
          ? ui.empty({ title: "No " + noun.many + " in " + segmentName(segment) + " joined in " + window,
            body: "Choose another " + words.label.toLowerCase() + (grain === "week" && grains.includes("month") ? ", or switch to monthly to look further back." : ".") })
          : ui.empty({ title: "No " + noun.many + " to show yet",
            body: "This app needs two things: each " + noun.one + " with the day they joined, and the days each of them was active. " +
              "Ask your assistant to add them, or to connect the tool that already knows. Cohorts appear here for " + noun.many + " who joined in " + window + "." }));
        return;
      }
      renderStats(model, g);
      if (view === "curves") renderCurves(model, g); else renderGrid(model, g);
    }

    const segmentName = (value) => (value === NONE ? "no " + words.label.toLowerCase() : value);

    function renderSegments(list) {
      const items = list.slice();
      if (segment !== null && !items.some((item) => item.value === segment)) items.push({ value: segment, size: 0 });
      segmentPick.hidden = items.length < 2;
      const key = items.map((item) => item.value + ":" + item.size).join("|");
      if (key !== optionsKey) {
        optionsKey = key;
        segmentPick.replaceChildren(h("option", { value: "*" }, words.all),
          ...items.map((item) => h("option", { value: item.value }, cap(segmentName(item.value)) + " (" + fmt.int(item.size) + ")")));
      }
      segmentPick.value = segment === null ? "*" : segment;
    }

    function renderStats(model, g) {
      const first = model.cohorts[0];
      const after = (period) => {
        const cell = model.all[period];
        const label = L.kept + " after " + count(period, g);
        if (!cell || cell.partial || !cell.size) return { label, value: "—", note: "Too early to say" };
        return { label, value: fmt.pct(share(cell)), note: fmt.int(cell.active) + " of " + fmt.int(cell.size) + " " + noun.many };
      };
      const items = [{ label: cap(noun.many) + " who joined", value: fmt.int(model.members), note: "Since " + g.during(first.start) }, after(1)];
      if (config.compareAt > 1) items.push(after(config.compareAt));
      const at = model.compare(config.compareAt);
      const best = at ? model.finished(at).reduce((top, cohort) => (share(cohort.cells[at]) >= share(top.cells[at]) ? cohort : top)) : null;
      items.push(best
        ? { label: "Best cohort after " + count(at, g), value: g.name(best.start), note: fmt.pct(share(best.cells[at])) + " " + kept }
        : { label: "Best cohort", value: "—", note: "Too early to say" });
      summary.replaceChildren(ui.stats(items));
    }

    /* What a cell says when it is pointed at or focused: the tooltip, and the same words for a screen reader. */
    function describe(cell, g, cohort) {
      const who = cohort ? g.name(cohort.start) + " cohort" : "All cohorts";
      const title = who + ", " + g.one + " " + cell.period;
      const people = { value: fmt.int(cell.active) + " of " + fmt.int(cell.size), name: cohort ? noun.many : noun.many + " in " + count(cell.cohorts, { one: "cohort", many: "cohorts" }) };
      let rows;
      if (cell.period === 0) {
        rows = [{ value: fmt.int(cell.size), name: (cell.size === 1 ? noun.one : noun.many) + " joined" + (cohort && cell.partial ? " so far" : "") },
          { value: fmt.pct(1), name: "active by definition in the " + g.one + " they join" }];
      } else if (cell.partial) {
        rows = [{ value: fmt.pct(share(cell), 1), name: kept + (cohort ? " in " + g.during(cell.start) : "") + ", so far" }, people,
          { value: "Not final", name: g.now + " is not over yet" }];
      } else {
        const swatch = "var(--ek-seq-" + (cellStep(cell) + 1) + ")";
        rows = [{ color: swatch, value: fmt.pct(share(cell), 1), name: kept + (cohort ? " in " + g.during(cell.start) : " after " + count(cell.period, g)) }, people];
      }
      return { title, rows, label: title + ": " + rows.map((row) => row.value + " " + row.name).join(", ") };
    }

    let cellStep = () => 0;

    function renderGrid(model, g) {
      cellStep = (cell) => model.step(share(cell));
      const facts = new WeakMap();
      const columns = range(model.span);
      const rowHead = (name, size) => h("th", { scope: "row" }, h("div", { class: "ek-co-rowhead" },
        h("span", { class: "ek-co-name" }, name), h("span", { class: "ek-co-size" }, fmt.int(size), h("span", { class: "ek-co-unit" }, " " + (size === 1 ? noun.one : noun.many)))));
      const cellNode = (cell, cohort) => {
        if (!cell) return h("td", { class: "ek-co-cell" });
        const kind = cell.period === 0 ? "start" : cell.partial ? "partial" : "s" + (cellStep(cell) + 1);
        const info = describe(cell, g, cohort);
        const node = h("td", { class: "ek-co-cell", tabindex: "-1", "data-col": cell.period, "aria-label": info.label },
          h("span", { class: "ek-co-chip ek-co-chip--" + kind + (cell.period === 0 && cell.partial ? " ek-co-chip--partial" : "") },
            mode === "people" ? fmt.int(cell.active) : fmt.pct(share(cell))));
        facts.set(node, info);
        return node;
      };
      const table = h("table", { class: "ek-co-grid" },
        h("caption", { class: "ek-sr" }, (mode === "people" ? cap(noun.many) : "Share of " + noun.many) + " " + kept + " in each " + g.one +
          " after they joined. Each row is the " + noun.many + " who joined in one " + g.one + "."),
        h("thead", null, h("tr", null,
          h("th", { scope: "col", class: "ek-co-corner" }, h("div", { class: "ek-co-rowhead" }, h("span", null, "Joined"), h("span", { class: "ek-co-size ek-co-wide" }, cap(noun.many)))),
          columns.map((period) => h("th", { scope: "col", "data-col": period }, g.head + " " + period)))),
        h("tbody", { class: "ek-co-all" }, h("tr", null, rowHead("All cohorts", model.members), columns.map((period) => cellNode(model.all[period], null)))),
        h("tbody", { class: "ek-co-rows" }, model.cohorts.map((cohort) =>
          h("tr", null, rowHead(g.name(cohort.start), cohort.size), columns.map((period) => cellNode(cohort.cells[period], cohort))))));
      const wrap = h("div", { class: "ek-co-wrap", role: "region", "aria-label": "Retention by cohort", tabindex: "-1" }, table);
      const key = h("div", { class: "ek-co-key" },
        h("span", { class: "ek-co-keyitem", role: "img", "aria-label": "Color scale from " + fmt.pct(model.lo) + " to " + fmt.pct(model.hi) + " " + kept },
          fmt.pct(model.lo), h("span", { class: "ek-co-steps" }, range(STEPS).map((i) => h("i", { class: "ek-co-chip--s" + (i + 1) }))), fmt.pct(model.hi) + " " + kept),
        h("span", { class: "ek-co-keyitem" }, h("i", { class: "ek-co-chip--partial" }), cap(g.now) + " so far, not final"),
        h("span", { class: "ek-co-keyitem" }, h("i", { class: "ek-co-chip--start" }), g.head + " 0 is the " + g.one + " they joined"));
      stage.replaceChildren(h("div", { class: "ek-co-frame" }, wrap, key));

      /* Pointing at a cell, with the mouse, a finger or the keyboard, shows its numbers and lights up its headers. */
      let lit = [];
      const clear = () => { tip.hide(); lit.forEach((node) => node.classList.remove("ek-co-on")); lit = []; };
      const point = (cell) => {
        const info = facts.get(cell);
        clear();
        if (!info) return;
        const box = cell.getBoundingClientRect(), frame = shell.main.getBoundingClientRect();
        tip.show(info.title, info.rows, box.left - frame.left + box.width / 2 - 14, box.top - frame.top + 4);
        lit = [cell, cell.parentNode.firstElementChild, table.querySelector('thead th[data-col="' + cell.getAttribute("data-col") + '"]')].filter(Boolean);
        lit.forEach((node) => node.classList.add("ek-co-on"));
      };
      const cellOf = (event) => (event.target.closest ? event.target.closest("td[data-col]") : null);
      const focused = () => (table.contains(document.activeElement) ? document.activeElement.closest("td[data-col]") : null);
      table.addEventListener("pointerover", (event) => { const cell = cellOf(event); if (cell) point(cell); });
      table.addEventListener("pointerleave", () => { const cell = focused(); if (cell) point(cell); else clear(); });
      table.addEventListener("focusin", (event) => { const cell = cellOf(event); if (cell) { rove(cell); point(cell); } });
      table.addEventListener("focusout", clear);
      wrap.addEventListener("scroll", () => { clear(); wrap.classList.toggle("ek-co-wrap--moved", wrap.scrollLeft > 0); }, { passive: true });

      /* One stop in the tab order; the arrow keys move between cells from there. */
      let stop = null;
      const rove = (cell) => { if (stop) stop.setAttribute("tabindex", "-1"); stop = cell; cell.setAttribute("tabindex", "0"); };
      const start = table.querySelector('tbody td[data-col="1"]') || table.querySelector("tbody td[data-col]");
      if (start) rove(start);
      table.addEventListener("keydown", (event) => {
        const cell = cellOf(event);
        if (!cell) return;
        if (event.key === "Escape") { clear(); return; }
        const rows = [...table.querySelectorAll("tbody tr")];
        let row = rows.indexOf(cell.parentNode), column = Number(cell.getAttribute("data-col"));
        if (event.key === "ArrowRight") column += 1;
        else if (event.key === "ArrowLeft") column -= 1;
        else if (event.key === "ArrowDown") row += 1;
        else if (event.key === "ArrowUp") row -= 1;
        else if (event.key === "Home") column = 0;
        else if (event.key === "End") column = model.span;
        else return;
        event.preventDefault();
        const cells = rows[Math.min(rows.length - 1, Math.max(0, row))].querySelectorAll("td[data-col]");
        const next = cells[Math.min(cells.length - 1, Math.max(0, column))];
        if (next) { next.focus(); next.scrollIntoView({ block: "nearest", inline: "nearest" }); }
      });
    }

    function renderCurves(model, g) {
      const average = model.all.filter((cell) => !cell.partial).map(share);
      const lines = model.cohorts.map((cohort) => ({ cohort, points: cohort.cells.filter((cell) => !cell.partial).map(share) })).filter((line) => line.points.length > 1);
      if (average.length < 2 || !lines.length) {
        stage.replaceChildren(ui.empty({ title: "Not enough time has passed to draw curves",
          body: "A curve needs at least one full " + g.one + " after " + noun.many + " joined. Until then, the Grid view shows what there is so far." }));
        return;
      }
      const span = average.length;
      const at = model.compare(config.compareAt);
      const marked = at ? lines.filter((line) => line.points.length > at).pop() : null;
      const others = lines.filter((line) => line !== marked);
      const heading = "Share of " + noun.many + " " + kept + ", by " + g.many + " since they joined";
      const title = (period) => (period === 0 ? g.head + " 0, the " + g.one + " they joined" : "After " + count(period, g));
      const values = (period) => [{ name: "Average of all cohorts", value: average[period], kind: "average" },
        ...lines.filter((line) => line.points.length > period).map((line) => ({ name: g.name(line.cohort.start), value: line.points[period], kind: line === marked ? "marked" : "other" }))];

      const host = h("div", { class: "ek-co-chart", tabindex: "0" });
      const live = h("div", { class: "ek-sr", "aria-live": "polite" });
      const legend = h("div", { class: "ek-co-legend" });
      stage.replaceChildren(h("section", { class: "ek-panel ek-co-curves" },
        h("div", { class: "ek-panel-head" }, h("h2", null, heading)),
        h("div", { class: "ek-panel-body" }, legend, host, live)));

      let averageIndex = 0;
      chart = Ekaya.chart(host, () => {
        const colors = { average: theme.token("accent"), marked: theme.series()[1], other: theme.token("context") };
        legend.replaceChildren(ui.legend([
          { label: "Average of all cohorts", color: colors.average, line: true },
          marked ? { label: g.name(marked.cohort.start) + ", the newest cohort with " + count(at, g) + " behind it", color: colors.marked, line: true } : null,
          others.length ? { label: marked ? "Every other cohort" : "Each cohort", color: colors.other, line: true } : null,
        ].filter(Boolean)));
        /* Only the end of the average is labelled; every other value is in the readout and in the Grid view. */
        const labelled = average.map((value, i) => (i === span - 1
          ? { value, label: { show: true, position: "right", formatter: () => fmt.pct(value), color: theme.token("ink"), fontWeight: 600, fontSize: 13 } }
          : value));
        const series = others.map((line) => ({ type: "line", name: g.name(line.cohort.start), data: line.points, silent: true, symbol: "none",
          lineStyle: { width: 1, color: colors.other }, itemStyle: { color: colors.other }, emphasis: { disabled: true }, z: 2 }));
        if (marked) {
          series.push({ type: "line", name: g.name(marked.cohort.start), data: marked.points, symbol: "none",
            lineStyle: { width: 2, color: colors.marked }, itemStyle: { color: colors.marked }, emphasis: { disabled: true }, z: 3 });
        }
        averageIndex = series.length;
        series.push({ type: "line", name: "Average of all cohorts", data: labelled, showSymbol: true, symbolSize: 8,
          lineStyle: { width: 2, color: colors.average }, itemStyle: { color: colors.average, borderColor: theme.token("surface"), borderWidth: 2 },
          emphasis: { disabled: true }, z: 4 });
        return {
          aria: { enabled: true, label: { description: heading + ". The left and right arrow keys read the values " + g.one + " by " + g.one + "; the Grid view has the same numbers as a table." } },
          grid: { left: 8, right: 44, top: 24, bottom: 30, containLabel: true },
          xAxis: { type: "category", boundaryGap: false, data: range(span).map(String), name: cap(g.many) + " since joining", nameLocation: "middle", nameGap: 30 },
          yAxis: { type: "value", min: 0, max: 1, interval: 0.25, axisLabel: { formatter: (value) => fmt.pct(value) } },
          tooltip: { trigger: "axis", confine: true, formatter: (params) => {
            const period = Array.isArray(params) && params.length ? params[0].dataIndex : 0;
            return h("div", { class: "ek-co-readout" }, h("div", { class: "ek-tip-title" }, title(period)),
              values(period).map((item) => h("div", { class: "ek-tip-row" }, h("i", { style: { "--ek-swatch": colors[item.kind] } }), h("b", null, fmt.pct(item.value)), h("span", null, item.name))));
          } },
          series,
        };
      });

      /* The keyboard reads the chart one period at a time, the same readout the pointer gets. */
      let period = Math.min(at || 1, span - 1);
      const act = (action) => { if (chart && chart.chart) chart.chart.dispatchAction(action); };
      const read = () => {
        act({ type: "showTip", seriesIndex: averageIndex, dataIndex: period });
        live.textContent = title(period) + ": " + values(period).map((item) => item.name + " " + fmt.pct(item.value)).join(", ");
      };
      host.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight") period += 1;
        else if (event.key === "ArrowLeft") period -= 1;
        else if (event.key === "Home") period = 0;
        else if (event.key === "End") period = span - 1;
        else if (event.key === "Escape") { act({ type: "hideTip" }); return; }
        else return;
        event.preventDefault();
        period = Math.min(span - 1, Math.max(0, period));
        read();
      });
      host.addEventListener("focus", () => { if (host.matches(":focus-visible")) read(); });
      host.addEventListener("blur", () => act({ type: "hideTip" }));
    }

    load();
    return { reload: () => load({ fresh: true }), shell };
  }

  Ekaya.cohorts = cohorts;
})(window);
