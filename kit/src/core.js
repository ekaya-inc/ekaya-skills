/* Ekaya Kit core: DOM helpers, formatters, the data client, theme, shared UI and the chart wrapper. */
(function (global) {
  "use strict";

  const Ekaya = global.Ekaya || (global.Ekaya = {});
  Ekaya.version = "0.1.0";

  /* ---------- DOM ---------- */

  const SVG_NS = "http://www.w3.org/2000/svg";

  function setAttrs(node, attrs) {
    for (const [key, value] of Object.entries(attrs || {})) {
      if (value === null || value === undefined || value === false) continue;
      if (key === "class") node.setAttribute("class", value);
      else if (key === "text") node.textContent = value;
      else if (key === "style" && typeof value === "object") {
        for (const [prop, v] of Object.entries(value)) {
          if (prop.startsWith("--")) node.style.setProperty(prop, v); else node.style[prop] = v;
        }
      } else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2).toLowerCase(), value);
      else if (value === true) node.setAttribute(key, "");
      else node.setAttribute(key, value);
    }
  }
  function append(node, children) {
    for (const child of children.flat(Infinity)) {
      if (child === null || child === undefined || child === false) continue;
      node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return node;
  }
  /* h("div", { class: "x", onClick: fn }, child, "text"). Text always goes in as text, never as HTML. */
  function h(tag, attrs, ...children) {
    const node = document.createElement(tag);
    setAttrs(node, attrs);
    return append(node, children);
  }
  function svg(tag, attrs, ...children) {
    const node = document.createElementNS(SVG_NS, tag);
    setAttrs(node, attrs);
    return append(node, children);
  }
  function mount(target) {
    const node = typeof target === "string" ? document.querySelector(target) : target;
    if (!node) throw new Error("Ekaya: mount target not found: " + target);
    return node;
  }

  const ICONS = {
    plus: "M12 5v14M5 12h14",
    check: "M5 12.5l4.5 4.5L19 7.5",
    x: "M6 6l12 12M18 6L6 18",
    refresh: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7",
    clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    calendar: "M7 3v3M17 3v3M4 9h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z",
    alert: "M12 8v5M12 16.5v.5M10.3 4.2L3 17a2 2 0 0 0 1.7 3h14.6a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z",
    info: "M12 11v6M12 7.5v.5M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    note: "M8 9h8M8 13h5M6 4h12a2 2 0 0 1 2 2v9l-5 5H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM15 20v-5h5",
    phone: "M6.5 4h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15 15 0 0 1 4.5 6a2 2 0 0 1 2-2z",
    mail: "M4 7l8 6 8-6M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
    people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5a6.5 6.5 0 0 1 3.5 5.5",
    move: "M5 12h14M13 6l6 6-6 6",
    board: "M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v11h-4z",
    list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
    chart: "M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6",
    table: "M4 5h16v14H4zM4 10h16M4 15h16M10 5v14",
    up: "M12 19V5M6 11l6-6 6 6",
    down: "M12 5v14M6 13l6 6 6-6",
    left: "M15 5l-7 7 7 7",
    right: "M9 5l7 7-7 7",
    dots: "M5 12h.01M12 12h.01M19 12h.01",
    sun: "M12 4V2M12 22v-2M4 12H2M22 12h-2M6.3 6.3L4.9 4.9M19.1 19.1l-1.4-1.4M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
    moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z",
    archive: "M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8zM3 4h18v4H3zM10 12h4",
    link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
    flag: "M5 21V4M5 4h11l-2 4 2 4H5",
  };
  function icon(name, label) {
    const node = svg("svg", { class: "ek-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "1.75",
      "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": label ? null : "true", role: label ? "img" : null, "aria-label": label || null });
    node.append(svg("path", { d: ICONS[name] || ICONS.info }));
    return node;
  }

  /* ---------- Formatters ---------- */

  const locale = (typeof navigator !== "undefined" && navigator.language) || "en-US";
  const nf = (options) => new Intl.NumberFormat(locale, options);
  const INT = nf({ maximumFractionDigits: 0 });
  const COMPACT = nf({ notation: "compact", maximumFractionDigits: 1 });
  const isNum = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));

  /* A date-only value ("2026-03-09", or a timestamp at midnight UTC) is a calendar day, not an instant:
     build it in local time so it never slips to the day before. */
  function toDate(value) {
    if (value instanceof Date) return value;
    if (value === null || value === undefined || value === "") return null;
    const text = String(value);
    const day = /^(\d{4})-(\d{2})-(\d{2})(?:$|T00:00:00(?:\.0+)?(?:Z|\+00:?00)?$)/.exec(text);
    if (day) return new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  function daysBetween(a, b) { return Math.round((startOfDay(b) - startOfDay(a)) / 86400000); }
  function isoDay(value) {
    const d = toDate(value); if (!d) return "";
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  const fmt = {
    int: (v) => (isNum(v) ? INT.format(Number(v)) : "—"),
    num: (v, digits = 1) => (isNum(v) ? nf({ maximumFractionDigits: digits }).format(Number(v)) : "—"),
    /* 1,284 below ten thousand, 12.9K above: full precision while it is readable, compact when it is not. */
    compact: (v) => (isNum(v) ? (Math.abs(Number(v)) < 10000 ? INT.format(Number(v)) : COMPACT.format(Number(v))) : "—"),
    pct: (ratio, digits = 0) => (isNum(ratio) ? nf({ style: "percent", maximumFractionDigits: digits }).format(Number(ratio)) : "—"),
    money(value, currency = "USD", { compact = false } = {}) {
      if (!isNum(value)) return "—";
      const n = Number(value);
      const big = compact && Math.abs(n) >= 10000;
      try {
        return nf({ style: "currency", currency, notation: big ? "compact" : "standard",
          maximumFractionDigits: big ? 1 : Number.isInteger(n) ? 0 : 2 }).format(n);
      } catch { return fmt.compact(n) + " " + currency; }
    },
    date(value, style = "medium") {
      const d = toDate(value); if (!d) return "—";
      const sameYear = d.getFullYear() === new Date().getFullYear();
      if (style === "short") return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(d);
      return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: sameYear ? undefined : "numeric" }).format(d);
    },
    month: (value) => { const d = toDate(value); return d ? new Intl.DateTimeFormat(locale, { month: "short", year: "numeric" }).format(d) : "—"; },
    dateTime(value) {
      const d = toDate(value); if (!d) return "—";
      return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(d);
    },
    /* "Today", "Tomorrow", "in 5 days", "3 days ago" for a calendar day. */
    relDay(value) {
      const d = toDate(value); if (!d) return "—";
      const diff = daysBetween(new Date(), d);
      if (Math.abs(diff) > 45) return fmt.date(d);
      const text = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(diff, "day");
      return text.charAt(0).toUpperCase() + text.slice(1);
    },
    /* "2 hours ago" for an instant. */
    ago(value) {
      const d = toDate(value); if (!d) return "—";
      const seconds = Math.round((d - Date.now()) / 1000);
      const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
      const steps = [["year", 31536000], ["month", 2592000], ["day", 86400], ["hour", 3600], ["minute", 60]];
      for (const [unit, size] of steps) if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
      return rtf.format(0, "minute");
    },
    initials(name) {
      const words = String(name || "").trim().split(/\s+/).filter(Boolean);
      if (!words.length) return "?";
      return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
    },
  };

  /* A stable soft tint per name, for avatars. Identity comes from the initials; the tint only helps scanning. */
  function tintFor(name) {
    let hash = 0;
    for (const ch of String(name || "")) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
    return `color-mix(in oklab, var(--ek-series-${(hash % 8) + 1}) 24%, var(--ek-surface))`;
  }
  function avatar(name) {
    return h("span", { class: "ek-avatar", style: { "--ek-avatar": tintFor(name) }, title: name || null, "aria-hidden": "true" }, fmt.initials(name));
  }

  /* ---------- Data client ---------- */

  class EkayaError extends Error {
    constructor(kind, message, extra) {
      super(message);
      this.name = "EkayaError";
      this.kind = kind;
      Object.assign(this, extra || {});
    }
  }

  const PLAIN = {
    auth: "Your session ended. Reload the page to sign in again.",
    denied: "You do not have access to this. Ask the person who shared the app with you.",
    not_found: "This app is calling a Request that is no longer available.",
    too_large: "There is more data here than the app can load at once.",
    busy: "Ekaya is busy right now. Try again in a moment.",
    unavailable: "Ekaya could not be reached. Check your connection and try again.",
    incomplete: "The data did not arrive complete, so nothing is shown rather than a partial answer.",
    indeterminate: "The change could not be confirmed. The latest saved data is shown; check it before trying again.",
    conflict: "Something changed underneath this. The latest data is shown; try again.",
    confirmation: "This change is waiting for confirmation in Ekaya.",
    sign_in: "This data needs you to sign in to its source first.",
    datasource: "The data source behind this app needs an Administrator's attention.",
    invalid: "That value was not accepted.",
    server: "Something went wrong on Ekaya's side. Try again.",
  };

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function rowsAsObjects(body) {
    const names = (body.columns || []).map((c) => (typeof c === "string" ? c : c && c.name));
    return (body.rows || []).map((row) => (Array.isArray(row) ? Object.fromEntries(names.map((n, i) => [n, row[i]])) : row));
  }

  function failure(status, body) {
    const code = (body && (body.error || body.code)) || "";
    const extra = { status, code, body, detail: body && body.message };
    if (status === 401) return new EkayaError("auth", PLAIN.auth, extra);
    if (status === 403 && code === "confirmation_required") {
      return new EkayaError("confirmation", PLAIN.confirmation, { ...extra, pendingAction: body.pending_action || null });
    }
    if (status === 403) return new EkayaError("denied", PLAIN.denied, extra);
    if (status === 404) return new EkayaError("not_found", PLAIN.not_found, extra);
    if (status === 409 && /sign_in_required$/.test(code)) {
      return new EkayaError("sign_in", PLAIN.sign_in, { ...extra, signInUrl: body.sign_in_url || null, queryId: body.query_id || null,
        shared: code === "datasource_sign_in_required" });
    }
    if (status === 409 && code === "datasource_failed") return new EkayaError("datasource", PLAIN.datasource, extra);
    if (status === 409) return new EkayaError("conflict", PLAIN.conflict, extra);
    if (status === 413) return new EkayaError("too_large", PLAIN.too_large, extra);
    if (status === 429) return new EkayaError("busy", PLAIN.busy, extra);
    if (status === 400) return new EkayaError("invalid", (body && body.message) || PLAIN.invalid, extra);
    if (status === 503) return new EkayaError("unavailable", PLAIN.unavailable, extra);
    return new EkayaError("server", PLAIN.server, extra);
  }

  /* connect({ projectId }) returns the one object an app uses to read and change data.
     It speaks to the app's own host with the viewer's session; no token ever appears in app files. */
  function connect({ projectId, base } = {}) {
    /* A Hosted App is served at /projects/{project id}/apps/{slug}/, so the page address names the Project. */
    if (!projectId) projectId = (/\/projects\/([^/]+)\/apps\//.exec(location.pathname) || [])[1];
    if (!projectId) throw new Error("Ekaya.connect: no projectId given and none found in the page address");
    const root = (base || "") + "/api/data/v1/projects/" + encodeURIComponent(projectId);
    let catalogText = null;

    async function post(requestId, parameters, limit) {
      const payload = { parameters: parameters || {} };
      if (limit) payload.limit = limit;
      let response;
      try {
        response = await fetch(root + "/requests/" + encodeURIComponent(requestId) + "/execute", {
          method: "POST", credentials: "same-origin",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
      } catch (cause) {
        throw new EkayaError("unavailable", PLAIN.unavailable, { cause, sent: false });
      }
      let body = {};
      try { body = await response.json(); } catch { body = {}; }
      return { response, body };
    }

    /* read: resolves only with a complete answer unless allowPartial is set. Safe to retry, so it does. */
    async function read(requestId, parameters, { limit, allowPartial = false } = {}) {
      let attempt = 0;
      for (;;) {
        let result;
        try {
          result = await post(requestId, parameters, limit);
        } catch (error) {
          if (attempt++ < 2) { await wait(400 * 2 ** attempt); continue; }
          throw error;
        }
        const { response, body } = result;
        if (response.status === 200) {
          const complete = body.stream_status === "complete";
          const partial = body.stream_status === "truncated";
          if (body.document !== undefined && complete) {
            return { document: body.document, rows: [], complete: true, partial: false, mocked: false, executionId: body.execution_id };
          }
          if (!Array.isArray(body.rows) || (!complete && !(partial && allowPartial))) {
            throw new EkayaError("incomplete", PLAIN.incomplete, { status: 200, body });
          }
          return { rows: rowsAsObjects(body), complete, partial, mocked: body.mocked === true, executionId: body.execution_id };
        }
        if ((response.status === 429 || response.status === 503) && attempt++ < 3) { await wait(500 * 2 ** attempt); continue; }
        if (response.status === 401) reloadOnce();
        throw failure(response.status === 202 ? 503 : response.status, body);
      }
    }

    /* write: never retried. If the outcome is unknown the error kind is "indeterminate":
       re-read the data and let the person decide, because the change may have been applied. */
    async function write(requestId, parameters) {
      let result;
      try {
        result = await post(requestId, parameters);
      } catch (error) {
        throw new EkayaError("indeterminate", PLAIN.indeterminate, { cause: error });
      }
      const { response, body } = result;
      if (response.status === 200 && body.outcome === "succeeded") {
        const rows = Array.isArray(body.rows) ? rowsAsObjects(body) : [];
        return { rowsAffected: typeof body.rows_affected === "number" ? body.rows_affected : rows.length, rows, executionId: body.execution_id };
      }
      if (response.status === 200 || response.status === 202 || response.status >= 500) {
        throw new EkayaError("indeterminate", PLAIN.indeterminate, { status: response.status, body });
      }
      if (response.status === 401) reloadOnce();
      throw failure(response.status, body);
    }

    /* can(id): whether the viewer holds a Request the app was not granted through sharing (calls_without_grant). */
    async function can(requestId) {
      if (catalogText === null) {
        try {
          const response = await fetch(root + "/catalog", { credentials: "same-origin", headers: { Accept: "application/json" } });
          catalogText = response.ok ? await response.text() : "";
        } catch { catalogText = ""; }
      }
      return catalogText.includes(requestId);
    }

    /* all({ a: () => read(...), b: () => read(...) }) loads independent data side by side, so one failing
       source does not blank the page. Returns { a: { ok, value | error }, ... }. */
    async function all(tasks) {
      const names = Object.keys(tasks);
      const settled = await Promise.allSettled(names.map((name) => tasks[name]()));
      return Object.fromEntries(names.map((name, i) => [name, settled[i].status === "fulfilled"
        ? { ok: true, value: settled[i].value } : { ok: false, error: settled[i].reason }]));
    }

    return { projectId, read, write, can, all };
  }

  function reloadOnce() {
    try {
      const key = "ek-reloaded-at";
      const last = Number(sessionStorage.getItem(key) || 0);
      if (Date.now() - last < 60000) return;
      sessionStorage.setItem(key, String(Date.now()));
      location.reload();
    } catch { /* storage unavailable: the banner tells the person to reload */ }
  }

  /* ---------- Theme ---------- */

  const themeListeners = new Set();
  const darkQuery = global.matchMedia ? global.matchMedia("(prefers-color-scheme: dark)") : null;
  const theme = {
    /* "light" or "dark": what is on screen now. */
    mode() {
      const forced = document.documentElement.getAttribute("data-theme");
      if (forced === "light" || forced === "dark") return forced;
      return darkQuery && darkQuery.matches ? "dark" : "light";
    },
    /* set("light" | "dark" | "auto") */
    set(mode) {
      if (mode === "light" || mode === "dark") document.documentElement.setAttribute("data-theme", mode);
      else document.documentElement.removeAttribute("data-theme");
      try { if (mode === "auto") localStorage.removeItem("ek-theme"); else localStorage.setItem("ek-theme", mode); } catch { /* private mode */ }
      themeListeners.forEach((fn) => fn(theme.mode()));
    },
    toggle() { theme.set(theme.mode() === "dark" ? "light" : "dark"); },
    onChange(fn) { themeListeners.add(fn); return () => themeListeners.delete(fn); },
    /* The resolved value of a token, e.g. token("accent") or token("series-3"). */
    token(name) { return getComputedStyle(document.documentElement).getPropertyValue("--ek-" + name).trim(); },
    series() { return [1, 2, 3, 4, 5, 6, 7, 8].map((i) => theme.token("series-" + i)); },
    sequential() { return [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => theme.token("seq-" + i)); },
    /* Rebrand: one accent color for light and, optionally, one for dark. */
    accent(light, dark) {
      const id = "ek-accent-override";
      let style = document.getElementById(id);
      if (!style) { style = h("style", { id }); document.head.append(style); }
      const d = dark || light;
      style.textContent = `:root{--ek-accent:${light};--ek-series-1:${light};--ek-good:${light}}` +
        `@media (prefers-color-scheme: dark){:root:where(:not([data-theme="light"])){--ek-accent:${d};--ek-series-1:${d};--ek-good:${d}}}` +
        `:root[data-theme="dark"]{--ek-accent:${d};--ek-series-1:${d};--ek-good:${d}}`;
      themeListeners.forEach((fn) => fn(theme.mode()));
    },
  };
  try {
    const saved = localStorage.getItem("ek-theme");
    if (saved === "light" || saved === "dark") document.documentElement.setAttribute("data-theme", saved);
  } catch { /* private mode */ }
  if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener("change", () => themeListeners.forEach((fn) => fn(theme.mode())));

  /* ---------- Shared UI ---------- */

  function button(label, { icon: iconName, kind, small, title, onClick, type = "button" } = {}) {
    const classes = ["ek-btn"];
    if (kind) classes.push("ek-btn--" + kind);
    if (small) classes.push("ek-btn--small");
    if (iconName && !label) classes.push("ek-btn--icon");
    return h("button", { type, class: classes.join(" "), title: title || null, "aria-label": !label ? title : null, onClick },
      iconName ? icon(iconName) : null, label || null);
  }

  /* Toast: confirms what just happened, in the same words as the button that did it. */
  function toast(message, { tone, action, timeout = 4200 } = {}) {
    let region = document.querySelector(".ek-toasts");
    if (!region) { region = h("div", { class: "ek-toasts", role: "status", "aria-live": "polite" }); document.body.append(region); }
    const node = h("div", { class: "ek-toast" + (tone === "danger" ? " ek-toast--danger" : "") }, message);
    const dismiss = () => node.remove();
    if (action) node.append(h("button", { type: "button", onClick: () => { dismiss(); action.run(); } }, action.label));
    region.append(node);
    if (timeout) setTimeout(dismiss, timeout);
    return dismiss;
  }

  function overlay(kind, { title, subtitle, onClose } = {}) {
    const heading = h("h2", null, title || "");
    const sub = h("p", { hidden: !subtitle }, subtitle || "");
    const body = h("div", { class: "ek-overlay-body" });
    const foot = h("div", { class: "ek-overlay-foot", hidden: true });
    const el = h("dialog", { class: "ek-" + kind, "aria-label": title || null },
      h("div", { class: "ek-overlay-head" }, h("div", null, heading, sub),
        button("", { icon: "x", kind: "quiet", title: "Close", onClick: () => el.close() })),
      body, foot);
    let opener = null;
    el.addEventListener("close", () => { if (onClose) onClose(); if (opener && opener.focus) opener.focus(); });
    el.addEventListener("click", (event) => { if (event.target === el) el.close(); });
    document.body.append(el);
    return {
      el, body, foot,
      open() { opener = document.activeElement; if (!el.open) el.showModal(); },
      close() { if (el.open) el.close(); },
      setTitle(text, subText) { heading.textContent = text; el.setAttribute("aria-label", text); sub.hidden = !subText; sub.textContent = subText || ""; },
      setFoot(...nodes) { foot.replaceChildren(...nodes.filter(Boolean)); foot.hidden = !nodes.filter(Boolean).length; },
      destroy() { el.remove(); },
    };
  }
  const dialog = (options) => overlay("dialog", options);
  const drawer = (options) => overlay("drawer", options);

  /* confirm({ title, body, action, danger }) resolves true when the person confirms. */
  function confirm({ title, body, action = "Confirm", danger = false }) {
    return new Promise((resolve) => {
      let answered = false;
      const box = dialog({ title, onClose: () => { box.destroy(); if (!answered) resolve(false); } });
      box.body.append(h("p", { class: "ek-muted" }, body || ""));
      box.setFoot(
        button("Cancel", { onClick: () => box.close() }),
        button(action, { kind: danger ? "danger" : "primary", onClick: () => { answered = true; resolve(true); box.close(); } }));
      box.open();
    });
  }

  /* form(fields, { values, submit, onSubmit, onCancel }): a small form from field definitions.
     field: { key, label, type: text|textarea|number|money|date|select|url|email, options, required, placeholder, hint }
     onSubmit(values) may throw or reject; the message is shown under the fields. */
  function form(fields, { values = {}, submit = "Save", onSubmit, onCancel } = {}) {
    const inputs = {};
    const error = h("p", { class: "ek-form-error", role: "alert" });
    const save = button(submit, { kind: "primary", type: "submit" });
    const cancel = onCancel ? button("Cancel", { onClick: onCancel }) : null;
    const controls = fields.map((field) => {
      let input;
      const initial = values[field.key];
      const common = { name: field.key, required: field.required || null, placeholder: field.placeholder || null };
      if (field.type === "textarea") input = h("textarea", { class: "ek-textarea", ...common }, initial || "");
      else if (field.type === "select") {
        input = h("select", { class: "ek-select", ...common },
          field.required ? null : h("option", { value: "" }, field.placeholder || "None"),
          (field.options || []).map((o) => {
            const value = typeof o === "object" ? o.value : o;
            return h("option", { value, selected: String(initial ?? "") === String(value) || null }, typeof o === "object" ? o.label : o);
          }));
      } else {
        const type = field.type === "money" || field.type === "number" ? "number" : field.type || "text";
        input = h("input", { class: "ek-input", type, ...common,
          step: field.type === "money" ? "0.01" : field.type === "number" ? "any" : null,
          value: field.type === "date" ? isoDay(initial) : initial ?? "" });
      }
      inputs[field.key] = input;
      return h("label", { class: "ek-field" }, h("span", null, field.label), input,
        field.hint ? h("small", { class: "ek-muted" }, field.hint) : null);
    });
    const read = () => Object.fromEntries(fields.map((field) => {
      const raw = inputs[field.key].value.trim();
      if (raw === "") return [field.key, null];
      return [field.key, field.type === "number" || field.type === "money" ? Number(raw) : raw];
    }));
    const el = h("form", { novalidate: null }, controls, error, h("div", { class: "ek-form-actions" }, cancel, save));
    el.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (save.disabled) return;
      error.textContent = "";
      save.disabled = true; save.setAttribute("aria-busy", "true");
      try { await onSubmit(read()); }
      catch (err) { error.textContent = (err && err.message) || "That did not save. Try again."; }
      finally { save.disabled = false; save.removeAttribute("aria-busy"); }
    });
    return { el, inputs, read, focus() { const first = fields[0] && inputs[fields[0].key]; if (first) first.focus(); } };
  }

  function empty({ title, body, action } = {}) {
    return h("div", { class: "ek-empty" }, h("strong", null, title || "Nothing here yet"), body ? h("p", null, body) : null,
      action ? button(action.label, { kind: "primary", icon: action.icon, onClick: action.run }) : null);
  }

  function banner(message, { tone = "info", action } = {}) {
    return h("div", { class: "ek-banner" + (tone !== "info" ? " ek-banner--" + tone : ""), role: tone === "danger" ? "alert" : "status" },
      icon(tone === "info" ? "info" : "alert"), h("span", null, message),
      action ? button(action.label, { small: true, onClick: action.run }) : null);
  }

  /* failed(error, retry): what went wrong and what to do about it, in place of the content that did not load. */
  function failed(error, retry) {
    const kind = (error && error.kind) || "server";
    let action = retry ? { label: "Try again", run: retry } : null;
    if (kind === "auth") action = { label: "Reload", run: () => location.reload() };
    if (kind === "sign_in" && error.signInUrl) action = { label: "Sign in", run: () => { global.top.location.href = error.signInUrl; } };
    if (kind === "confirmation" && error.pendingAction && error.pendingAction.human_link) {
      action = { label: "Open approval", run: () => global.open(error.pendingAction.human_link, "_blank", "noopener") };
    }
    return banner((error && error.message) || PLAIN.server, { tone: kind === "confirmation" || kind === "sign_in" ? "warn" : "danger", action });
  }

  /* table(columns, rows): the plain-data view. column: { key, label, align: "right", format(value, row), render(row) → Node } */
  function table(columns, rows, { onRow, label } = {}) {
    const body = h("tbody", null, rows.map((row) => {
      const tr = h("tr", onRow ? { tabindex: "0", onClick: () => onRow(row), onKeydown: (e) => { if (e.key === "Enter") onRow(row); } } : null,
        columns.map((col) => {
          const content = col.render ? col.render(row) : col.format ? col.format(row[col.key], row) : row[col.key] ?? "—";
          return h("td", { class: col.align === "right" ? "ek-right" : null }, content);
        }));
      return tr;
    }));
    return h("div", { class: "ek-table-wrap", role: "region", "aria-label": label || null, tabindex: "0" },
      h("table", { class: "ek-table" },
        h("thead", null, h("tr", null, columns.map((col) => h("th", { scope: "col", class: col.align === "right" ? "ek-right" : null }, col.label)))),
        body));
  }

  /* tooltip(host): one floating readout per chart. show(title, [{ color, value, name }], x, y) in host coordinates. */
  function tooltip(host) {
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    const node = h("div", { class: "ek-tip", hidden: true, role: "presentation" });
    host.append(node);
    return {
      show(title, rows, x, y) {
        node.replaceChildren(
          title ? h("div", { class: "ek-tip-title" }, title) : null,
          ...rows.map((row) => h("div", { class: "ek-tip-row" },
            row.color ? h("i", { style: { "--ek-swatch": row.color } }) : null, h("b", null, row.value), h("span", null, row.name || ""))).filter(Boolean));
        node.hidden = false;
        const width = node.offsetWidth, height = node.offsetHeight;
        const left = Math.min(Math.max(4, x + 14), Math.max(4, host.clientWidth - width - 4));
        const top = y - height - 12 < 0 ? y + 16 : y - height - 12;
        node.style.left = left + "px"; node.style.top = top + "px";
      },
      hide() { node.hidden = true; },
    };
  }

  function legend(items) {
    return h("div", { class: "ek-legend" }, items.map((item) =>
      h("span", null, h("i", { class: "ek-swatch" + (item.line ? " ek-swatch--line" : ""), style: { "--ek-swatch": item.color } }), item.label)));
  }

  /* stats([{ label, value, note, alert, delta: { text, direction: "good"|"bad"|"flat", up }, onClick, pressed }])
     A tile with onClick is a filter: it is a button, and pressed marks it as the active one. */
  function stats(items) {
    return h("div", { class: "ek-stats" }, items.map((item) => h(item.onClick ? "button" : "div",
      { class: "ek-stat", type: item.onClick ? "button" : null, "aria-pressed": item.onClick ? String(!!item.pressed) : null, onClick: item.onClick || null },
      h("div", { class: "ek-stat-label" }, item.label),
      h("div", { class: "ek-stat-value" }, item.value),
      item.delta || item.note ? h("div", { class: "ek-stat-note" + (item.alert ? " ek-stat-note--alert" : "") },
        item.alert ? icon("alert") : null,
        item.delta ? h("span", { class: "ek-delta ek-delta--" + (item.delta.direction || "flat") },
          item.delta.direction === "flat" ? null : icon(item.delta.up ? "up" : "down"), item.delta.text) : null,
        item.delta && item.note ? " " : null, item.note || null) : null)));
  }

  /* shell: the page frame every app shares. Header with title, view switcher and actions; a main area below.
     shell({ mount, title, subtitle, views: [{ id, label, icon }], view, onView, actions: [Node] }) */
  function shell({ mount: target, title, subtitle, views, view, onView, actions } = {}) {
    const root = mount(target || document.body);
    const sync = h("span", { class: "ek-sync", role: "status" });
    const main = h("main", { class: "ek-main" });
    let current = view || (views && views[0] && views[0].id);
    const seg = views && views.length > 1 ? h("div", { class: "ek-seg", role: "group", "aria-label": "View" },
      views.map((v) => h("button", { type: "button", "data-view": v.id, "aria-pressed": String(v.id === current),
        onClick: () => api.setView(v.id) }, v.icon ? icon(v.icon) : null, v.label))) : null;
    const themeButton = button("", { icon: theme.mode() === "dark" ? "sun" : "moon", kind: "quiet", title: "Switch between light and dark",
      onClick: () => theme.toggle() });
    theme.onChange((mode) => themeButton.replaceChildren(icon(mode === "dark" ? "sun" : "moon")));
    const header = h("header", { class: "ek-header" },
      h("div", { class: "ek-title" }, h("h1", null, title || document.title), subtitle ? h("p", null, subtitle) : null),
      seg, h("div", { class: "ek-header-actions" }, sync, actions || null, themeButton));
    const app = h("div", { class: "ek-app" }, header, main);
    root.replaceChildren(app);
    if (title && !document.title) document.title = title;
    const api = {
      root: app, header, main,
      view: () => current,
      setView(id) {
        current = id;
        if (seg) for (const b of seg.children) b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === id));
        if (onView) onView(id);
      },
      /* setSync("Updated 2 minutes ago") — say when the data on screen was read. */
      setSync(text) { sync.textContent = text || ""; },
      busy(on) { main.classList.toggle("ek-loading", !!on); },
    };
    return api;
  }

  /* ---------- Charts ---------- */

  function chartTheme() {
    const t = theme.token;
    const axis = {
      axisLine: { lineStyle: { color: t("axis") } },
      axisTick: { show: false },
      axisLabel: { color: t("muted"), fontSize: 12 },
      splitLine: { lineStyle: { color: t("grid"), type: "solid" } },
      nameTextStyle: { color: t("muted") },
    };
    return {
      color: theme.series(),
      backgroundColor: "transparent",
      textStyle: { fontFamily: t("font"), color: t("ink") },
      title: { textStyle: { color: t("ink"), fontWeight: 650, fontSize: 15 }, subtextStyle: { color: t("muted") } },
      legend: { textStyle: { color: t("muted"), fontSize: 13 }, icon: "roundRect", itemWidth: 10, itemHeight: 10, itemGap: 14 },
      tooltip: {
        backgroundColor: t("surface"), borderColor: t("line"), borderWidth: 1, padding: [8, 10],
        textStyle: { color: t("ink"), fontSize: 13, fontFamily: t("font") },
        extraCssText: "border-radius:10px;box-shadow:" + t("lift") + ";",
        axisPointer: { lineStyle: { color: t("axis"), type: "solid" }, crossStyle: { color: t("axis") } },
      },
      categoryAxis: { ...axis, splitLine: { show: false } },
      valueAxis: { ...axis, axisLine: { show: false } },
      timeAxis: { ...axis, splitLine: { show: false } },
      logAxis: axis,
      line: { lineStyle: { width: 2 }, symbol: "circle", symbolSize: 8, showSymbol: false, smooth: false },
      bar: { barMaxWidth: 24, itemStyle: { borderRadius: [4, 4, 0, 0] } },
      grid: { left: 8, right: 16, top: 24, bottom: 8, containLabel: true },
    };
  }

  /* chart(target, build, { onInit }): an Apache ECharts chart wearing the kit's theme. build() returns the ECharts
     option and runs again whenever the theme changes, so colors read from tokens stay right in light and dark.
     onInit(instance) runs after every (re)creation, the place to bind chart events.
     Returns { chart, update(build), dispose() }. */
  function chart(target, build, { onInit } = {}) {
    const host = mount(target);
    host.classList.add("ek-chart");
    if (!global.echarts) {
      host.replaceChildren(banner("The chart library is missing. Add kit/echarts.min.js to this app.", { tone: "danger" }));
      return { chart: null, update() {}, dispose() {} };
    }
    let instance = null, current = build;
    const base = () => {
      const reduce = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
      return { animation: !reduce, animationDuration: 420, animationDurationUpdate: 240, aria: { enabled: true } };
    };
    const render = () => {
      if (instance) instance.dispose();
      instance = global.echarts.init(host, chartTheme(), { renderer: "svg" });
      instance.setOption({ ...base(), ...current() });
      if (onInit) onInit(instance);
    };
    render();
    const stop = theme.onChange(render);
    const observer = new ResizeObserver(() => { if (instance) instance.resize(); });
    observer.observe(host);
    return {
      get chart() { return instance; },
      update(next) { if (next) current = next; if (instance) instance.setOption({ ...base(), ...current() }, true); },
      dispose() { stop(); observer.disconnect(); if (instance) instance.dispose(); instance = null; },
    };
  }

  Object.assign(Ekaya, {
    h, svg, icon, mount, fmt, toDate, isoDay, daysBetween, avatar, tintFor,
    EkayaError, connect, theme, chart,
    ui: { button, toast, dialog, drawer, confirm, form, empty, banner, failed, table, tooltip, legend, stats, shell },
  });
})(window);
