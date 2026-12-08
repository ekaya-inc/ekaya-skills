// A minimal driver for headless Chrome over the DevTools protocol, with no dependencies.
// It exists so the README's screenshots and the interaction tests are produced from the real example apps.
// Set CHROME to a Chrome or Chromium binary if it is not in the usual place.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CANDIDATES = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].filter(Boolean);

export function findChrome() { return CANDIDATES.find((path) => existsSync(path)) || null; }

export async function launch() {
  const binary = findChrome();
  if (!binary) throw new Error("Chrome not found. Set CHROME to its path.");
  const profile = mkdtempSync(join(process.env.TMPDIR || tmpdir(), "ekaya-shoot-"));
  const chrome = spawn(binary, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run",
    "--no-default-browser-check", "--disable-extensions", "--hide-scrollbars", "--force-color-profile=srgb", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const endpoint = await new Promise((resolve, reject) => {
    let buffer = "";
    const timer = setTimeout(() => reject(new Error("Chrome did not start")), 15000);
    chrome.stderr.on("data", (chunk) => {
      buffer += chunk;
      const match = /DevTools listening on (ws:\/\/\S+)/.exec(buffer);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
    chrome.on("exit", () => reject(new Error("Chrome exited: " + buffer.slice(-400))));
  });
  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let nextId = 1;
  const pending = new Map(), listeners = new Set();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id); pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message)); else resolve(message.result);
    } else listeners.forEach((fn) => fn(message));
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = nextId++; pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

  async function page({ width = 1280, height = 800, scale = 2, dark = false, touch = false } = {}) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const errors = [];
    listeners.add((message) => {
      if (message.sessionId !== sessionId) return;
      if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
      if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") errors.push(message.params.args.map((a) => a.value ?? a.description).join(" "));
    });
    await call("Page.enable"); await call("Runtime.enable");
    // Report anything the page's Content-Security-Policy blocks as a page error.
    await call("Page.addScriptToEvaluateOnNewDocument", { source: "document.addEventListener('securitypolicyviolation', (e) => console.error('Blocked by the page policy: ' + e.violatedDirective + ' ' + (e.blockedURI || 'inline')));" });
    await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: touch });
    if (touch) await call("Emulation.setTouchEmulationEnabled", { enabled: true });
    await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: "reduce" }] });
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const evaluate = async (expression) => {
      const { result, exceptionDetails } = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    };
    return {
      errors, evaluate, sleep, call,
      async goto(url, { settle = 600 } = {}) {
        const loaded = new Promise((resolve) => { const fn = (m) => { if (m.sessionId === sessionId && m.method === "Page.loadEventFired") { listeners.delete(fn); resolve(); } }; listeners.add(fn); });
        await call("Page.navigate", { url }); await loaded;
        await evaluate("document.fonts.ready.then(() => true)");
        await sleep(settle);
      },
      /** Wait until a JS expression is truthy. */
      async until(expression, timeout = 8000) {
        const start = Date.now();
        while (Date.now() - start < timeout) { if (await evaluate(expression)) return; await sleep(60); }
        throw new Error("timed out waiting for: " + expression);
      },
      async screenshot({ fullPage = false } = {}) {
        let clip;
        if (fullPage) {
          const size = await evaluate("({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight })");
          clip = { x: 0, y: 0, width: Math.max(width, size.w), height: size.h, scale: 1 };
        }
        const { data } = await call("Page.captureScreenshot", { format: "png", clip, captureBeyondViewport: fullPage });
        return Buffer.from(data, "base64");
      },
      /** Centre of the first element matching a selector, in viewport coordinates. */
      async centre(selector) {
        const box = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
        if (!box) throw new Error("no element matches " + selector);
        return box;
      },
      async mouse(type, x, y, extra = {}) { await call("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" && !extra.buttons ? "none" : "left", buttons: extra.buttons ?? (type === "mousePressed" ? 1 : 0), clickCount: type === "mouseMoved" ? 0 : 1, ...extra }); },
      async click(selector) { const { x, y } = await this.centre(selector); await this.mouse("mousePressed", x, y); await this.mouse("mouseReleased", x, y); },
      /** Drag from one point to another in steps; onStep(i) runs after each step (used to capture frames). */
      async drag(from, to, { steps = 12, onStep } = {}) {
        await this.mouse("mouseMoved", from.x, from.y);
        await this.mouse("mousePressed", from.x, from.y);
        for (let i = 1; i <= steps; i++) {
          const t = i / steps, ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
          await this.mouse("mouseMoved", from.x + (to.x - from.x) * ease, from.y + (to.y - from.y) * ease, { buttons: 1, button: "left" });
          await sleep(30);
          if (onStep) await onStep(i);
        }
        await this.mouse("mouseReleased", to.x, to.y);
      },
      async close() { await send("Target.closeTarget", { targetId }); },
    };
  }

  return {
    page,
    async close() {
      try { await send("Browser.close"); } catch { /* already gone */ }
      chrome.kill();
      await new Promise((resolve) => setTimeout(resolve, 200));
      try { rmSync(profile, { recursive: true, force: true }); } catch { /* best effort */ }
    },
  };
}
