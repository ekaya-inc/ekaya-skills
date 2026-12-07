/* Ekaya Kit: Scorecard.
   The few numbers that say whether the business is healthy, checked every week or month: where each one is
   now, which way it is moving and whether it is on target.

   Ekaya.scorecard({
     mount, projectId, title, subtitle,     // title defaults to the scorecard's name in the data
     periods: 26,                           // weeks or months of history to load; the Request caps it at 104
     currency: "USD",                       // what a new money metric starts with
     requests: { scorecard, logValues, clearValue, addMetric, editMetric, archiveMetric },
   })

   Only scorecard is required. Leave a write Request out and its control does not appear, so the same
   component serves a read-only scorecard.

   One read loads the page. Stepping back a period, the table, and a metric's chart and history are all worked
   out in the browser from that one answer, and every write returns the rows it stored, so the page re-reads
   only when you press Refresh or a change could not be confirmed. Every read and every change counts against
   the Project's daily Requests.

   Units. What a person types is what is stored, for every unit: a currency metric holds an amount in its own
   currency code, duration_hours holds hours (31.5), and a percent metric holds percentage points, so 92 means
   92% and its target is in the same points. Nothing is stored as a fraction.

   Missing periods. A period nobody logged has no row. The page lays the rows on the calendar of periods from
   first_period to current_period, so a missing week is a gap in the line and "Not logged yet" on the tile,
   never a zero.

   Rows the read Request returns (the view contract):
     scorecard: takes periods. One row per metric and logged period: board_name, grain ("week" | "month"),
                current_period, first_period, then the metric: metric_key, name, unit ("number" | "currency" |
                "percent" | "duration_hours"), currency, direction ("up" | "down": which way is good), target,
                target_kind ("at_least" | "at_most"), position, then the number: period_start, value, note.
                A metric with nothing logged is one row with a null period_start; a scorecard with no metrics
                is one row with a null metric_key.
   Parameters the write Requests take, and the rows each returns so the page never has to re-read:
     logValues     period_start, entries [{ metric_key, value, note }]  -> metric_key, period_start, value, note
                   (one statement for every number in the dialog; period_start comes back as the first day of
                   its week or month, whatever day was sent)
     clearValue    metric_key, period_start                             -> metric_key, period_start
     addMetric     metric_key, name, unit, currency, direction, target, target_kind
                                                                        -> the metric's columns and restored
                   (the key of an archived metric brings it back with its numbers: restored is true;
                   the key of a metric already on the scorecard changes 0 rows)
     editMetric    metric_key, name, unit, currency, direction, target, target_kind -> the metric's columns
     archiveMetric metric_key                                           -> metric_key

   Ekaya.scorecard.model(rows) and the wording helpers (show, change, standing, targetText, periodName) are
   plain functions, exposed so they can be tested without a page.
*/
(function (global) {
  "use strict";
  const Ekaya = global.Ekaya;
  const { h, svg, icon, fmt, ui, toDate, isoDay } = Ekaya;

  const locale = (typeof navigator !== "undefined" && navigator.language) || "en-US";
  const HOURS = new Intl.NumberFormat(locale, { style: "unit", unit: "hour", unitDisplay: "short", maximumFractionDigits: 1 });
  const LONG_MONTH = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
  const MINUS = "\u2212"; // a true minus sign, the width of a plus
  const SPAN = 12; // periods in a sparkline and in the table
  const UNITS = [
    { value: "number", label: "A count or plain number" },
    { value: "currency", label: "Money" },
    { value: "percent", label: "A percentage" },
    { value: "duration_hours", label: "Hours" },
  ];
  const STARTERS = [
    { name: "Revenue", unit: "currency", direction: "up", why: "Money that came in" },
    { name: "New customers", unit: "number", direction: "up", why: "People who said yes" },
    { name: "Qualified leads", unit: "number", direction: "up", why: "People who might say yes next" },
  ];
  const blank = (v) => v === null || v === undefined || v === "";
  const num = (v) => (blank(v) || !Number.isFinite(Number(v)) ? null : Number(v));
  const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const kindOf = (metric) => metric.target_kind || (metric.direction === "down" ? "at_most" : "at_least");

  /* ---------- The one read, shaped for the page ---------- */

  function step(iso, grain, n) {
    const d = toDate(iso);
    return isoDay(grain === "month" ? new Date(d.getFullYear(), d.getMonth() + n, 1) : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * n));
  }
  function metricOf(row) {
    return { metric_key: row.metric_key, name: row.name || row.metric_key, unit: row.unit || "number", currency: row.currency || null,
      direction: row.direction === "down" ? "down" : "up", target: num(row.target), target_kind: row.target_kind || null, position: Number(row.position) || 0 };
  }
  /* periods is every period from first_period to current_period, oldest first. values holds only what was
     logged, keyed "metric_key|period", so a period nobody logged reads as nothing, never as zero. */
  function model(rows) {
    const head = rows[0] || {};
    const grain = head.grain === "month" ? "month" : "week";
    const periods = [], first = isoDay(head.first_period), current = isoDay(head.current_period);
    if (first && current) for (let at = first; at <= current && periods.length < 240; at = step(at, grain, 1)) periods.push(at);
    const metrics = [], seen = new Set(), values = new Map();
    for (const row of rows) {
      if (blank(row.metric_key)) continue;
      if (!seen.has(row.metric_key)) { seen.add(row.metric_key); metrics.push(metricOf(row)); }
      const at = isoDay(row.period_start), value = num(row.value);
      if (at && value !== null) values.set(row.metric_key + "|" + at, { value, note: row.note || "" });
    }
    return { board: { name: head.board_name || "", grain, exists: rows.length > 0 }, periods, metrics, values };
  }

  /* ---------- Words and numbers ---------- */

  /* show(metric, 12480) → "$12,480", "92%", "31.5 hr". In full below a million; short: true is for an axis
     that reaches ten thousand, where every tick is written the short way ("$9K", "$10K"). */
  function show(metric, value, { short = false } = {}) {
    const n = num(value);
    if (n === null) return "—";
    if (metric.unit === "percent") return fmt.pct(n / 100, 1);
    if (metric.unit === "duration_hours") return HOURS.format(n);
    const money = metric.unit === "currency";
    if (short) {
      try { return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1, ...(money ? { style: "currency", currency: metric.currency || "USD" } : {}) }).format(n); }
      catch { return fmt.compact(n); }
    }
    const big = Math.abs(n) >= 1e6;
    return money ? fmt.money(n, metric.currency || "USD", { compact: big }) : big ? fmt.compact(n) : fmt.num(n, 2);
  }
  const points = (size) => fmt.num(size, 1) + (Math.abs(size - 1) < 1e-9 ? " point" : " points");

  /* The change from an earlier number: signed, in the metric's own unit, and whether that is good for this
     metric. A percent metric changes in points; small counts skip the percentage, which would only shout. */
  function change(metric, value, before) {
    const now = num(value), was = num(before);
    if (now === null || was === null) return null;
    const diff = now - was, size = Math.abs(diff);
    if (size < 1e-9) return { diff: 0, text: "No change", tone: "flat", up: false };
    const up = diff > 0;
    let text = (up ? "+" : MINUS) + (metric.unit === "percent" ? points(size) : show(metric, size));
    if (metric.unit !== "percent" && Math.abs(was) >= 10) { const share = size / Math.abs(was); text += " (" + fmt.pct(share, share < 0.1 ? 1 : 0) + ")"; }
    return { diff, text, up, tone: up === (metric.direction !== "down") ? "good" : "bad" };
  }

  /* Where a number stands against the metric's target; null when there is no target or no number. */
  function standing(metric, value) {
    const target = num(metric.target), now = num(value);
    if (target === null || now === null) return null;
    const most = kindOf(metric) === "at_most";
    if (most ? now <= target : now >= target) return { on: true, text: "On target" };
    const gap = Math.abs(now - target), side = most ? " above target" : " below target";
    if (metric.unit === "percent") return { on: false, text: points(gap) + side };
    if (target === 0) return { on: false, text: show(metric, gap) + side };
    const share = gap / Math.abs(target);
    return { on: false, text: (share < 0.005 ? "Less than 1%" : fmt.pct(share)) + side };
  }
  function targetText(metric) {
    if (num(metric.target) === null) return "";
    return "Target " + (kindOf(metric) === "at_most" ? "at most " : "at least ") + show(metric, metric.target);
  }
  /* The meter: the number against a track whose target mark sits at four fifths, until the number outgrows it. */
  function gauge(metric, value) {
    const target = num(metric.target), now = num(value);
    if (target === null || target < 0 || (now !== null && now < 0)) return null;
    const full = Math.max(now || 0, target / 0.8, 1e-9);
    return { fill: (now || 0) / full, mark: target / full };
  }

  /* "Week of Dec 7" or "December 2026". form "short" is for column heads ("Dec 7", "Dec 2026");
     form "in" reads inside a sentence ("the week of Dec 7"). */
  function periodName(iso, grain, form) {
    if (!toDate(iso)) return "";
    const month = grain === "month";
    if (form === "short") return month ? fmt.month(iso) : fmt.date(iso, "short");
    if (month) return LONG_MONTH.format(toDate(iso));
    return (form === "in" ? "the week of " : "Week of ") + fmt.date(iso);
  }
  function periodWhen(behind, grain) {
    return behind === 0 ? "This " + grain : behind === 1 ? "Last " + grain : behind + " " + grain + "s ago";
  }

  /* A y-axis that holds every number and the target on round steps, from zero when zero is near. */
  function niceScale(numbers) {
    let lo = Math.min(...numbers), hi = Math.max(...numbers);
    if (lo === hi) { lo -= Math.abs(lo) * 0.1 || 1; hi += Math.abs(hi) * 0.1 || 1; }
    const span = hi - lo;
    lo = lo >= 0 && lo <= span ? 0 : lo - span * 0.08;
    hi += span * 0.08;
    const rough = (hi - lo) / 4, power = 10 ** Math.floor(Math.log10(rough)), unit = rough / power;
    const size = (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10) * power;
    return { min: Math.floor(lo / size) * size, max: Math.ceil(hi / size) * size, step: size };
  }

  function slug(name, taken) {
    const base = String(name).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "metric";
    let key = base, n = 2;
    while (taken.includes(key)) key = base + "-" + n++;
    return key;
  }

  function scorecard(options) {
    const config = { periods: 26, currency: "USD", ...options };
    const R = config.requests || {};
    const data = Ekaya.connect({ projectId: config.projectId, base: config.base });

    let state = model([]), cursor = 0, loadedAt = null, openKey = null, plot = null;
    const grain = () => state.board.grain;
    const last = () => state.periods.length - 1;
    const cell = (metric, index) => state.values.get(metric.metric_key + "|" + state.periods[index]) || null;
    const valueAt = (metric, index) => { const c = cell(metric, index); return c ? c.value : null; };
    /* The nearest earlier period that has a number: what "vs last week" compares with. */
    const earlier = (metric, index) => { for (let i = index - 1; i >= 0; i--) if (cell(metric, i)) return i; return -1; };
    const metricBy = (key) => state.metrics.find((m) => m.metric_key === key);
    /* "last week", "the week before" or "the week of Nov 9": the earlier period, as seen from the one shown. */
    function nameFrom(index, before) {
      if (before === index - 1) return index === last() ? "last " + grain() : "the " + grain() + " before";
      return periodName(state.periods[before], grain(), "in");
    }
    function logTitle(index) {
      const behind = last() - index;
      if (behind <= 1) return "Log " + (behind ? "last " : "this ") + grain() + "'s numbers";
      return "Log numbers for " + (grain() === "month" ? periodName(state.periods[index], "month") : fmt.date(state.periods[index], "short"));
    }

    const logLabel = h("span", null, "Log this week's numbers");
    const logButton = h("button", { type: "button", class: "ek-btn ek-btn--primary", onClick: () => openLog() }, logLabel);
    const addButton = h("button", { type: "button", class: "ek-btn ek-sc-add", "aria-label": "Add metric", onClick: () => openEditor(null) }, icon("plus"), h("span", null, "Add metric"));
    const refreshButton = ui.button("", { icon: "refresh", kind: "quiet", title: "Refresh", onClick: () => load() });
    const shell = ui.shell({
      mount: config.mount, title: config.title || "Scorecard", subtitle: config.subtitle,
      views: [{ id: "tiles", label: "Tiles", icon: "chart" }, { id: "table", label: "Table", icon: "table" }],
      onView: () => render(), actions: [refreshButton, R.addMetric ? addButton : null, R.logValues ? logButton : null],
    });
    shell.root.classList.add("ek-sc");

    const prevButton = ui.button("", { icon: "left", kind: "quiet", title: "Previous week", onClick: () => go(cursor - 1) });
    const nextButton = ui.button("", { icon: "right", kind: "quiet", title: "Next week", onClick: () => go(cursor + 1) });
    const todayButton = ui.button("Back to this week", { small: true, onClick: () => go(last()) });
    const periodTitle = h("strong"), periodNote = h("span");
    const tally = h("p", { class: "ek-sc-tally" });
    const bar = h("div", { class: "ek-toolbar ek-sc-bar", hidden: true },
      h("div", { class: "ek-sc-period", role: "group", "aria-label": "Period shown" }, prevButton,
        h("div", { class: "ek-sc-period-name", "aria-live": "polite" }, periodTitle, periodNote), nextButton),
      todayButton, h("span", { class: "ek-grow" }), tally);
    const notice = h("div");
    const stage = h("div");
    const live = h("div", { class: "ek-sr", "aria-live": "polite" });
    const keysHint = h("p", { class: "ek-sr", id: "ek-sc-keys-" + Math.random().toString(36).slice(2, 8) },
      "Enter opens the history. The left and right arrow keys read the last " + SPAN + " periods.");
    shell.main.append(notice, bar, stage, live, keysHint);

    function go(index) {
      cursor = Math.min(last(), Math.max(0, index));
      render();
    }

    /* ---------- Loading ---------- */

    /* The whole scorecard is one read. After that the page changes its own copy as you work and re-reads only
       when you press Refresh or a change could not be confirmed. */
    async function load({ quiet = false } = {}) {
      if (!quiet) shell.busy(true);
      let result;
      try { result = await data.read(R.scorecard, { periods: config.periods }); }
      catch (error) {
        shell.busy(false);
        notice.replaceChildren(ui.failed(error, () => load()));
        if (!loadedAt) { stage.replaceChildren(); bar.hidden = true; }
        return;
      }
      shell.busy(false);
      const shown = loadedAt && cursor < last() ? state.periods[cursor] : null; // stay on the period being looked at
      state = model(result.rows);
      cursor = shown && state.periods.includes(shown) ? state.periods.indexOf(shown) : last();
      loadedAt = new Date();
      notice.replaceChildren(!state.board.exists ? ui.banner("This scorecard has not been set up yet, so there is nothing to show. Ask your assistant to create it.", { tone: "danger" })
        : result.mocked ? ui.banner("Showing sample data. Real data appears once the Requests behind this app run.", { tone: "warn" }) : "");
      if (!config.title && state.board.name) { shell.header.querySelector("h1").textContent = state.board.name; document.title = state.board.name; }
      shell.setSync("Updated " + new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(loadedAt));
      render();
      if (drawer.el.open && openKey) { if (metricBy(openKey)) openMetric(openKey); else drawer.close(); }
    }

    /* ---------- Rendering ---------- */

    function render() {
      if (!loadedAt) return;
      const any = state.metrics.length > 0;
      bar.hidden = !any; logButton.hidden = !any; addButton.hidden = !state.board.exists;
      if (!any) { stage.replaceChildren(state.board.exists ? starter() : ""); return; }
      renderBar();
      stage.replaceChildren(...(shell.view() === "table" ? renderTable() : renderTiles()));
    }

    function renderBar() {
      const behind = last() - cursor, unit = grain();
      periodTitle.textContent = periodName(state.periods[cursor], unit);
      periodNote.textContent = periodWhen(behind, unit);
      prevButton.disabled = cursor <= 0; nextButton.disabled = behind === 0;
      for (const [button, text] of [[prevButton, "Previous " + unit], [nextButton, "Next " + unit]]) { button.title = text; button.setAttribute("aria-label", text); }
      todayButton.hidden = behind === 0; todayButton.textContent = "Back to this " + unit;
      logLabel.textContent = logTitle(cursor);
      const logged = state.metrics.filter((m) => cell(m, cursor)).length;
      const off = state.metrics.filter((m) => { const s = standing(m, valueAt(m, cursor)); return s && !s.on; }).length;
      tally.textContent = logged + " of " + state.metrics.length + " logged" + (off ? ", " + off + " off target" : "");
    }

    /* The delta: an arrow for the direction, the signed change in words, the color for whether that is good,
       and what it is compared with. A metric where lower is better says so on its tile, so the arrow and the
       words carry the meaning without the color. */
    function deltaNode(metric, index) {
      const before = earlier(metric, index);
      if (before < 0) return h("span", { class: "ek-muted" }, "The first number logged");
      const delta = change(metric, valueAt(metric, index), valueAt(metric, before));
      return [h("span", { class: "ek-delta ek-delta--" + delta.tone },
        delta.tone === "flat" ? null : icon(delta.up ? "up" : "down"), delta.text),
        h("span", { class: "ek-muted" }, "vs " + nameFrom(index, before)),
        delta.tone === "flat" ? null : h("span", { class: "ek-sr" }, delta.tone === "good" ? "(better)" : "(worse)")];
    }
    function statusNode(metric, value) {
      const stand = standing(metric, value);
      return stand ? h("span", { class: "ek-sc-status ek-sc-status--" + (stand.on ? "good" : "bad") }, icon(stand.on ? "check" : "alert"), stand.text) : null;
    }
    function targetNode(metric, value) {
      if (metric.target === null) return null;
      const meter = gauge(metric, value), stand = standing(metric, value);
      return h("div", { class: "ek-sc-target" },
        meter ? h("div", { class: "ek-sc-meter ek-sc-meter--" + (!stand ? "idle" : stand.on ? "good" : "bad"), "aria-hidden": "true",
          style: { "--ek-sc-fill": (meter.fill * 100).toFixed(1) + "%", "--ek-sc-mark": (meter.mark * 100).toFixed(1) + "%" } }, h("i"), h("b")) : null,
        h("div", { class: "ek-sc-target-words" }, statusNode(metric, value), h("span", { class: "ek-muted" }, targetText(metric))));
    }

    /* The sparkline: the last twelve periods as one quiet line, broken where a period has no number, with the
       period being shown marked in the accent. The line stretches with the tile; the dots are placed over it. */
    function sparkline(metric) {
      const from = Math.max(0, cursor - SPAN + 1), series = [];
      for (let i = from; i <= cursor; i++) series.push(valueAt(metric, i));
      const known = series.filter((v) => v !== null), n = series.length;
      const lo = Math.min(...known), hi = Math.max(...known);
      const x = (i) => (n > 1 ? (i / (n - 1)) * 100 : 100);
      const y = (v) => (hi === lo ? 50 : 100 - ((v - lo) / (hi - lo)) * 100);
      const at = (i) => ({ left: x(i) + "%", top: y(series[i]) + "%" });
      let path = "";
      const dots = [];
      series.forEach((v, i) => {
        if (v === null) return;
        const joined = i > 0 && series[i - 1] !== null;
        path += (joined ? "L" : "M") + x(i).toFixed(2) + " " + y(v).toFixed(2);
        if (i === n - 1) dots.push(h("i", { class: "ek-sc-dot ek-sc-dot--now", style: at(i) }));
        else if (!joined && series[i + 1] === null) dots.push(h("i", { class: "ek-sc-dot", style: at(i) }));
      });
      const probe = h("i", { class: "ek-sc-dot ek-sc-dot--probe", hidden: true });
      const box = h("div", { class: "ek-sc-plot" },
        svg("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none" }, svg("path", { d: path, "vector-effect": "non-scaling-stroke" })), dots, probe);
      return { node: h("div", { class: "ek-sc-spark", "aria-hidden": "true" }, box), box, probe, series, from, x, y, at };
    }

    function tile(metric) {
      const value = valueAt(metric, cursor), before = earlier(metric, cursor), unit = grain();
      const open = h("button", { type: "button", class: "ek-sc-open", "aria-describedby": keysHint.id, onClick: () => openMetric(metric.metric_key) }, metric.name);
      const spark = sparkline(metric);
      const node = h("article", { class: "ek-sc-tile", "data-metric": metric.metric_key },
        h("header", { class: "ek-sc-tile-head" }, h("h2", null, open),
          metric.direction === "down" ? h("span", { class: "ek-sc-hint" }, "Lower is better") : null),
        value !== null
          ? [h("p", { class: "ek-sc-value" }, show(metric, value)), h("p", { class: "ek-sc-delta" }, deltaNode(metric, cursor))]
          : [h("p", { class: "ek-sc-value ek-sc-value--none" }, "Not logged yet"),
            h("p", { class: "ek-sc-delta" },
              h("span", { class: "ek-muted" }, before < 0 ? "No numbers yet" : cap(nameFrom(cursor, before)) + " it was " + show(metric, valueAt(metric, before))),
              R.logValues ? h("button", { type: "button", class: "ek-btn ek-btn--small ek-sc-log", onClick: () => openLog(metric.metric_key) }, "Log it") : null)],
        targetNode(metric, value), spark.node);

      /* Hover, or the arrow keys on a focused tile, read any of the twelve periods. */
      const tip = ui.tooltip(node);
      let reading = null;
      const read = (i, spoken) => {
        reading = i;
        if (i === null) { tip.hide(); spark.probe.hidden = true; return; }
        const index = spark.from + i, v = spark.series[i], held = cell(metric, index), was = earlier(metric, index);
        const delta = v !== null && was >= 0 ? change(metric, v, valueAt(metric, was)) : null;
        const rows = [{ value: v === null ? "Not logged" : show(metric, v), name: delta ? delta.text : "" }];
        if (held && held.note) rows.push({ value: "", name: held.note });
        const plotBox = spark.box.getBoundingClientRect(), own = node.getBoundingClientRect();
        spark.probe.hidden = v === null;
        if (v !== null) Object.assign(spark.probe.style, spark.at(i));
        tip.show(periodName(state.periods[index], unit), rows, plotBox.left - own.left + (spark.x(i) / 100) * plotBox.width,
          plotBox.top - own.top + (v === null ? 0.5 : spark.y(v) / 100) * plotBox.height);
        if (spoken) live.textContent = periodName(state.periods[index], unit) + ": " + rows[0].value + (rows[0].name ? ", " + rows[0].name : "");
      };
      const slots = spark.series.length;
      node.addEventListener("pointermove", (event) => {
        const r = spark.box.getBoundingClientRect();
        if (event.clientY < r.top - 12 || event.clientY > r.bottom + 12 || !r.width) { read(null); return; }
        read(Math.min(slots - 1, Math.max(0, Math.round(((event.clientX - r.left) / r.width) * (slots - 1)))));
      });
      node.addEventListener("pointerleave", () => read(null));
      open.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        read(reading === null ? slots - 1 : Math.min(slots - 1, Math.max(0, reading + (event.key === "ArrowRight" ? 1 : -1))), true);
      });
      open.addEventListener("blur", () => read(null));
      return node;
    }

    function renderTiles() {
      return [h("div", { class: "ek-sc-grid" }, state.metrics.map(tile))];
    }

    /* The table: the same numbers as plain data. A cell carries a small mark for its target (filled when met,
       hollow when missed) and nothing else: the numbers stay in ink. */
    function renderTable() {
      const from = Math.max(0, cursor - SPAN + 1), unit = grain();
      const columns = [{ key: "name", label: "Metric", render: (m) => h("span", { class: "ek-sc-rowname" }, h("strong", null, m.name),
        h("small", null, [targetText(m), m.direction === "down" ? "lower is better" : ""].filter(Boolean).join(", ") || "No target")) }];
      for (let i = from; i <= cursor; i++) {
        columns.push({ key: state.periods[i], label: periodName(state.periods[i], unit, "short"), align: "right", render: (m) => {
          const value = valueAt(m, i), stand = standing(m, value);
          if (value === null) return h("span", { class: "ek-sc-cell ek-muted" }, "—", h("span", { class: "ek-sr" }, "not logged"), h("i", { class: "ek-sc-mark" }));
          return h("span", { class: "ek-sc-cell" }, show(m, value),
            h("i", { class: "ek-sc-mark" + (stand ? (stand.on ? " ek-sc-mark--good" : " ek-sc-mark--bad") : ""), title: stand ? stand.text : null }),
            stand ? h("span", { class: "ek-sr" }, stand.text) : null);
        } });
      }
      const table = ui.table(columns, state.metrics, { onRow: (m) => openMetric(m.metric_key), label: "Every metric for the last " + SPAN + " " + unit + "s" });
      table.classList.add("ek-sc-table");
      const key = h("div", { class: "ek-legend ek-sc-key" },
        h("span", null, h("i", { class: "ek-sc-mark ek-sc-mark--good" }), "On target"),
        h("span", null, h("i", { class: "ek-sc-mark ek-sc-mark--bad" }), "Off target"));
      return [table, key];
    }

    /* A scorecard with no metrics yet: say what a good first three are, one click each. */
    function starter() {
      const can = !!R.addMetric;
      return h("div", { class: "ek-sc-start" },
        h("strong", null, "Start with three numbers"),
        h("p", null, "A good first three are the money coming in, the customers you won, and the thing that brings the next ones. " +
          "Add them, log them every " + grain() + ", and add more once the habit sticks."),
        h("ul", null, STARTERS.map((s) => h("li", null, can
          ? h("button", { type: "button", class: "ek-sc-starter", onClick: () => openEditor(null, s) }, icon("plus"), h("span", null, h("strong", null, s.name), h("small", null, s.why)))
          : h("div", { class: "ek-sc-starter" }, h("span", null, h("strong", null, s.name), h("small", null, s.why)))))),
        can ? ui.button("Add metric", { kind: "primary", icon: "plus", onClick: () => openEditor(null) }) : null);
    }

    /* ---------- Writes ---------- */

    /* Every write answers with the rows it stored, and the page changes its own copy from them. Each of these
       returns false after re-reading, which happens only when the answer shows the scorecard changed elsewhere. */
    async function logNumbers(period, entries) {
      const result = await data.write(R.logValues, { period_start: period, entries });
      for (const row of result.rows) state.values.set(row.metric_key + "|" + isoDay(row.period_start), { value: Number(row.value), note: row.note || "" });
      if (result.rows.length >= entries.length) return true;
      await load({ quiet: true });
      return false;
    }
    async function clearNumber(metric, period) {
      const result = await data.write(R.clearValue, { metric_key: metric.metric_key, period_start: period });
      if (!result.rows.length) { await load({ quiet: true }); return false; }
      state.values.delete(metric.metric_key + "|" + isoDay(result.rows[0].period_start));
      return true;
    }
    /* What every failed write does: an unknown outcome re-reads, because the change may have been applied. */
    async function unsure(error) {
      ui.toast(error.message, { tone: "danger" });
      await load({ quiet: true });
    }
    function refresh() {
      render();
      if (drawer.el.open && openKey) { if (metricBy(openKey)) openMetric(openKey); else drawer.close(); }
    }

    /* ---------- Log a period's numbers ---------- */

    /* One dialog, every metric, one save. Only the numbers that changed are sent, all in one statement, so a
       whole week costs one Request. A number that was emptied is removed, one Request each. */
    function openLog(focusKey) {
      const index = cursor, period = state.periods[index], unit = grain();
      const box = ui.dialog({ title: logTitle(index), subtitle: periodName(period, unit), onClose: () => box.destroy() });
      box.el.classList.add("ek-sc-logbox");
      const id = "ek-sc-log-" + Math.random().toString(36).slice(2, 8);
      const rows = state.metrics.map((metric) => {
        const held = cell(metric, index), before = earlier(metric, index);
        const input = h("input", { class: "ek-input", type: "number", step: "any", inputmode: "decimal", id: id + "-" + metric.metric_key,
          value: held ? held.value : "" });
        const problem = h("p", { class: "ek-form-error", role: "alert", hidden: true });
        const about = [metric.unit === "currency" ? "In " + (metric.currency || "USD") : metric.unit === "percent" ? "In percent" : metric.unit === "duration_hours" ? "In hours" : "",
          before < 0 ? "" : cap(nameFrom(index, before)) + " " + show(metric, valueAt(metric, before))].filter(Boolean).join(". ");
        const node = h("li", { class: "ek-sc-logrow" },
          h("label", { for: input.id }, h("strong", null, metric.name), about ? h("small", null, about) : null), input, problem);
        return { metric, input, problem, node, was: held ? held.value : null, note: held ? held.note : "" };
      });
      const problem = h("p", { class: "ek-form-error", role: "alert" });
      const form = h("form", { id, novalidate: true }, h("ul", { class: "ek-sc-loglist" }, rows.map((row) => row.node)), problem);
      const save = ui.button("Save numbers", { kind: "primary", type: "submit" });
      save.setAttribute("form", id);
      box.body.append(form);
      box.setFoot(ui.button("Cancel", { onClick: () => box.close() }), save);

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (save.disabled) return;
        problem.textContent = "";
        const entries = [], clears = [];
        let wrong = null;
        for (const row of rows) {
          const raw = row.input.value.trim(), value = Number(raw);
          const bad = row.input.validity.badInput || (raw !== "" && !Number.isFinite(value));
          row.problem.hidden = !bad; row.problem.textContent = bad ? "Type a number, or leave it empty." : "";
          if (bad) { wrong = wrong || row; continue; }
          if (raw === "") { if (row.was !== null && R.clearValue) clears.push(row); }
          else if (value !== row.was) entries.push({ row, value });
        }
        if (wrong) { wrong.input.focus(); return; }
        if (!entries.length && !clears.length) { box.close(); ui.toast("Nothing changed, so nothing was saved"); return; }
        save.disabled = true; save.setAttribute("aria-busy", "true");
        let saved = 0, removed = 0, current = true;
        const count = (n) => n + (n === 1 ? " number" : " numbers");
        const done = () => [saved ? "Saved " + count(saved) : "", removed ? (saved ? "removed " + removed : "Removed " + count(removed)) : ""].filter(Boolean).join(" and ");
        try {
          if (entries.length) {
            current = await logNumbers(period, entries.map((e) => ({ metric_key: e.row.metric.metric_key, value: e.value, note: e.row.note || null })));
            for (const e of entries) e.row.was = e.value;
            saved = entries.length;
          }
          for (const row of clears) { if (!current) break; current = await clearNumber(row.metric, period); row.was = null; removed++; }
        } catch (error) {
          save.disabled = false; save.removeAttribute("aria-busy");
          if (error.kind === "indeterminate") { box.close(); await unsure(error); return; }
          refresh();
          problem.textContent = (saved || removed ? done() + ", then stopped. " : "") + error.message;
          return;
        }
        box.close();
        if (current) refresh();
        ui.toast(current ? done() + " for " + periodName(period, unit, "in")
          : "The scorecard changed while you were typing. It has been refreshed; check the numbers.", current ? {} : { tone: "danger" });
      });
      box.open();
      const first = (focusKey && rows.find((row) => row.metric.metric_key === focusKey)) || rows.find((row) => row.was === null) || rows[0];
      if (first) { first.input.focus(); first.input.select(); }
    }

    /* ---------- A metric's history ---------- */

    const drawer = ui.drawer({ title: "", onClose: () => { openKey = null; if (plot) { plot.dispose(); plot = null; } } });
    drawer.el.classList.add("ek-sc-drawer");

    function openMetric(key, pickIndex) {
      const metric = metricBy(key);
      if (!metric) return;
      if (plot) { plot.dispose(); plot = null; }
      openKey = key;
      const unit = grain(), value = valueAt(metric, cursor);
      const firstLogged = state.periods.findIndex((_, i) => cell(metric, i));
      const start = firstLogged < 0 ? cursor : Math.min(firstLogged, cursor); // history begins at the first number
      drawer.setTitle(metric.name, (unit === "month" ? "Monthly" : "Weekly") + ", " + (metric.direction === "down" ? "lower" : "higher") + " is better");

      const now = h("div", { class: "ek-sc-now" },
        h("p", { class: "ek-sc-value" + (value === null ? " ek-sc-value--none" : "") }, value === null ? "Not logged yet" : show(metric, value)),
        h("p", { class: "ek-sc-delta" }, h("span", { class: "ek-muted" }, periodName(state.periods[cursor], unit)), value === null ? null : deltaNode(metric, cursor)));
      const chartHost = firstLogged < 0 ? h("p", { class: "ek-muted" }, "No numbers yet. Log the first one below.") : h("div", { class: "ek-sc-chart" });

      const rows = [];
      for (let i = last(); i >= start; i--) rows.push({ index: i, held: cell(metric, i) });
      const history = ui.table([
        { key: "period", label: cap(unit), render: (r) => periodName(state.periods[r.index], unit, "short") },
        { key: "value", label: "Number", align: "right", render: (r) => (r.held ? show(metric, r.held.value) : h("span", { class: "ek-muted" }, "Not logged")) },
        { key: "change", label: "Change", align: "right", render: (r) => {
          const was = earlier(metric, r.index), delta = r.held && was >= 0 ? change(metric, r.held.value, valueAt(metric, was)) : null;
          return delta ? h("span", { class: "ek-delta ek-delta--" + delta.tone }, delta.tone === "flat" ? null : icon(delta.up ? "up" : "down"), delta.text) : "";
        } },
        { key: "note", label: "Note", render: (r) => (r.held && r.held.note) || "" },
      ], rows, { onRow: R.logValues ? (r) => pick(r.index, true) : null, label: metric.name + " by " + unit });

      /* Log or correct one period. */
      const select = h("select", { class: "ek-select" }, rows.map((r) => h("option", { value: r.index }, periodName(state.periods[r.index], unit))));
      const input = h("input", { class: "ek-input", type: "number", step: "any", inputmode: "decimal", required: true });
      const note = h("input", { class: "ek-input", type: "text", placeholder: "What explains this number? Optional" });
      const problem = h("p", { class: "ek-form-error", role: "alert" });
      const saveButton = ui.button("Save number", { kind: "primary", type: "submit" });
      const removeButton = ui.button("Remove this number", { kind: "quiet", onClick: () => remove() });
      const picked = () => Number(select.value);
      function pick(index, focus) {
        const held = cell(metric, index);
        select.value = String(index);
        input.value = held ? held.value : ""; note.value = held ? held.note : "";
        removeButton.hidden = !held || !R.clearValue;
        problem.textContent = "";
        if (focus) { input.focus(); input.select(); }
      }
      select.addEventListener("change", () => pick(picked()));
      const numberLabel = metric.unit === "currency" ? "Amount in " + (metric.currency || "USD") : metric.unit === "percent" ? "Percent" : metric.unit === "duration_hours" ? "Hours" : "Number";
      const form = h("form", { class: "ek-sc-form", novalidate: true },
        h("div", { class: "ek-row" }, h("label", { class: "ek-field" }, h("span", null, cap(unit)), select), h("label", { class: "ek-field" }, h("span", null, numberLabel), input)),
        h("label", { class: "ek-field" }, h("span", null, "Note"), note), problem,
        h("div", { class: "ek-form-actions" }, removeButton, saveButton));
      const busy = (on) => { saveButton.disabled = on; removeButton.disabled = on; };
      const failed = async (error) => {
        busy(false);
        if (error.kind === "indeterminate") await unsure(error); else problem.textContent = error.message;
      };
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (saveButton.disabled) return;
        const raw = input.value.trim(), amount = Number(raw), index = picked();
        if (raw === "" || input.validity.badInput || !Number.isFinite(amount)) { problem.textContent = "Type the number for this " + unit + "."; input.focus(); return; }
        busy(true);
        try {
          const current = await logNumbers(state.periods[index], [{ metric_key: metric.metric_key, value: amount, note: note.value.trim() || null }]);
          if (current) { refresh(); ui.toast("Saved " + show(metric, amount) + " for " + periodName(state.periods[index], unit, "in")); }
        } catch (error) { await failed(error); }
      });
      async function remove() {
        const index = picked();
        busy(true);
        try { if (await clearNumber(metric, state.periods[index])) { refresh(); ui.toast("Removed the number for " + periodName(state.periods[index], unit, "in")); } }
        catch (error) { await failed(error); }
      }

      drawer.body.replaceChildren(now, targetNode(metric, value) || "", chartHost,
        R.logValues ? h("h3", { class: "ek-sc-section" }, "Log or correct a number") : "", R.logValues ? form : "",
        h("h3", { class: "ek-sc-section" }, "History"), history);
      drawer.setFoot(
        R.archiveMetric ? ui.button("Archive metric", { kind: "quiet", icon: "archive", onClick: () => archive(metric) }) : null,
        R.editMetric ? ui.button("Edit metric", { icon: "note", onClick: () => openEditor(metric) }) : null);
      pick(pickIndex === undefined ? cursor : pickIndex);
      drawer.open();
      if (firstLogged >= 0) plot = Ekaya.chart(chartHost, () => chartOption(metric, start));
    }

    /* One line, one y-axis; the target is a quiet rule labelled in words; the period being shown is the one
       point that is marked and labelled. A period with no number breaks the line. */
    function chartOption(metric, start) {
      const t = Ekaya.theme.token, unit = grain();
      const list = state.periods.slice(start), series = list.map((_, i) => valueAt(metric, start + i));
      const known = series.filter((v) => v !== null);
      const scale = niceScale(metric.target === null ? known : known.concat(metric.target));
      /* The target's label sits at whichever end of the line is further from the target, on the surface color. */
      const labelAtEnd = metric.target !== null && Math.abs(known[0] - metric.target) < Math.abs(known[known.length - 1] - metric.target);
      const mark = (i, color, label) => ({ coord: [i, series[i]], itemStyle: { color, borderColor: t("surface"), borderWidth: 2 },
        label: { show: !!label, formatter: label || "", position: "top", distance: 6, color: t("ink"), fontSize: 12, fontWeight: 600 } });
      const marks = [];
      series.forEach((v, i) => {
        if (v === null) return;
        if (start + i === cursor) marks.push(mark(i, t("accent"), show(metric, v)));
        else if ((i === 0 || series[i - 1] === null) && (i === series.length - 1 || series[i + 1] === null)) marks.push(mark(i, t("series-1")));
      });
      return {
        grid: { left: 4, right: 36, top: 30, bottom: 4, containLabel: true },
        xAxis: { type: "category", boundaryGap: false, data: list.map((p) => periodName(p, unit, "short")) },
        yAxis: { type: "value", min: scale.min, max: scale.max, interval: scale.step, axisLabel: { formatter: (v) => show(metric, v, { short: scale.max >= 10000 }) } },
        tooltip: { trigger: "axis", confine: true, axisPointer: { type: "line" }, formatter: (items) => {
          if (!items.length) return "";
          const index = start + items[0].dataIndex, held = cell(metric, index), was = earlier(metric, index);
          const delta = held && was >= 0 ? change(metric, held.value, valueAt(metric, was)) : null;
          return h("div", null, h("div", { class: "ek-tip-title" }, periodName(state.periods[index], unit)),
            h("div", { class: "ek-tip-row" }, h("b", null, held ? show(metric, held.value) : "Not logged"), delta ? h("span", null, delta.text) : null),
            held && held.note ? h("div", { class: "ek-tip-row ek-sc-tipnote" }, h("span", null, held.note)) : null);
        } },
        series: [{
          type: "line", name: metric.name, data: series, connectNulls: false, showSymbol: false,
          markPoint: { symbol: "circle", symbolSize: 10, silent: true, data: marks },
          markLine: metric.target === null ? undefined : { silent: true, symbol: "none", animation: false,
            lineStyle: { color: t("muted"), width: 1, type: "solid" },
            label: { formatter: targetText(metric), position: labelAtEnd ? "insideEndTop" : "insideStartTop", color: t("muted"), fontSize: 12,
              backgroundColor: t("surface"), padding: [2, 4] },
            data: [{ yAxis: metric.target }] },
        }],
      };
    }

    async function archive(metric) {
      const yes = await ui.confirm({ title: "Archive " + metric.name + "?",
        body: "It leaves the scorecard. Its numbers are kept, and adding a metric with the same name brings them back.", action: "Archive metric", danger: true });
      if (!yes) return;
      try {
        const result = await data.write(R.archiveMetric, { metric_key: metric.metric_key });
        if (!result.rows.length) { await load({ quiet: true }); return; }
        state.metrics = state.metrics.filter((m) => m.metric_key !== metric.metric_key);
        drawer.close(); render();
        ui.toast("Archived " + metric.name);
      } catch (error) {
        if (error.kind === "indeterminate") await unsure(error); else ui.toast(error.message, { tone: "danger" });
      }
    }

    /* ---------- Add and edit a metric ---------- */

    function openEditor(metric, preset) {
      const adding = !metric;
      const fields = [
        { key: "name", label: "Name", required: true, placeholder: "For example, New customers" },
        { key: "unit", label: "What kind of number is it?", type: "select", required: true, options: UNITS },
        { key: "currency", label: "Currency code", placeholder: config.currency },
        { key: "direction", label: "Which way is good?", type: "select", required: true, options: [{ value: "up", label: "Higher is better" }, { value: "down", label: "Lower is better" }] },
        { key: "target", label: "Target", type: "number", hint: "Leave empty for no target. For a percentage, type 90 for 90%." },
      ];
      const values = metric ? { ...metric, currency: metric.currency || config.currency } : { unit: "number", direction: "up", currency: config.currency, ...preset };
      /* A target follows the good direction (at least, or at most) unless the metric was set up otherwise. */
      const own = metric && metric.target_kind && metric.target_kind !== (metric.direction === "down" ? "at_most" : "at_least") ? metric.target_kind : null;
      const box = ui.dialog({ title: adding ? "Add metric" : "Edit " + metric.name, onClose: () => box.destroy() });
      const form = ui.form(fields, {
        values, submit: adding ? "Add metric" : "Save changes", onCancel: () => box.close(),
        onSubmit: async (v) => {
          if (!v.name) throw new Error("Give the metric a name.");
          const currency = v.unit === "currency" ? String(v.currency || config.currency).toUpperCase() : null;
          if (currency && !/^[A-Z]{3}$/.test(currency)) throw new Error("A currency code is three letters, such as USD or EUR.");
          const params = { metric_key: adding ? slug(v.name, state.metrics.map((m) => m.metric_key)) : metric.metric_key, name: v.name, unit: v.unit, currency,
            direction: v.direction, target: v.target, target_kind: v.target !== null && own && v.direction === metric.direction ? own : null };
          let result;
          try { result = await data.write(adding ? R.addMetric : R.editMetric, params); }
          catch (error) {
            if (error.kind === "indeterminate") { box.close(); await unsure(error); return; }
            throw error;
          }
          const stored = result.rows[0];
          box.close();
          if (!stored) { // nothing came back: the scorecard changed elsewhere
            await load({ quiet: true });
            ui.toast(adding ? "A metric with that name was already there. The scorecard has been refreshed." : "That metric was changed elsewhere. The scorecard has been refreshed.");
            return;
          }
          if (adding) state.metrics.push(metricOf(stored)); else Object.assign(metric, metricOf(stored));
          if (stored.restored === true) await load({ quiet: true }); // an archived metric came back: its numbers need reading
          else refresh();
          ui.toast(adding ? (stored.restored === true ? "Brought back " + v.name + " with its numbers" : "Added " + v.name) : "Saved changes");
        },
      });
      const sync = () => {
        form.inputs.currency.closest(".ek-field").hidden = form.inputs.unit.value !== "currency";
        const kind = own && form.inputs.direction.value === metric.direction ? own : form.inputs.direction.value === "down" ? "at_most" : "at_least";
        form.inputs.target.closest(".ek-field").firstChild.textContent = kind === "at_most" ? "Target: at most" : "Target: at least";
      };
      form.inputs.unit.addEventListener("change", sync);
      form.inputs.direction.addEventListener("change", sync);
      sync();
      box.body.append(form.el);
      box.open();
      form.focus();
    }

    load();
    return { reload: load, shell, openMetric };
  }

  Object.assign(scorecard, { model, show, change, standing, targetText, periodName });
  Ekaya.scorecard = scorecard;
})(window);
