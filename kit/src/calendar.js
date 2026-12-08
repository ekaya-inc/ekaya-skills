/* Ekaya Kit: Planning calendar.
   Dated work on a month grid: what is planned, what is done and what is late, by category and status.

   Ekaya.calendar({
     mount, title, subtitle,
     noun: { one: "post", many: "posts" },   // or just "post"
     weekStart: 1,                           // 1 starts the week on Monday (the default), 0 on Sunday
     labels: { title: "Title", category: "Channel", status: "Status", notes: "Notes", url: "Link",
               notStarted: "Still ideas" },  // notStarted names the tile that counts items in the first open status
     view: "month",                          // or "agenda"
     requests: { calendar, addItem, editItem, moveItem, setStatus, archiveItem },
   })

   Only calendar is required. Leave a write Request out and its control does not appear, so the same component
   serves a read-only calendar.

   Rows the read Request returns (the view contract):
     calendar: one row per item, with its category and status joined in: category_key, category_name,
               category_position, status_key, status_name, status_position, status_kind ("open" | "done" | "dropped"),
               then the item: id, title, on_date, notes, url, created_at, updated_at. A category and status pair
               with no item is one row with a null id, so the filters and the add dialog always list them all.
               Parameters: from, to (the days to cover) and today (the viewer's day: open items dated before it
               come back whatever the range, because they are overdue).
   Parameters the write Requests take, and the row each returns so the page never has to re-read:
     addItem      title, on_date, category_key, status_key, notes, url   -> the item's columns
     editItem     item_id, title, on_date, category_key, notes, url      -> the item's columns
     moveItem     item_id, from_date, to_date                            -> the item's columns
                  (changes 0 rows if the item is no longer on from_date)
     setStatus    item_id, status_key                                    -> the item's columns
     archiveItem  item_id                                                -> id
   The item's columns are id, title, on_date, category_key, status_key, notes, url, created_at, updated_at.
*/
(function (global) {
  "use strict";
  const Ekaya = global.Ekaya;
  const { h, svg, icon, fmt, ui, theme, toDate, isoDay: iso, daysBetween } = Ekaya;

  const locale = (typeof navigator !== "undefined" && navigator.language) || "en-US";
  const dateFormat = (options) => new Intl.DateTimeFormat(locale, options);
  const DAY = dateFormat({ weekday: "short", month: "short", day: "numeric" });
  const DAY_LONG = dateFormat({ weekday: "long", month: "long", day: "numeric" });
  const MONTH = dateFormat({ month: "long", year: "numeric" });
  const MONTH_NAME = dateFormat({ month: "long" });
  const WEEKDAY = dateFormat({ weekday: "short" });
  const WEEKDAY_LONG = dateFormat({ weekday: "long" });
  const WEEKDAY_NARROW = dateFormat({ weekday: "narrow" });
  const TIME = dateFormat({ hour: "numeric", minute: "2-digit" });

  /* Pixels: the day-number row, one row of chips and the space under the last one. The grid's CSS reads them. */
  const HEAD = 30, LANE = 24, FOOT = 4;

  const today = () => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), now.getDate()); };
  const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
  const addMonths = (date, n) => new Date(date.getFullYear(), date.getMonth() + n, 1);
  const monthEnd = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const sameMonth = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
  const shift = (day, n) => iso(addDays(toDate(day), n));
  const byPosition = (a, b) => a.position - b.position;

  /* The status marker reads without color: a ring that fills as an item moves through the open statuses,
     a check once it is done, a cross when it was dropped. */
  function mark(kind, progress) {
    const node = svg("svg", { class: "ek-cal-mark", viewBox: "0 0 16 16", "aria-hidden": "true" });
    const stroke = { fill: "none", stroke: "currentColor", "stroke-linecap": "round", "stroke-linejoin": "round" };
    if (kind === "done") node.append(svg("path", { d: "M3 8.5l3.2 3.2L13 4.8", "stroke-width": "2", ...stroke }));
    else if (kind === "dropped") node.append(svg("path", { d: "M4.5 4.5l7 7M11.5 4.5l-7 7", "stroke-width": "1.75", ...stroke }));
    else {
      node.append(svg("circle", { cx: "8", cy: "8", r: "5.5", "stroke-width": "1.5", ...stroke }));
      if (progress >= 1) node.append(svg("circle", { cx: "8", cy: "8", r: "3", fill: "currentColor" }));
      else if (progress > 0) {
        const angle = progress * 2 * Math.PI;
        const x = (8 + 3 * Math.sin(angle)).toFixed(2), y = (8 - 3 * Math.cos(angle)).toFixed(2);
        node.append(svg("path", { d: `M8 8V5A3 3 0 ${angle > Math.PI ? 1 : 0} 1 ${x} ${y}Z`, fill: "currentColor" }));
      }
    }
    return node;
  }

  /* A link is only ever opened when it is plain http or https. */
  function safeUrl(value) {
    try { const url = new URL(String(value)); return url.protocol === "http:" || url.protocol === "https:" ? url : null; } catch { return null; }
  }

  function calendar(options) {
    const config = { weekStart: 1, labels: {}, ...options };
    const noun = typeof config.noun === "string" ? { one: config.noun, many: config.noun + "s" } : { one: "item", many: "items", ...config.noun };
    const L = { title: "Title", category: "Category", status: "Status", notes: "Notes", url: "Link", ...config.labels };
    const R = config.requests || {};
    const weekStart = config.weekStart === 0 ? 0 : 1;
    const data = Ekaya.connect({ projectId: config.projectId, base: config.base });
    const gridStart = (month) => addDays(month, -((month.getDay() - weekStart + 7) % 7));
    const gridEnd = (month) => { const last = monthEnd(month); return addDays(last, (weekStart + 6 - last.getDay() + 7) % 7); };

    let categories = [], statuses = [], palette = [];
    const items = new Map();
    let covered = null, month = addMonths(new Date(), 0), loadedAt = null, reading = 0;
    let hidden = new Set(), statusFilter = "", lateOnly = false;
    let compact = false, lanes = 4, rowHeight = 0, picked = iso(new Date()), focusDay = null, wantFocus = null, dragging = false;

    const addButton = ui.button("Add " + noun.one, { kind: "primary", icon: "plus", onClick: () => openEditor(null) });
    const refreshButton = ui.button("", { icon: "refresh", kind: "quiet", title: "Refresh", onClick: () => load({ reset: true }) });
    const shell = ui.shell({
      mount: config.mount, title: config.title, subtitle: config.subtitle,
      views: [{ id: "month", label: "Month", icon: "calendar" }, { id: "agenda", label: "Agenda", icon: "list" }],
      view: config.view, onView: () => render(), actions: [refreshButton, R.addItem ? addButton : null],
    });
    shell.root.classList.add("ek-cal");
    const notice = h("div");
    const summary = h("div", { class: "ek-cal-summary" });
    const heading = h("h2", { "aria-live": "polite" });
    const todayButton = ui.button("Today", { onClick: () => go(new Date(), true) });
    const nav = h("div", { class: "ek-cal-nav" }, todayButton,
      ui.button("", { icon: "left", kind: "quiet", title: "Previous month", onClick: () => go(addMonths(month, -1)) }),
      ui.button("", { icon: "right", kind: "quiet", title: "Next month", onClick: () => go(addMonths(month, 1)) }), heading);
    const filters = h("div", { class: "ek-cal-filters", role: "group", "aria-label": "Show" });
    const bar = h("div", { class: "ek-toolbar ek-cal-bar", hidden: true }, nav, filters);
    const stage = h("div");
    const live = h("div", { class: "ek-sr", "aria-live": "polite" });
    shell.main.append(notice, summary, bar, stage, live);

    /* ---------- Loading ---------- */

    function normalise(row) {
      return { id: String(row.id), title: row.title || "", day: iso(row.on_date), category_key: row.category_key, status_key: row.status_key,
        notes: row.notes || "", url: row.url || "", created_at: row.created_at, updated_at: row.updated_at };
    }
    const covers = (target) => !!covered && iso(gridStart(target)) >= covered.from && iso(gridEnd(target)) <= covered.to;
    /* What to read for a month: that month and one either side, and one more in the direction of travel, so the
       next step or two cost nothing. */
    function windowFor(target) {
      let back = 1, ahead = 1;
      if (covered && iso(gridEnd(target)) > covered.to) ahead = 2;
      else if (covered && iso(gridStart(target)) < covered.from) back = 2;
      return { from: iso(gridStart(addMonths(target, -back))), to: iso(gridEnd(addMonths(target, ahead))) };
    }

    /* The answer is the truth for its range and for everything overdue; what is already held for other months stays. */
    function ingest(rows, range, reset) {
      const seenCategories = new Map(), seenStatuses = new Map(), fresh = [];
      for (const row of rows) {
        if (row.category_key != null && !seenCategories.has(row.category_key)) {
          seenCategories.set(row.category_key, { category_key: row.category_key, name: row.category_name || row.category_key, position: Number(row.category_position) || 0 });
        }
        if (row.status_key != null && !seenStatuses.has(row.status_key)) {
          seenStatuses.set(row.status_key, { status_key: row.status_key, name: row.status_name || row.status_key, position: Number(row.status_position) || 0, kind: row.status_kind || "open" });
        }
        if (row.id !== null && row.id !== undefined) fresh.push(normalise(row));
      }
      categories = [...seenCategories.values()].sort(byPosition);
      statuses = [...seenStatuses.values()].sort(byPosition);
      const joins = !reset && covered && range.from <= shift(covered.to, 1) && range.to >= shift(covered.from, -1);
      if (!joins) items.clear();
      else {
        const t = iso(today());
        for (const [id, item] of items) if ((item.day >= range.from && item.day <= range.to) || isLate(item, t)) items.delete(id);
      }
      for (const item of fresh) items.set(item.id, item);
      covered = joins ? { from: range.from < covered.from ? range.from : covered.from, to: range.to > covered.to ? range.to : covered.to } : range;
    }

    /* The whole page is one read: a few months of items with every category and status. After that the page
       changes its own copy as you work and steps between the months it holds. It reads again only for a month
       it does not hold, when you press Refresh, or when a change could not be confirmed, because every read and
       every change counts against the Project's daily Requests. */
    async function load({ quiet = false, reset = false } = {}) {
      const range = reset || !covered ? { from: iso(gridStart(addMonths(month, -1))), to: iso(gridEnd(addMonths(month, 1))) } : windowFor(month);
      reading += 1;
      if (!quiet) shell.busy(true);
      let result = null, failure = null;
      try { result = await data.read(R.calendar, { from: range.from, to: range.to, today: iso(today()) }); }
      catch (error) { failure = error; }
      reading -= 1;
      if (!reading) shell.busy(false);
      if (failure) {
        notice.replaceChildren(ui.failed(failure, () => load({ reset })));
        if (!loadedAt) bar.hidden = true;
        if (!covers(month)) { summary.replaceChildren(); stage.replaceChildren(); }
        return;
      }
      notice.replaceChildren(result.mocked ? ui.banner("Showing sample data. Real data appears once the Requests behind this app run.", { tone: "warn" }) : "");
      ingest(result.rows, range, reset);
      loadedAt = new Date();
      shell.setSync("Updated " + TIME.format(loadedAt));
      bar.hidden = false;
      render();
      if (drawer.el.open && openId) openItem(openId);
      if (!covers(month) && !reading) load();
    }

    function go(date, pick) {
      month = addMonths(date, 0);
      if (pick) { picked = iso(date); focusDay = iso(date); }
      render();
      if (!covers(month) && !reading) load();
    }

    /* ---------- Derived ---------- */

    const categoryOf = (key) => categories.find((c) => c.category_key === key);
    const statusOf = (key) => statuses.find((s) => s.status_key === key);
    const kindOf = (item) => (statusOf(item.status_key) || {}).kind || "open";
    const isLate = (item, t) => kindOf(item) === "open" && item.day < t;
    /* Color follows the category's place in the full list, never its place among the ones showing. Past eight, grey. */
    function colorOf(key) {
      const index = categories.findIndex((c) => c.category_key === key);
      return index >= 0 && index < palette.length ? palette[index] : theme.token("neutral");
    }
    function progressOf(status) {
      const open = statuses.filter((s) => s.kind === "open"), index = open.indexOf(status);
      return open.length > 1 && index > 0 ? index / (open.length - 1) : 0;
    }
    const shown = (item, t) => !hidden.has(item.category_key) && (!statusFilter || item.status_key === statusFilter) && (!lateOnly || isLate(item, t));
    const placeOf = (item) => { const c = categoryOf(item.category_key); return c ? c.position : 1e9; };
    const order = (a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : placeOf(a) - placeOf(b) || String(a.created_at).localeCompare(String(b.created_at)) || a.id.localeCompare(b.id));
    const inRange = (from, to) => [...items.values()].filter((item) => item.day >= from && item.day <= to).sort(order);
    const lateText = (item, t) => { const days = daysBetween(toDate(item.day), toDate(t)); return days === 1 ? "1 day overdue" : days + " days overdue"; };
    const count = (n) => fmt.int(n) + " " + (n === 1 ? noun.one : noun.many);

    /* ---------- Rendering ---------- */

    function render() {
      if (!loadedAt) return;
      const active = document.activeElement;
      const remembered = wantFocus || (active && shell.main.contains(active) && active.getAttribute("data-focus")) || null;
      wantFocus = null;
      palette = theme.series();
      compact = shell.main.clientWidth < 640;
      shell.root.classList.toggle("ek-cal--compact", compact);
      const t = today();
      if (!sameMonth(toDate(picked), month)) picked = iso(sameMonth(t, month) ? t : month);
      heading.textContent = MONTH.format(month);
      todayButton.disabled = sameMonth(t, month) && (!compact || picked === iso(t));
      if (drawer.el.open && openId && !items.has(openId)) drawer.close();
      renderSummary();
      renderFilters();
      if (shell.view() === "agenda") stage.replaceChildren(renderAgenda());
      else {
        stage.replaceChildren(renderMonth());
        if (!compact && fit()) stage.replaceChildren(renderMonth());
      }
      if (remembered) {
        const node = shell.main.querySelector('[data-focus="' + CSS.escape(remembered) + '"]');
        if (node) node.focus({ preventScroll: true });
      }
    }

    /* As many rows of chips as the window has room for, the same in every week, and weeks just tall enough that
       the month ends where the window does. */
    function fit() {
      const weeks = stage.querySelector(".ek-cal-weeks");
      if (!weeks) return false;
      const below = parseFloat(getComputedStyle(shell.main).paddingBottom) + 3;
      const room = (global.innerHeight - (weeks.getBoundingClientRect().top + global.scrollY) - below) / weeks.children.length - 1;
      const want = Math.max(3, Math.min(6, Math.floor((room - HEAD - FOOT) / LANE)));
      const tall = Math.max(0, Math.min(Math.floor(room), HEAD + (want + 1) * LANE + FOOT));
      if (want === lanes && tall === rowHeight) return false;
      lanes = want; rowHeight = tall;
      return true;
    }

    function renderSummary() {
      const t = iso(today()), name = MONTH_NAME.format(month);
      const inMonth = inRange(iso(month), iso(monthEnd(month)));
      const planned = inMonth.filter((item) => kindOf(item) !== "dropped");
      const done = inMonth.filter((item) => kindOf(item) === "done");
      const doneStatus = statuses.find((s) => s.kind === "done"), open = statuses.filter((s) => s.kind === "open");
      const waiting = open[0] ? inMonth.filter((item) => item.status_key === open[0].status_key) : [];
      const late = [...items.values()].filter((item) => isLate(item, t)).sort(order);
      const thisWeek = sameMonth(today(), month) ? planned.filter((item) => { const d = daysBetween(gridStart(today()), toDate(item.day)); return d >= 0 && d < 7; }).length : null;
      const tiles = [
        { label: compact ? "Planned" : "Planned in " + name, value: fmt.int(planned.length), note: thisWeek === null ? noun.many : fmt.int(thisWeek) + " this week" },
        { label: (doneStatus ? doneStatus.name : "Done") + (compact ? "" : " in " + name), value: fmt.int(done.length), note: "of " + fmt.int(planned.length) + " planned" },
        open[0] ? { label: compact ? open[0].name : L.notStarted || "Still " + open[0].name.toLowerCase(), value: fmt.int(waiting.length),
          note: open[1] ? "not " + open[1].name.toLowerCase() + " yet" : "in " + name } : null,
        { label: "Overdue", value: fmt.int(late.length), alert: late.length > 0 && !compact,
          note: lateOnly ? "Showing only these" : late.length ? "Show only these" : "Nothing is late",
          onClick: late.length || lateOnly ? () => { lateOnly = !lateOnly; render(); } : null, pressed: lateOnly },
      ].filter(Boolean);
      if (compact) tiles.forEach((tile) => { tile.note = null; });
      summary.replaceChildren(ui.stats(tiles));
    }

    /* The category chips are the legend and the filter at once. */
    function renderFilters() {
      const chips = categories.map((c) => h("button", { type: "button", class: "ek-cal-filter", "data-focus": "filter:" + c.category_key,
        "aria-pressed": String(!hidden.has(c.category_key)),
        onClick: () => { if (hidden.has(c.category_key)) hidden.delete(c.category_key); else hidden.add(c.category_key); render(); } },
        h("i", { class: "ek-swatch", style: { "--ek-swatch": colorOf(c.category_key) } }), c.name));
      const select = h("select", { class: "ek-select ek-cal-status", "aria-label": L.status, "data-focus": "status",
        onChange: (event) => { statusFilter = event.target.value; render(); } },
        h("option", { value: "" }, "All statuses"),
        statuses.map((s) => h("option", { value: s.status_key, selected: s.status_key === statusFilter || null }, s.name)));
      filters.replaceChildren(...chips, select);
    }

    function state(item, t) {
      const status = statusOf(item.status_key) || { name: item.status_key, kind: "open" };
      const late = isLate(item, t);
      return h("span", { class: "ek-cal-state" + (late ? " ek-cal-state--late" : "") },
        late ? icon("alert") : mark(status.kind, progressOf(status)), late ? lateText(item, t) + ", still " + status.name.toLowerCase() : status.name);
    }
    function categoryLabel(item) {
      const category = categoryOf(item.category_key) || { name: item.category_key };
      return h("span", { class: "ek-cal-category" }, h("i", { class: "ek-swatch", style: { "--ek-swatch": colorOf(item.category_key) } }), category.name);
    }

    function chip(item, t) {
      const status = statusOf(item.status_key) || { name: item.status_key, kind: "open" };
      const category = categoryOf(item.category_key) || { name: item.category_key };
      const late = isLate(item, t);
      const words = [category.name, late ? "overdue" : null, status.name].filter(Boolean).join(", ");
      const node = h("button", { type: "button", class: "ek-cal-item ek-cal-item--" + status.kind + (late ? " ek-cal-item--late" : ""),
        "data-id": item.id, "data-focus": "item:" + item.id, title: (item.title || "Untitled") + " (" + words + ")",
        "aria-label": (item.title || "Untitled") + ", " + words, style: { "--ek-cal-color": colorOf(item.category_key) } },
        late ? icon("alert") : mark(status.kind, progressOf(status)), h("span", { class: "ek-cal-title" }, item.title || "Untitled"));
      node.addEventListener("click", (event) => { event.stopPropagation(); if (!dragging) openItem(item.id); });
      if (R.moveItem) node.addEventListener("pointerdown", (event) => armDrag(event, node, item));
      return node;
    }

    /* A fuller row, for a day's list: on a phone under the grid, and behind "+3 more". */
    function row(item, t, before) {
      return h("button", { type: "button", class: "ek-cal-row", "data-focus": "row:" + item.id, style: { "--ek-cal-color": colorOf(item.category_key) },
        onClick: () => { if (before) before(); openItem(item.id); } },
        h("strong", null, item.title || "Untitled"), h("span", null, categoryLabel(item), state(item, t)));
    }

    function dots(mine, t) {
      const live = mine.filter((item) => kindOf(item) !== "dropped");
      const head = live.length > 4 ? live.slice(0, 3) : live;
      return [
        h("span", { class: "ek-cal-dots", "aria-hidden": "true" },
          head.map((item) => h("i", { class: "ek-cal-dot" + (kindOf(item) === "done" ? " ek-cal-dot--done" : ""), style: { "--ek-cal-color": colorOf(item.category_key) } })),
          live.length > head.length ? h("small", null, "+" + (live.length - head.length)) : null),
        live.some((item) => isLate(item, t)) ? h("span", { class: "ek-cal-late", "aria-hidden": "true" }, icon("alert")) : null,
      ];
    }

    function dayCell(date, byDay, t) {
      const key = iso(date), mine = byDay.get(key) || [];
      const classes = ["ek-cal-day"];
      if (!sameMonth(date, month)) classes.push("ek-cal-day--out");
      if (date.getDay() === 0 || date.getDay() === 6) classes.push("ek-cal-day--weekend");
      if (key === t) classes.push("ek-cal-day--today");
      const cell = h("div", { class: classes.join(" "), role: "gridcell", tabindex: key === focusDay ? "0" : "-1", "data-date": key, "data-focus": "day:" + key,
        "aria-label": DAY_LONG.format(date) + (key === t ? ", today" : "") + ", " + (mine.length ? count(mine.length) : "nothing planned"),
        "aria-current": key === t ? "date" : null, "aria-selected": compact ? String(key === picked) : null },
        h("span", { class: "ek-cal-daynum" }, date.getDate() === 1 && !compact ? fmt.date(date, "short") : String(date.getDate())));
      if (compact) cell.append(...dots(mine, t).filter(Boolean));
      else {
        const fits = mine.length > lanes ? lanes - 1 : mine.length;
        for (const item of mine.slice(0, fits)) cell.append(chip(item, t));
        if (mine.length > fits) {
          cell.append(h("button", { type: "button", class: "ek-cal-more", "data-focus": "more:" + key,
            onClick: (event) => { event.stopPropagation(); openDay(key); } }, "+" + (mine.length - fits) + " more"));
        }
      }
      cell.addEventListener("click", () => {
        if (dragging) return;
        focusDay = key;
        if (compact) { picked = key; wantFocus = "day:" + key; render(); } else if (R.addItem) openEditor(null, key);
      });
      cell.addEventListener("keydown", (event) => onDayKey(event, date));
      return cell;
    }

    function renderMonth() {
      const t = iso(today()), first = gridStart(month), from = iso(first), to = iso(gridEnd(month));
      const byDay = new Map();
      let inMonth = 0;
      for (const item of inRange(from, to)) {
        if (!shown(item, t)) continue;
        if (!byDay.has(item.day)) byDay.set(item.day, []);
        byDay.get(item.day).push(item);
        if (sameMonth(toDate(item.day), month)) inMonth += 1;
      }
      if (!focusDay || focusDay < from || focusDay > to) focusDay = sameMonth(today(), month) ? t : iso(month);
      const week = [0, 1, 2, 3, 4, 5, 6];
      const weeks = [];
      for (let start = first; iso(start) <= to; start = addDays(start, 7)) {
        weeks.push(h("div", { class: "ek-cal-week", role: "row" }, week.map((i) => dayCell(addDays(start, i), byDay, t))));
      }
      const grid = h("div", { class: "ek-panel ek-cal-month", role: "grid", "aria-label": MONTH.format(month),
        style: { "--ek-cal-head": HEAD + "px", "--ek-cal-lane": LANE + "px", "--ek-cal-foot": FOOT + "px", "--ek-cal-lanes": String(lanes), "--ek-cal-row": rowHeight + "px" } },
        h("div", { class: "ek-cal-weekdays", role: "row" }, week.map((i) => {
          const date = addDays(first, i);
          return h("span", { role: "columnheader", "aria-label": WEEKDAY_LONG.format(date) }, (compact ? WEEKDAY_NARROW : WEEKDAY).format(date));
        })),
        h("div", { class: "ek-cal-weeks", role: "rowgroup" }, weeks));
      const filtered = hidden.size || statusFilter || lateOnly;
      const quiet = inMonth ? null : h("p", { class: "ek-cal-quiet" },
        filtered ? "No " + noun.many + " match what is showing for " + MONTH.format(month) + "." : "Nothing is planned for " + MONTH.format(month) + " yet.",
        filtered ? ui.button("Show everything", { small: true, onClick: () => { hidden = new Set(); statusFilter = ""; lateOnly = false; render(); } })
          : R.addItem ? ui.button("Add " + noun.one, { small: true, icon: "plus", onClick: () => openEditor(null) }) : null);
      return h("div", null, quiet, grid, compact ? dayList(picked, byDay.get(picked) || [], t) : null);
    }

    function dayList(key, mine, t) {
      return h("section", { class: "ek-cal-daylist", "aria-label": DAY_LONG.format(toDate(key)) },
        h("div", { class: "ek-cal-daylist-head" }, h("h3", null, DAY_LONG.format(toDate(key))),
          R.addItem ? ui.button("Add " + noun.one, { small: true, icon: "plus", onClick: () => openEditor(null, key) }) : null),
        mine.length ? h("div", { class: "ek-panel ek-cal-rows" }, mine.map((item) => row(item, t)))
          : h("p", { class: "ek-muted" }, key === t ? "Nothing is planned for today." : "Nothing is planned for this day."));
    }

    /* Behind "+3 more": everything on that day. */
    function openDay(key) {
      const t = iso(today());
      const mine = inRange(key, key).filter((item) => shown(item, t));
      const box = ui.dialog({ title: DAY_LONG.format(toDate(key)), subtitle: count(mine.length), onClose: () => box.destroy() });
      box.body.append(h("div", { class: "ek-panel ek-cal-rows" }, mine.map((item) => row(item, t, () => box.close()))));
      if (R.addItem) box.setFoot(ui.button("Add " + noun.one, { icon: "plus", onClick: () => { box.close(); openEditor(null, key); } }));
      box.open();
    }

    function onDayKey(event, date) {
      if (event.target !== event.currentTarget) return;
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.currentTarget.click(); return; }
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
      const page = event.key === "PageUp" ? -1 : event.key === "PageDown" ? 1 : 0;
      if (!step && !page) return;
      event.preventDefault();
      const target = step ? addDays(date, step) : new Date(date.getFullYear(), date.getMonth() + page, Math.min(date.getDate(), monthEnd(addMonths(date, page)).getDate()));
      focusDay = iso(target);
      wantFocus = "day:" + focusDay;
      if (!page && focusDay >= iso(gridStart(month)) && focusDay <= iso(gridEnd(month))) render(); else go(target);
    }

    /* The plain-data twin: what is late first, then every week from the month on screen to the end of what is held. */
    function renderAgenda() {
      const t = iso(today()), to = covered.to;
      const late = [...items.values()].filter((item) => isLate(item, t) && shown(item, t)).sort(order);
      const groups = late.length ? [{ title: "Overdue", late: true, rows: late }] : [];
      const thisWeek = gridStart(today());
      for (const item of inRange(iso(month), to)) {
        if (!shown(item, t) || isLate(item, t)) continue;
        const date = toDate(item.day), start = addDays(date, -((date.getDay() - weekStart + 7) % 7));
        const away = Math.round(daysBetween(thisWeek, start) / 7);
        const title = away === 0 ? "This week" : away === 1 ? "Next week" : away === -1 ? "Last week" : "Week of " + fmt.date(start);
        const last = groups[groups.length - 1];
        if (last && last.title === title && !last.late) last.rows.push(item); else groups.push({ title, rows: [item] });
      }
      if (!groups.length) {
        return ui.empty({ title: "Nothing planned from " + MONTH.format(month), body: "What you add shows up here, week by week.",
          action: R.addItem ? { label: "Add " + noun.one, icon: "plus", run: () => openEditor(null) } : null });
      }
      const table = (group) => {
        const firsts = new Set();
        group.rows.forEach((item, i) => { if (i === 0 || group.rows[i - 1].day !== item.day) firsts.add(item.id); });
        const day = { key: "day", label: "Day", render: (item) => h("span", { class: firsts.has(item.id) ? "ek-cal-when" : "ek-sr" },
          DAY.format(toDate(item.day)), item.day === t && firsts.has(item.id) ? h("span", { class: "ek-chip ek-chip--good" }, "Today") : null) };
        const columns = compact
          ? [day, { key: "title", label: L.title, render: (item) => h("div", { class: "ek-cal-cell" }, h("strong", null, item.title || "Untitled"), h("span", null, categoryLabel(item), state(item, t))) }]
          : [day, { key: "title", label: L.title, render: (item) => h("strong", null, item.title || "Untitled") },
            { key: "category", label: L.category, render: categoryLabel }, { key: "status", label: L.status, render: (item) => state(item, t) }];
        return ui.table(columns, group.rows, { onRow: (item) => openItem(item.id), label: group.title });
      };
      return h("div", { class: "ek-cal-agenda" },
        groups.map((group) => h("section", { class: group.late ? "ek-cal-overdue" : null },
          h("h2", null, group.late ? icon("alert") : null, group.title, h("span", { class: "ek-count" }, group.rows.length)), table(group))),
        h("p", { class: "ek-cal-quiet" }, "Showing everything through " + fmt.date(to) + ". Go to a later month to see further ahead."));
    }

    /* ---------- Changing items ---------- */

    const flash = (id) => { const node = stage.querySelector('.ek-cal-item[data-id="' + CSS.escape(id) + '"]'); if (node) node.classList.add("ek-cal-landed"); };
    async function changedElsewhere() {
      ui.toast("That " + noun.one + " was changed elsewhere. The calendar has been refreshed.");
      await load({ quiet: true });
    }
    /* What a write could not confirm, or what it refused: say so, and put the page back in step. */
    async function recover(error, undo) {
      ui.toast(error.message, { tone: "danger" });
      if (error.kind === "indeterminate") await load({ quiet: true });
      else { undo(); render(); if (drawer.el.open && openId) openItem(openId); }
    }

    async function move(item, to) {
      const from = item.day;
      if (!to || to === from) return;
      items.set(item.id, { ...item, day: to });
      render(); flash(item.id);
      try {
        const result = await data.write(R.moveItem, { item_id: item.id, from_date: from, to_date: to });
        if (result.rowsAffected === 0) { await changedElsewhere(); return; }
        if (result.rows[0]) items.set(item.id, normalise(result.rows[0]));
        live.textContent = (item.title || "Untitled") + " moved to " + DAY_LONG.format(toDate(to));
        ui.toast("Moved to " + DAY.format(toDate(to)), { action: { label: "Undo", run: () => { const now = items.get(item.id); if (now) move(now, from); } } });
      } catch (error) { await recover(error, () => items.set(item.id, item)); }
    }

    async function setStatus(item, key) {
      if (key === item.status_key) return;
      items.set(item.id, { ...item, status_key: key });
      render();
      try {
        const result = await data.write(R.setStatus, { item_id: item.id, status_key: key });
        if (result.rowsAffected === 0) { await changedElsewhere(); return; }
        if (result.rows[0]) items.set(item.id, normalise(result.rows[0]));
        ui.toast("Marked as " + ((statusOf(key) || {}).name || key).toLowerCase());
        if (drawer.el.open && openId === item.id) openItem(item.id, "status");
      } catch (error) { await recover(error, () => items.set(item.id, item)); }
    }

    async function archive(item) {
      const yes = await ui.confirm({ title: "Archive " + (item.title || "this " + noun.one) + "?",
        body: "It leaves the calendar. Nothing is deleted.", action: "Archive", danger: true });
      if (!yes) return;
      try {
        const result = await data.write(R.archiveItem, { item_id: item.id });
        drawer.close();
        if (result.rowsAffected === 0) { await changedElsewhere(); return; }
        items.delete(item.id);
        ui.toast("Archived");
        render();
      } catch (error) { await recover(error, () => {}); }
    }

    /* Pointer drag. A mouse drags after a few pixels; a finger drags after a short hold, so scrolling still works. */
    function armDrag(event, node, item) {
      if (event.button !== undefined && event.button !== 0) return;
      const touch = event.pointerType === "touch";
      const startX = event.clientX, startY = event.clientY;
      let started = false, timer = null, ghost = null, offsetX = 0, offsetY = 0, scrollTimer = null, lastX = startX, lastY = startY, target = null;

      const stopTouchScroll = (e) => { if (started) e.preventDefault(); };
      const clearOver = () => stage.querySelectorAll(".ek-cal-day--over").forEach((cell) => cell.classList.remove("ek-cal-day--over"));
      const begin = () => {
        started = true; dragging = true;
        const rect = node.getBoundingClientRect();
        offsetX = startX - rect.left; offsetY = startY - rect.top;
        ghost = node.cloneNode(true);
        ghost.classList.add("ek-cal-ghost");
        ghost.removeAttribute("data-focus");
        ghost.style.width = rect.width + "px"; ghost.style.left = rect.left + "px"; ghost.style.top = rect.top + "px";
        node.classList.add("ek-cal-item--lifted");
        document.body.append(ghost);
        document.documentElement.classList.add("ek-cal-dragging");
        scrollTimer = setInterval(autoScroll, 16);
      };
      const place = (x, y) => {
        ghost.style.left = x - offsetX + "px"; ghost.style.top = y - offsetY + "px";
        const under = document.elementFromPoint(x, y);
        const cell = under && under.closest(".ek-cal-day");
        clearOver();
        target = cell ? cell.getAttribute("data-date") : null;
        if (cell && target !== item.day) cell.classList.add("ek-cal-day--over");
      };
      const autoScroll = () => {
        if (!started) return;
        const edge = 56;
        if (lastY > global.innerHeight - edge) global.scrollBy(0, 12); else if (lastY < edge + 60) global.scrollBy(0, -12); else return;
        place(lastX, lastY);
      };
      const onMove = (e) => {
        lastX = e.clientX; lastY = e.clientY;
        if (!started) {
          const far = Math.hypot(e.clientX - startX, e.clientY - startY) > 6;
          if (touch) { if (far) cleanup(); return; }
          if (!far) return;
          begin();
        }
        e.preventDefault();
        place(e.clientX, e.clientY);
      };
      const cleanup = () => {
        clearTimeout(timer); clearInterval(scrollTimer);
        document.removeEventListener("pointermove", onMove); document.removeEventListener("pointerup", onUp); document.removeEventListener("pointercancel", onCancel);
        node.removeEventListener("touchmove", stopTouchScroll);
        document.documentElement.classList.remove("ek-cal-dragging");
        node.classList.remove("ek-cal-item--lifted");
        clearOver();
        if (ghost) ghost.remove();
      };
      const onUp = () => {
        const wasStarted = started, to = target;
        cleanup();
        if (!wasStarted) return;
        setTimeout(() => { dragging = false; }, 0);
        if (to && to !== item.day) { wantFocus = "item:" + item.id; move(item, to); }
      };
      const onCancel = () => { const wasStarted = started; cleanup(); if (wasStarted) dragging = false; };

      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      document.addEventListener("pointercancel", onCancel);
      if (touch) {
        node.addEventListener("touchmove", stopTouchScroll, { passive: false });
        timer = setTimeout(() => { begin(); place(lastX, lastY); if (navigator.vibrate) navigator.vibrate(8); }, 220);
      }
    }

    /* ---------- Item drawer ---------- */

    const drawer = ui.drawer({ title: "", onClose: () => { openId = null; } });
    let openId = null;
    const fact = (label, value) => [h("dt", null, label), h("dd", null, value)];

    function openItem(id, focusField) {
      const item = items.get(String(id));
      if (!item) return;
      openId = item.id;
      const t = iso(today()), late = isLate(item, t), link = safeUrl(item.url);
      drawer.setTitle(item.title || "Untitled", (categoryOf(item.category_key) || {}).name || "");
      /* The date field is the keyboard's way to reschedule: it does what a drag does. */
      const date = R.moveItem ? h("input", { class: "ek-input", type: "date", value: item.day, "aria-label": "Date", "data-field": "date",
        onChange: (event) => { const to = event.target.value; if (to >= "1900-01-01") move(item, to).then(() => { if (drawer.el.open && openId === item.id) openItem(item.id, "date"); }); } })
        : DAY.format(toDate(item.day));
      const status = R.setStatus ? h("select", { class: "ek-select", "aria-label": L.status, "data-field": "status", onChange: (event) => setStatus(item, event.target.value) },
        statuses.map((s) => h("option", { value: s.status_key, selected: s.status_key === item.status_key || null }, s.name)))
        : (statusOf(item.status_key) || {}).name || item.status_key;
      drawer.body.replaceChildren(
        late ? h("p", { class: "ek-chip ek-chip--danger ek-cal-flag" }, icon("alert"), lateText(item, t) + ": it was planned for " + DAY.format(toDate(item.day))) : "",
        h("dl", { class: "ek-cal-facts" }, fact("Date", date), fact(L.status, status), fact(L.category, categoryLabel(item)),
          item.url ? fact(L.url, link ? h("a", { href: link.href, target: "_blank", rel: "noopener noreferrer" }, link.host.replace(/^www\./, "") + (link.pathname === "/" ? "" : link.pathname)) : item.url) : null),
        h("h3", { class: "ek-cal-section" }, L.notes),
        item.notes ? h("p", { class: "ek-cal-notes" }, item.notes) : h("p", { class: "ek-muted" }, "No notes yet."),
        h("p", { class: "ek-cal-meta" }, "Added " + fmt.date(item.created_at) + (item.updated_at && item.updated_at !== item.created_at ? ", last changed " + fmt.ago(item.updated_at) : "")));
      drawer.setFoot(
        R.archiveItem ? ui.button("Archive", { kind: "quiet", icon: "archive", onClick: () => archive(item) }) : null,
        R.editItem ? ui.button("Edit", { icon: "note", onClick: () => openEditor(item) }) : null);
      if (!drawer.el.open) drawer.open();
      const field = focusField && drawer.body.querySelector('[data-field="' + focusField + '"]');
      if (field) field.focus();
    }

    /* ---------- Add and edit ---------- */

    function cleanUrl(value) {
      if (!value) return null;
      if (/^https?:\/\//i.test(value)) return value;
      if (/^[a-z][a-z0-9+.-]*:/i.test(value)) throw new Error("A link starts with http:// or https://.");
      return "https://" + value;
    }

    function openEditor(item, day) {
      const adding = !item;
      const firstOpen = statuses.find((s) => s.kind === "open") || statuses[0];
      const firstShown = categories.find((c) => !hidden.has(c.category_key)) || categories[0];
      const fields = [
        { key: "title", label: L.title, required: true },
        { key: "on_date", label: "Date", type: "date", required: true },
        { key: "category_key", label: L.category, type: "select", required: true, options: categories.map((c) => ({ value: c.category_key, label: c.name })) },
        adding ? { key: "status_key", label: L.status, type: "select", required: true, options: statuses.map((s) => ({ value: s.status_key, label: s.name })) } : null,
        { key: "url", label: L.url, placeholder: "https://" },
        { key: "notes", label: L.notes, type: "textarea" },
      ].filter(Boolean);
      const values = item ? { title: item.title, on_date: item.day, category_key: item.category_key, url: item.url, notes: item.notes }
        : { on_date: day || (compact ? picked : sameMonth(today(), month) ? iso(today()) : iso(month)),
          category_key: firstShown && firstShown.category_key, status_key: firstOpen && firstOpen.status_key };
      const box = ui.dialog({ title: adding ? "Add " + noun.one : "Edit " + (item.title || noun.one), onClose: () => box.destroy() });
      const form = ui.form(fields, {
        values, submit: adding ? "Add " + noun.one : "Save changes", onCancel: () => box.close(),
        onSubmit: async (v) => {
          if (!v.title) throw new Error(L.title + " is required.");
          if (!v.on_date) throw new Error("Pick a date.");
          const params = { title: v.title, on_date: v.on_date, category_key: v.category_key, notes: v.notes, url: cleanUrl(v.url) };
          let result;
          try {
            result = adding ? await data.write(R.addItem, { ...params, status_key: v.status_key }) : await data.write(R.editItem, { ...params, item_id: item.id });
          } catch (error) {
            if (error.kind === "indeterminate") { box.close(); ui.toast(error.message, { tone: "danger" }); await load({ quiet: true }); return; }
            throw error;
          }
          box.close();
          if (!adding && result.rowsAffected === 0) { await changedElsewhere(); return; }
          if (!result.rows[0]) { await load({ quiet: true }); return; }
          const stored = normalise(result.rows[0]);
          items.set(stored.id, stored);
          /* Something just added must be on screen: lift any filter that would hide it. */
          if (adding) { hidden.delete(stored.category_key); lateOnly = false; if (statusFilter && statusFilter !== stored.status_key) statusFilter = ""; }
          if (adding && compact && sameMonth(toDate(stored.day), month)) picked = stored.day;
          render();
          if (adding) flash(stored.id);
          const away = !(stored.day >= iso(gridStart(month)) && stored.day <= iso(gridEnd(month)));
          ui.toast(adding ? "Added " + stored.title + (away ? " on " + DAY.format(toDate(stored.day)) : "") : "Saved",
            adding && away ? { action: { label: "Show", run: () => go(toDate(stored.day), true) } } : {});
          if (!adding && drawer.el.open) openItem(stored.id);
        },
      });
      box.body.append(form.el);
      box.open();
      form.focus();
    }

    /* ---------- Staying in step with the window ---------- */

    let frame = 0;
    global.addEventListener("resize", () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!loadedAt) return;
        const narrow = shell.main.clientWidth < 640;
        if (narrow !== compact || (!narrow && shell.view() === "month" && fit())) render();
      });
    });
    theme.onChange(() => render());

    load().then(() => { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (shell.view() === "month" && !compact && fit()) render(); }); });
    return { reload: () => load({ reset: true }), shell, openItem, show: (date) => go(toDate(date), true) };
  }

  Ekaya.calendar = calendar;
})(window);
