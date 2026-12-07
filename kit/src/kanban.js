/* Ekaya Kit: Kanban board.
   A pipeline of cards moving through stages, with a next step and a history on every card.

   Ekaya.kanban({
     mount, projectId, title, subtitle,
     noun: { one: "investor", many: "investors" },
     labels: { title: "Name", subtitle: "Firm", amount: "Check size", owner: "Owner" },
     currency: "USD",                 // omit to hide amounts
     staleAfterDays: 14,              // a card that has not moved for this long is marked
     details: [{ key: "email", label: "Email", type: "email" }],   // extra fields kept in the card's details
     requests: { board, activity, addCard, editCard, moveCard, archiveCard, addActivity, completeActivity },
   })

   Only board is required. Leave a write Request out and its control does not appear, so the same component
   serves a read-only board.

   Rows the read Requests return (the view contract):
     board:    one row per stage and card: stage_key, stage_name, stage_position, stage_kind ("open" | "won" | "lost"),
               wip_limit, then the card: id, position, title, subtitle, amount, owner, labels, details,
               stage_entered_at, next_activity_id, next_kind, next_body, next_due_on. A stage with no cards is one
               row with a null id.
     activity: id, kind ("note" | "call" | "email" | "meeting" | "task" | "stage"), body, due_on, done_at, created_at,
               from_stage_key, to_stage_key
   Parameters the write Requests take, and the row each returns so the page never has to re-read:
     addCard          title, subtitle, amount, owner, labels, details, stage_key, position  -> the card's columns
     editCard         card_id, title, subtitle, amount, owner, labels, details              -> the card's columns
     moveCard         card_id, from_stage_key, to_stage_key, position                       -> id, stage_entered_at
                      (changes 0 rows if the card is no longer in from_stage_key)
     archiveCard      card_id                                                               -> id
     addActivity      card_id, kind, body, due_on, done  (done: true logs it as already happened) -> the activity row
     completeActivity activity_id                                                           -> id, done_at
*/
(function (global) {
  "use strict";
  const Ekaya = global.Ekaya;
  const { h, icon, fmt, ui, toDate, daysBetween } = Ekaya;

  const KINDS = {
    note: { label: "Note", icon: "note" },
    call: { label: "Call", icon: "phone" },
    email: { label: "Email", icon: "mail" },
    meeting: { label: "Meeting", icon: "people" },
    task: { label: "Task", icon: "check" },
    stage: { label: "Moved", icon: "move" },
  };
  const PLANNABLE = ["call", "email", "meeting", "task"];
  const GAP = 1024;

  function parseJson(value, fallback) {
    if (value && typeof value === "object") return value;
    if (typeof value === "string" && value) { try { return JSON.parse(value); } catch { return fallback; } }
    return fallback;
  }
  function parseList(value) {
    if (Array.isArray(value)) return value;
    if (typeof value === "string" && value.startsWith("{")) return value.slice(1, -1).split(",").map((s) => s.replace(/^"|"$/g, "")).filter(Boolean);
    return parseJson(value, []) || [];
  }

  function kanban(options) {
    const config = {
      noun: { one: "card", many: "cards" }, labels: {}, details: [], staleAfterDays: 14, ...options,
    };
    const L = { title: "Name", subtitle: "Details", amount: "Value", owner: "Owner", ...config.labels };
    const R = config.requests || {};
    const data = Ekaya.connect({ projectId: config.projectId, base: config.base });
    const money = (v) => fmt.money(v, config.currency, { compact: true });
    const hasMoney = () => !!config.currency;

    let stages = [], cards = [], query = "", focus = null, loadedAt = null, dragging = false;
    const history = new Map(); // card id -> its activity rows, read once when the card is first opened
    const stageOf = (key) => stages.find((s) => s.stage_key === key);
    const isOpen = (card) => { const s = stageOf(card.stage_key); return !s || s.kind === "open"; };

    const addButton = ui.button("Add " + config.noun.one, { kind: "primary", icon: "plus", onClick: () => openEditor(null) });
    const refreshButton = ui.button("", { icon: "refresh", kind: "quiet", title: "Refresh", onClick: () => load() });
    const shell = ui.shell({
      mount: config.mount, title: config.title, subtitle: config.subtitle,
      views: [{ id: "board", label: "Board", icon: "board" }, { id: "list", label: "List", icon: "list" }, { id: "steps", label: "Next steps", icon: "clock" }],
      onView: () => render(), actions: [refreshButton, R.addCard ? addButton : null],
    });
    const notice = h("div");
    const summary = h("div", { style: { marginBottom: "14px" } });
    const search = h("input", { class: "ek-input", type: "search", placeholder: "Search " + config.noun.many, "aria-label": "Search " + config.noun.many,
      style: { maxWidth: "280px" }, onInput: (e) => { query = e.target.value.trim().toLowerCase(); render(); } });
    const toolbar = h("div", { class: "ek-toolbar" }, search);
    const stage = h("div");
    const live = h("div", { class: "ek-sr", "aria-live": "polite" });
    shell.main.append(notice, summary, toolbar, stage, live);

    /* ---------- Loading ---------- */

    function normalise(card) {
      return { ...card, position: Number(card.position) || 0, amount: card.amount === null || card.amount === undefined ? null : Number(card.amount),
        labels: parseList(card.labels), details: parseJson(card.details, {}) || {} };
    }
    /* The whole board is one read: every stage, with its cards. After that the page changes its own copy as
       you work and re-reads only when you press Refresh or a change could not be confirmed, because every read
       and every change counts against the Project's daily Requests. */
    async function load({ quiet = false } = {}) {
      if (!quiet) shell.busy(true);
      let result;
      try { result = await data.read(R.board); }
      catch (error) {
        shell.busy(false);
        notice.replaceChildren(ui.failed(error, () => load()));
        if (!loadedAt) { summary.replaceChildren(); stage.replaceChildren(); toolbar.hidden = true; }
        return;
      }
      shell.busy(false);
      notice.replaceChildren(result.mocked ? ui.banner("Showing sample data. Real data appears once the Requests behind this app run.", { tone: "warn" }) : "");
      const seen = new Map();
      for (const row of result.rows) {
        if (!seen.has(row.stage_key)) seen.set(row.stage_key, { stage_key: row.stage_key, name: row.stage_name, position: Number(row.stage_position) || 0, kind: row.stage_kind || "open", wip_limit: row.wip_limit });
      }
      stages = [...seen.values()].sort((a, b) => a.position - b.position);
      cards = result.rows.filter((row) => row.id !== null && row.id !== undefined).map(normalise);
      history.clear();
      loadedAt = new Date();
      shell.setSync("Updated " + new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(loadedAt));
      toolbar.hidden = false;
      render();
    }

    /* ---------- Derived ---------- */

    /* focus narrows the board to the cards that need something: "late", "unplanned" or "stale". */
    const FOCUS = {
      late: (c) => { const s = nextStep(c); return isOpen(c) && !!s && s.late; },
      unplanned: (c) => isOpen(c) && !nextStep(c),
      stale: (c) => isStale(c),
    };
    function visible() {
      let list = cards;
      if (focus) list = list.filter(FOCUS[focus]);
      if (query) list = list.filter((c) => [c.title, c.subtitle, c.owner, ...(c.labels || [])].some((v) => String(v || "").toLowerCase().includes(query)));
      return list;
    }
    const inStage = (key, list = visible()) => list.filter((c) => c.stage_key === key).sort((a, b) => a.position - b.position);
    const sum = (list) => list.reduce((total, c) => total + (c.amount || 0), 0);

    function nextStep(card) {
      if (!card.next_due_on) return null;
      const due = toDate(card.next_due_on);
      const days = daysBetween(new Date(), due);
      const kind = KINDS[card.next_kind] || KINDS.task;
      return { due, days, kind, body: card.next_body || "", late: days < 0, today: days === 0 };
    }
    function stepChip(card) {
      const step = nextStep(card);
      if (!step) {
        return isOpen(card) ? h("span", { class: "ek-chip", title: "Nothing is scheduled for this " + config.noun.one }, icon("flag"), "No next step") : null;
      }
      const tone = step.late ? " ek-chip--danger" : step.today ? " ek-chip--warn" : "";
      const when = step.late ? (step.days === -1 ? "1 day overdue" : -step.days + " days overdue") : fmt.relDay(step.due).toLowerCase();
      return h("span", { class: "ek-chip" + tone, title: step.body || step.kind.label }, icon(step.late ? "alert" : step.kind.icon), step.kind.label + " " + when);
    }
    function age(card) {
      const entered = toDate(card.stage_entered_at);
      if (!entered || !isOpen(card)) return null;
      const days = Math.max(0, daysBetween(entered, new Date()));
      const stale = days >= config.staleAfterDays;
      const long = days === 0 ? "Entered this stage today" : days + (days === 1 ? " day" : " days") + " in this stage, since " + fmt.date(entered);
      return h("span", { class: "ek-kb-age" + (stale ? " ek-kb-age--stale" : ""), title: long, "aria-label": long },
        stale ? icon("clock") : null, days === 0 ? "New" : days + "d");
    }
    const isStale = (card) => { const e = toDate(card.stage_entered_at); return !!e && isOpen(card) && daysBetween(e, new Date()) >= config.staleAfterDays; };

    /* ---------- Rendering ---------- */

    function render() {
      if (!loadedAt) return;
      renderSummary();
      const view = shell.view();
      search.hidden = false;
      if (!cards.length) {
        stage.replaceChildren(ui.empty({ title: "No " + config.noun.many + " yet",
          body: "Add the first one and move it across the board as things progress.",
          action: R.addCard ? { label: "Add " + config.noun.one, icon: "plus", run: () => openEditor(null) } : null }));
        return;
      }
      if (view === "list") stage.replaceChildren(renderList());
      else if (view === "steps") stage.replaceChildren(renderSteps());
      else stage.replaceChildren(renderBoard());
    }

    function renderSummary() {
      const open = cards.filter(isOpen);
      const won = cards.filter((c) => (stageOf(c.stage_key) || {}).kind === "won");
      const late = cards.filter(FOCUS.late).length, unplanned = cards.filter(FOCUS.unplanned).length, stale = cards.filter(FOCUS.stale).length;
      const toggle = (name) => () => { focus = focus === name ? null : name; render(); };
      const items = [{ label: "In play", value: fmt.int(open.length), note: hasMoney() ? money(sum(open)) + " open" : config.noun.many }];
      if (stages.some((s) => s.kind === "won")) items.push({ label: (stages.find((s) => s.kind === "won") || {}).name || "Won", value: hasMoney() ? money(sum(won)) : fmt.int(won.length), note: hasMoney() ? fmt.int(won.length) + " " + (won.length === 1 ? config.noun.one : config.noun.many) : null });
      const hint = (name, count, none) => (focus === name ? "Showing only these" : count ? "Show only these" : none);
      items.push({ label: "Overdue next steps", value: fmt.int(late), alert: late > 0, note: hint("late", late, "All caught up"), onClick: toggle("late"), pressed: focus === "late" });
      items.push({ label: "No next step", value: fmt.int(unplanned), note: hint("unplanned", unplanned, "Everything has one"), onClick: toggle("unplanned"), pressed: focus === "unplanned" });
      items.push({ label: "Stuck " + config.staleAfterDays + " days or more", value: fmt.int(stale), note: hint("stale", stale, "Nothing is stuck"), onClick: toggle("stale"), pressed: focus === "stale" });
      summary.replaceChildren(ui.stats(items));
    }

    function cardNode(card) {
      const node = h("li", { class: "ek-kb-card", tabindex: "0", "data-id": card.id, role: "button",
        "aria-label": [card.title, card.subtitle, (stageOf(card.stage_key) || {}).name].filter(Boolean).join(", ") },
        h("div", { class: "ek-kb-card-top" }, Ekaya.avatar(card.title),
          h("div", { class: "ek-kb-card-name" }, h("strong", null, card.title || "Untitled"), card.subtitle ? h("span", null, card.subtitle) : null),
          hasMoney() && card.amount !== null ? h("span", { class: "ek-kb-amount" }, money(card.amount)) : null),
        h("div", { class: "ek-kb-card-meta" },
          h("div", { class: "ek-kb-chips" }, stepChip(card), (card.labels || []).slice(0, 2).map((label) => h("span", { class: "ek-chip" }, label))), age(card)));
      node.addEventListener("click", () => { if (!dragging) openCard(card.id); });
      node.addEventListener("keydown", (event) => onCardKey(event, card));
      if (R.moveCard) node.addEventListener("pointerdown", (event) => armDrag(event, node, card));
      return node;
    }

    function renderBoard() {
      const list = visible();
      const openTotal = hasMoney() ? sum(list.filter(isOpen)) : list.filter(isOpen).length;
      const board = h("div", { class: "ek-kb-board" }, stages.map((s) => {
        const mine = inStage(s.stage_key, list);
        const measure = hasMoney() ? sum(mine) : mine.length;
        const share = s.kind === "open" && openTotal > 0 ? (measure / openTotal) * 100 : mine.length ? 100 : 0;
        const over = s.wip_limit && mine.length > Number(s.wip_limit);
        return h("section", { class: "ek-kb-col ek-kb-col--" + s.kind + (s.kind === "open" ? "" : " ek-kb-col--closed"), "data-stage": s.stage_key, "aria-label": s.name },
          h("div", { class: "ek-kb-col-head" },
            h("div", { class: "ek-kb-col-title" }, h("h2", null, s.name),
              h("span", { class: "ek-count" + (over ? " ek-kb-limit" : ""), title: over ? "Over the limit of " + s.wip_limit : null }, s.wip_limit ? mine.length + "/" + s.wip_limit : mine.length),
              hasMoney() && sum(mine) ? h("span", { class: "ek-kb-col-sum" }, money(sum(mine))) : null),
            h("div", { class: "ek-kb-meter", "aria-hidden": "true" }, h("i", { style: { "--ek-share": share.toFixed(1) + "%" } }))),
          h("ul", { class: "ek-kb-list" }, mine.map(cardNode)),
          R.addCard && s.kind === "open" ? h("button", { type: "button", class: "ek-kb-add", onClick: () => openEditor(null, s.stage_key) }, icon("plus"), "Add " + config.noun.one) : null);
      }));
      return board;
    }

    function renderList() {
      const rows = visible().slice().sort((a, b) => ((stageOf(a.stage_key) || {}).position || 0) - ((stageOf(b.stage_key) || {}).position || 0) || a.position - b.position);
      const columns = [
        { key: "title", label: L.title, render: (c) => h("span", { style: { display: "inline-flex", gap: "8px", alignItems: "center" } }, Ekaya.avatar(c.title), h("strong", { style: { fontWeight: 600 } }, c.title)) },
        { key: "subtitle", label: L.subtitle },
        { key: "stage", label: "Stage", render: (c) => (stageOf(c.stage_key) || {}).name || c.stage_key },
      ];
      if (hasMoney()) columns.push({ key: "amount", label: L.amount, align: "right", format: (v) => (v === null ? "—" : money(v)) });
      columns.push({ key: "next", label: "Next step", render: (c) => stepChip(c) || "—" }, { key: "age", label: "In stage", render: (c) => age(c) || "—" }, { key: "owner", label: L.owner });
      return ui.table(columns, rows, { onRow: (c) => openCard(c.id), label: "All " + config.noun.many });
    }

    function renderSteps() {
      const open = visible().filter(isOpen);
      const groups = [
        { title: "Overdue", tone: "danger", items: open.filter((c) => { const s = nextStep(c); return s && s.late; }) },
        { title: "Today", items: open.filter((c) => { const s = nextStep(c); return s && s.today; }) },
        { title: "Next 7 days", items: open.filter((c) => { const s = nextStep(c); return s && s.days > 0 && s.days <= 7; }) },
        { title: "Later", items: open.filter((c) => { const s = nextStep(c); return s && s.days > 7; }) },
        { title: "No next step", items: open.filter((c) => !nextStep(c)) },
      ].filter((g) => g.items.length);
      if (!groups.length) return ui.empty({ title: "Nothing in play", body: "Open " + config.noun.many + " and their next steps show up here." });
      return h("div", { class: "ek-kb-agenda" }, groups.map((group) => h("section", null,
        h("h2", null, group.title, h("span", { class: "ek-count" }, group.items.length)),
        h("ul", { class: "ek-panel" }, group.items.sort((a, b) => (toDate(a.next_due_on) || 0) - (toDate(b.next_due_on) || 0)).map((card) => {
          const step = nextStep(card);
          const done = step && R.completeActivity ? ui.button("Done", { small: true, icon: "check", onClick: () => complete(card.next_activity_id, card) }) : null;
          return h("li", { class: "ek-kb-step" }, Ekaya.avatar(card.title),
            h("button", { type: "button", class: "ek-kb-step-main", onClick: () => openCard(card.id) },
              h("strong", null, card.title, card.subtitle ? h("span", { class: "ek-muted", style: { display: "inline", fontWeight: 400 } }, "  " + card.subtitle) : null),
              h("span", null, step ? step.kind.label + (step.body ? ": " + step.body : "") : (stageOf(card.stage_key) || {}).name || "")),
            step ? stepChip(card) : null, done);
        })))));
    }

    /* ---------- Moving cards ---------- */

    function positionAt(stageKey, index, exceptId) {
      const list = inStage(stageKey, cards).filter((c) => c.id !== exceptId);
      const before = list[index - 1], after = list[index];
      if (before && after) return (before.position + after.position) / 2;
      if (before) return before.position + GAP;
      if (after) return after.position - GAP;
      return GAP;
    }

    async function move(card, toStage, index) {
      const from = card.stage_key, fromPosition = card.position, fromEntered = card.stage_entered_at;
      const position = positionAt(toStage, index, card.id);
      if (from === toStage && position === fromPosition) return;
      card.stage_key = toStage; card.position = position;
      if (from !== toStage) card.stage_entered_at = new Date().toISOString();
      render();
      const landed = stage.querySelector('[data-id="' + CSS.escape(String(card.id)) + '"]');
      if (landed) landed.classList.add("ek-kb-landed");
      const undo = () => { card.stage_key = from; card.position = fromPosition; card.stage_entered_at = fromEntered; render(); };
      try {
        const result = await data.write(R.moveCard, { card_id: card.id, from_stage_key: from, to_stage_key: toStage, position });
        if (result.rowsAffected === 0) { ui.toast("That " + config.noun.one + " was changed elsewhere. The board has been refreshed."); await load({ quiet: true }); return; }
        if (from !== toStage) {
          const name = (stageOf(toStage) || {}).name || toStage;
          const moved = result.rows[0] || {};
          if (moved.stage_entered_at) card.stage_entered_at = moved.stage_entered_at;
          if (history.has(card.id)) history.get(card.id).unshift({ id: "local-" + Date.now(), kind: "stage", from_stage_key: from, to_stage_key: toStage, done_at: card.stage_entered_at, created_at: card.stage_entered_at });
          live.textContent = card.title + " moved to " + name;
          ui.toast("Moved to " + name);
        }
      } catch (error) {
        if (error.kind === "indeterminate") { ui.toast(error.message, { tone: "danger" }); await load({ quiet: true }); }
        else { undo(); ui.toast(error.message, { tone: "danger" }); }
      }
    }

    function onCardKey(event, card) {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openCard(card.id); return; }
      if (!R.moveCard || !event.shiftKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const index = stages.findIndex((s) => s.stage_key === card.stage_key);
      const target = stages[index + (event.key === "ArrowRight" ? 1 : -1)];
      if (!target) return;
      move(card, target.stage_key, inStage(target.stage_key, cards).length).then(() => {
        const node = stage.querySelector('[data-id="' + CSS.escape(String(card.id)) + '"]');
        if (node) node.focus();
      });
    }

    /* Pointer drag. A mouse drags after a few pixels; a finger drags after a short hold, so scrolling still works. */
    function armDrag(event, node, card) {
      if (event.button !== undefined && event.button !== 0) return;
      const touch = event.pointerType === "touch";
      const startX = event.clientX, startY = event.clientY;
      let started = false, timer = null, ghost = null, slot = null, offsetX = 0, offsetY = 0, scrollTimer = null, lastX = startX, lastY = startY;

      const stopTouchScroll = (e) => { if (started) e.preventDefault(); };
      const begin = () => {
        started = true; dragging = true;
        const rect = node.getBoundingClientRect();
        offsetX = startX - rect.left; offsetY = startY - rect.top;
        ghost = node.cloneNode(true);
        ghost.classList.add("ek-kb-ghost");
        ghost.style.width = rect.width + "px"; ghost.style.left = rect.left + "px"; ghost.style.top = rect.top + "px";
        slot = h("li", { class: "ek-kb-slot", style: { height: rect.height + "px" }, "aria-hidden": "true" });
        node.replaceWith(slot);
        document.body.append(ghost);
        document.documentElement.classList.add("ek-kb-dragging");
        scrollTimer = setInterval(autoScroll, 16);
      };
      const place = (x, y) => {
        ghost.style.left = x - offsetX + "px"; ghost.style.top = y - offsetY + "px";
        const under = document.elementFromPoint(x, y);
        const column = under && under.closest(".ek-kb-col");
        stage.querySelectorAll(".ek-kb-col--over").forEach((c) => c.classList.remove("ek-kb-col--over"));
        if (!column) return;
        column.classList.add("ek-kb-col--over");
        const list = column.querySelector(".ek-kb-list");
        const siblings = [...list.querySelectorAll(".ek-kb-card")];
        const after = siblings.find((el) => { const r = el.getBoundingClientRect(); return y < r.top + r.height / 2; });
        if (after) list.insertBefore(slot, after); else list.append(slot);
      };
      const autoScroll = () => {
        const board = stage.querySelector(".ek-kb-board");
        if (!board || !started) return;
        const r = board.getBoundingClientRect(), edge = 56;
        if (lastX > r.right - edge) board.scrollLeft += 14; else if (lastX < r.left + edge) board.scrollLeft -= 14;
        if (lastY > global.innerHeight - edge) global.scrollBy(0, 12); else if (lastY < edge + 60) global.scrollBy(0, -12);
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
        document.documentElement.classList.remove("ek-kb-dragging");
        stage.querySelectorAll(".ek-kb-col--over").forEach((c) => c.classList.remove("ek-kb-col--over"));
        if (ghost) ghost.remove();
      };
      const onUp = () => {
        const wasStarted = started;
        let target = null, index = 0;
        if (wasStarted && slot && slot.parentNode) {
          const column = slot.closest(".ek-kb-col");
          target = column && column.getAttribute("data-stage");
          index = [...slot.parentNode.children].filter((el) => el === slot || el.classList.contains("ek-kb-card")).indexOf(slot);
        }
        cleanup();
        if (!wasStarted) return;
        setTimeout(() => { dragging = false; }, 0);
        if (target) move(card, target, index); else render();
      };
      const onCancel = () => { const wasStarted = started; cleanup(); if (wasStarted) { dragging = false; render(); } };

      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      document.addEventListener("pointercancel", onCancel);
      if (touch) {
        node.addEventListener("touchmove", stopTouchScroll, { passive: false });
        timer = setTimeout(() => { begin(); place(lastX, lastY); if (navigator.vibrate) navigator.vibrate(8); }, 220);
      }
    }

    /* ---------- Card drawer ---------- */

    const drawer = ui.drawer({ title: "" });
    let openId = null;

    function fact(label, value) { return [h("dt", null, label), h("dd", null, value)]; }
    function detailValue(field, value) {
      if (!value) return "—";
      if (field.type === "url" && /^https?:\/\//i.test(value)) return h("a", { href: value, target: "_blank", rel: "noopener noreferrer" }, value.replace(/^https?:\/\/(www\.)?/i, ""));
      if (field.type === "email") return h("a", { href: "mailto:" + value }, value);
      return String(value);
    }

    async function openCard(id) {
      const card = cards.find((c) => String(c.id) === String(id));
      if (!card) return;
      openId = card.id;
      drawer.setTitle(card.title || "Untitled", card.subtitle || "");
      const stageSelect = h("select", { class: "ek-select", "aria-label": "Stage", disabled: !R.moveCard || null,
        onChange: (e) => { const to = e.target.value; move(card, to, inStage(to, cards).length).then(() => openCard(card.id)); } },
        stages.map((s) => h("option", { value: s.stage_key, selected: s.stage_key === card.stage_key || null }, s.name)));
      const facts = h("dl", { class: "ek-kb-facts" },
        fact("Stage", stageSelect),
        hasMoney() ? fact(L.amount, card.amount === null ? "—" : fmt.money(card.amount, config.currency)) : null,
        card.owner ? fact(L.owner, card.owner) : null,
        (card.labels || []).length ? fact("Labels", h("span", { style: { display: "inline-flex", gap: "6px", flexWrap: "wrap" } }, card.labels.map((l) => h("span", { class: "ek-chip" }, l)))) : null,
        config.details.map((field) => (card.details[field.key] ? fact(field.label, detailValue(field, card.details[field.key])) : null)));

      const timeline = h("ul", { class: "ek-kb-timeline" }, h("li", { class: "ek-muted" }, "Loading history…"));
      drawer.body.replaceChildren(facts, R.addActivity ? composer(card) : null, h("h3", { class: "ek-kb-section" }, "History"), timeline);
      drawer.setFoot(
        R.archiveCard ? ui.button("Archive", { kind: "quiet", icon: "archive", onClick: () => archive(card) }) : null,
        R.editCard ? ui.button("Edit", { icon: "note", onClick: () => openEditor(card) }) : null);
      drawer.open();
      if (!R.activity) { timeline.replaceChildren(); return; }
      try {
        const rows = await historyOf(card);
        if (openId !== card.id) return;
        renderTimeline(timeline, rows, card);
      } catch (error) { timeline.replaceChildren(h("li", null, ui.failed(error, () => openCard(card.id)))); }
    }

    async function historyOf(card) {
      if (!history.has(card.id)) {
        history.set(card.id, (await data.read(R.activity, { card_id: card.id })).rows);
        if (applyNextStep(card)) render();
      }
      return history.get(card.id);
    }
    /* Keep the card's "next step" in line with its history without re-reading the board. True if it changed. */
    function applyNextStep(card) {
      const rows = history.get(card.id) || [];
      const next = rows.filter((r) => !r.done_at && r.due_on).sort((a, b) => toDate(a.due_on) - toDate(b.due_on) || toDate(a.created_at) - toDate(b.created_at))[0] || null;
      const before = String(card.next_activity_id || "");
      card.next_activity_id = next ? next.id : null; card.next_kind = next ? next.kind : null;
      card.next_body = next ? next.body : null; card.next_due_on = next ? next.due_on : null;
      return before !== String(card.next_activity_id || "");
    }

    function renderTimeline(list, rows, card) {
      const open = rows.filter((r) => !r.done_at && r.due_on).sort((a, b) => toDate(a.due_on) - toDate(b.due_on));
      const past = rows.filter((r) => r.done_at || !r.due_on).sort((a, b) => toDate(b.done_at || b.created_at) - toDate(a.done_at || a.created_at));
      if (!rows.length) { list.replaceChildren(h("li", { class: "ek-muted" }, "No history yet. Log a note or schedule a next step above.")); return; }
      const item = (row, isOpenStep) => {
        const kind = KINDS[row.kind] || KINDS.note;
        const late = isOpenStep && daysBetween(new Date(), toDate(row.due_on)) < 0;
        let text = row.body || "";
        if (row.kind === "stage") {
          const from = (stageOf(row.from_stage_key) || {}).name, to = (stageOf(row.to_stage_key) || {}).name || row.to_stage_key;
          text = from ? "Moved from " + from + " to " + to : "Added to " + to;
        }
        const when = isOpenStep ? (late ? "Overdue, was due " : "Due ") + fmt.relDay(row.due_on).toLowerCase() : fmt.dateTime(row.done_at || row.created_at);
        return h("li", { class: "ek-kb-event" + (isOpenStep ? (late ? " ek-kb-event--late" : " ek-kb-event--open") : "") },
          h("span", { class: "ek-kb-event-icon" }, icon(late ? "alert" : kind.icon)),
          h("div", { class: "ek-kb-event-body" }, h("p", null, row.kind === "stage" ? text : h("strong", { style: { fontWeight: 600 } }, kind.label), row.kind !== "stage" && text ? " " + text : null),
            h("small", null, when)),
          isOpenStep && R.completeActivity ? ui.button("Done", { small: true, icon: "check", onClick: () => complete(row.id, card) }) : h("span"));
      };
      list.replaceChildren(...open.map((r) => item(r, true)), ...past.map((r) => item(r, false)));
    }

    function composer(card) {
      const kind = h("select", { class: "ek-select", "aria-label": "Kind" }, ["note", ...PLANNABLE].map((k) => h("option", { value: k }, KINDS[k].label)));
      const due = h("input", { class: "ek-input", type: "date", "aria-label": "Due date" });
      const body = h("textarea", { class: "ek-textarea", placeholder: "What happened, or what happens next?", "aria-label": "Details", style: { minHeight: "60px" } });
      const error = h("p", { class: "ek-form-error", role: "alert", hidden: true });
      const submit = async (done) => {
        error.hidden = true;
        const text = body.value.trim();
        if (!done && !due.value) { error.textContent = "Pick a date for the next step."; error.hidden = false; due.focus(); return; }
        if (done && !text) { error.textContent = "Write what happened."; error.hidden = false; body.focus(); return; }
        try {
          const result = await data.write(R.addActivity, { card_id: card.id, kind: !done && kind.value === "note" ? "task" : kind.value, body: text || null, due_on: done ? null : due.value, done });
          if (result.rows[0] && history.has(card.id)) history.get(card.id).unshift(result.rows[0]); else history.delete(card.id);
          ui.toast(done ? "Logged" : "Next step scheduled");
          applyNextStep(card); render();
          openCard(card.id);
        } catch (err) {
          error.textContent = err.message; error.hidden = false;
          if (err.kind === "indeterminate") { await load({ quiet: true }); openCard(card.id); }
        }
      };
      return h("div", { class: "ek-kb-compose" },
        h("div", { class: "ek-row" }, h("label", { class: "ek-field" }, h("span", null, "Kind"), kind), h("label", { class: "ek-field" }, h("span", null, "Due"), due)),
        body, error,
        h("div", { class: "ek-kb-compose-actions" },
          ui.button("Log as done", { icon: "check", onClick: () => submit(true) }),
          ui.button("Schedule next step", { kind: "primary", icon: "clock", onClick: () => submit(false) })));
    }

    async function complete(activityId, card) {
      try {
        const result = await data.write(R.completeActivity, { activity_id: activityId });
        if (result.rowsAffected === 0) { await load({ quiet: true }); }
        else {
          const doneAt = (result.rows[0] && result.rows[0].done_at) || new Date().toISOString();
          const rows = await historyOf(card);
          for (const row of rows) if (String(row.id) === String(activityId) && !row.done_at) row.done_at = doneAt;
          applyNextStep(card); render();
          ui.toast("Done");
        }
      } catch (error) {
        ui.toast(error.message, { tone: "danger" });
        if (error.kind === "indeterminate") await load({ quiet: true });
      }
      if (drawer.el.open && openId === card.id) openCard(card.id);
    }

    async function archive(card) {
      const yes = await ui.confirm({ title: "Archive " + (card.title || "this " + config.noun.one) + "?",
        body: "It leaves the board. Its history is kept.", action: "Archive", danger: true });
      if (!yes) return;
      try {
        const result = await data.write(R.archiveCard, { card_id: card.id });
        drawer.close();
        if (result.rowsAffected === 0) { await load({ quiet: true }); return; }
        cards = cards.filter((c) => c.id !== card.id); history.delete(card.id);
        render(); ui.toast("Archived");
      } catch (error) {
        ui.toast(error.message, { tone: "danger" });
        if (error.kind === "indeterminate") await load({ quiet: true });
      }
    }

    /* ---------- Add and edit ---------- */

    function openEditor(card, stageKey) {
      const adding = !card;
      const firstOpen = stages.find((s) => s.kind === "open") || stages[0];
      const fields = [
        { key: "title", label: L.title, required: true },
        { key: "subtitle", label: L.subtitle },
        hasMoney() ? { key: "amount", label: L.amount + " (" + config.currency + ")", type: "money" } : null,
        { key: "owner", label: L.owner },
        { key: "labels", label: "Labels", placeholder: "Comma separated" },
        adding ? { key: "stage_key", label: "Stage", type: "select", required: true, options: stages.map((s) => ({ value: s.stage_key, label: s.name })) } : null,
        ...config.details.map((field) => ({ key: "detail:" + field.key, label: field.label, type: field.type === "textarea" ? "textarea" : field.type || "text" })),
      ].filter(Boolean);
      const values = card ? { ...card, labels: (card.labels || []).join(", "), ...Object.fromEntries(config.details.map((f) => ["detail:" + f.key, card.details[f.key]])) }
        : { stage_key: stageKey || (firstOpen && firstOpen.stage_key) };
      const box = ui.dialog({ title: adding ? "Add " + config.noun.one : "Edit " + (card.title || config.noun.one), onClose: () => box.destroy() });
      const form = ui.form(fields, {
        values, submit: adding ? "Add " + config.noun.one : "Save changes", onCancel: () => box.close(),
        onSubmit: async (v) => {
          if (!v.title) throw new Error(L.title + " is required.");
          const details = { ...(card ? card.details : {}) };
          for (const field of config.details) { const value = v["detail:" + field.key]; if (value) details[field.key] = value; else delete details[field.key]; }
          const params = { title: v.title, subtitle: v.subtitle, amount: hasMoney() ? v.amount : null, owner: v.owner,
            labels: v.labels ? v.labels.split(",").map((s) => s.trim()).filter(Boolean) : [], details };
          let result;
          try {
            if (adding) result = await data.write(R.addCard, { ...params, stage_key: v.stage_key, position: positionAt(v.stage_key, inStage(v.stage_key, cards).length) });
            else result = await data.write(R.editCard, { ...params, card_id: card.id });
          } catch (error) {
            if (error.kind === "indeterminate") { box.close(); ui.toast(error.message, { tone: "danger" }); await load({ quiet: true }); return; }
            throw error;
          }
          box.close();
          const stored = result.rows[0];
          if (!stored) await load({ quiet: true });               // nothing came back: the row is gone or the Request returns nothing
          else if (adding) cards.push(normalise(stored));
          else Object.assign(card, normalise({ ...card, ...stored }));
          render();
          ui.toast(adding ? "Added " + v.title : "Saved");
          if (!adding && drawer.el.open) openCard(card.id);
        },
      });
      box.body.append(form.el);
      box.open();
      form.focus();
    }

    load();
    return { reload: load, shell, openCard };
  }

  Ekaya.kanban = kanban;
})(window);
