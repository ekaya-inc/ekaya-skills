/*! Ekaya Kit 0.1.0 (js) | Apache-2.0 | https://github.com/ekaya-inc/ekaya-skills
    Built from kit/src by scripts/build-kit.mjs. Edit the sources, not this file. */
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
