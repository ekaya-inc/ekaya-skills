// Local preview of an example app, with no Ekaya account: serves the page and the kit at the same kind of address
// Ekaya serves a Hosted App at, and answers the two calls an app makes (catalog and execute) by running the
// skill's own Requests against a local PostgreSQL.
//   node scripts/preview.mjs examples/investor-pipeline [--port 4173]
// PostgreSQL comes from the standard PG* environment variables. Each run rebuilds the example's schema from the
// skill's schema.sql, then the example's seed.sql, then its loader module (example.json "load"), in a schema of
// its own that is dropped and recreated.
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join, normalize, extname, resolve, sep } from "node:path";
import { statements, fill, psql, loadRequests, execute } from "./lib/sql.mjs";
import { KIT_BASE, KIT_PREFIX } from "./build-kit.mjs";
import { loadKit } from "./lib/kit.mjs";
import { csp } from "./lib/page-policy.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
/** Where a pattern skill keeps its schema.sql, requests.json and index.html. */
export function skillAssets(skill) {
  for (const base of [join(root, "plugins", "ekaya", "skills"), join(root, "skills")]) {
    if (existsSync(join(base, skill, "assets"))) return join(base, skill, "assets");
  }
  throw new Error(`no skill named ${skill}`);
}
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".woff2": "font/woff2", ".txt": "text/plain", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };
export const PROJECT_ID = "00000000-0000-4000-8000-00000000e4a7";

/** A stable UUID per (example, request key), so screenshots and tests do not change between runs. */
export function requestId(example, key) {
  const hex = createHash("sha256").update(`${example}:${key}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** Build an example's schema. A suffix gives a caller its own copy, so test files running side by side never
    rebuild a schema another is reading. */
export function prepare(exampleDir, { suffix = "" } = {}) {
  const dir = resolve(exampleDir);
  // example.json names the skill whose schema.sql and requests.json the example uses. Without it, both files are
  // read from the example's own folder, which is how a build that used no skill is previewed.
  const config = existsSync(join(dir, "example.json")) ? JSON.parse(readFileSync(join(dir, "example.json"), "utf8")) : {};
  const name = dir.split("/").pop();
  const schema = "preview_" + name.replace(/[^a-z0-9]+/g, "_") + (suffix ? "_" + suffix.replace(/[^a-z0-9]+/g, "_") : "");
  const assets = config.skill ? skillAssets(config.skill) : dir;
  const ddl = statements(readFileSync(join(assets, "schema.sql"), "utf8"));
  const seed = existsSync(join(dir, "seed.sql")) ? statements(fill(readFileSync(join(dir, "seed.sql"), "utf8"), config.tokens || {})) : [];
  psql(`DROP SCHEMA IF EXISTS ${schema} CASCADE;\nCREATE SCHEMA ${schema};`);
  psql([...ddl, ...seed].join(";\n") + ";", { searchPath: schema });
  if (config.load) {
    const loaded = spawnSync(process.execPath, [join(root, "scripts/lib/load-example.mjs"), dir, schema, assets], { encoding: "utf8", env: process.env });
    if (loaded.status !== 0) throw new Error(`${config.load} failed: ${loaded.stderr.trim()}`);
  }
  const requests = loadRequests(join(assets, "requests.json"), config.tokens || {}).map((r) => ({ ...r, id: requestId(name, r.key) }));
  // The example's own index.html wins; otherwise the page is the skill's template, the same file an assistant copies.
  const pagePath = existsSync(join(dir, "index.html")) ? join(dir, "index.html") : join(assets, "index.html");
  // {{project_id}} and {{request:<key>}} stand for the ids an app gets once it is built, and {{kit}} for where the
  // kit sits in the app; fill them in any page or script.
  const fillIds = (text) => text
    .replaceAll("{{project_id}}", PROJECT_ID)
    .replaceAll("{{kit}}", KIT_BASE)
    .replace(/\{\{request:([A-Za-z_]+)\}\}/g, (_, key) => { const r = requests.find((x) => x.key === key); if (!r) throw new Error(`the app names an unknown request: ${key}`); return r.id; });
  const page = () => fillIds(readFileSync(pagePath, "utf8"));
  // The page policy is Ekaya's, with the origins the example declares in example.json "external_hosts".
  const policy = csp(config.external_hosts ?? []);
  return { dir, name, schema, requests, page, fillIds, policy, base: `/projects/${PROJECT_ID}/apps/${name}/` };
}

export function serve(example, port = 4173) {
  const kit = loadKit();
  const byId = new Map(example.requests.map((r) => [r.id, r]));
  const send = (res, status, body, type = "application/json") => { res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", "Content-Security-Policy": example.policy, "X-Content-Type-Options": "nosniff" }); res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
  const appPathFor = (path) => path.startsWith(example.base) ? path.slice(example.base.length) : null;
  const kitPathFor = (path) => {
    const relative = appPathFor(path) ?? path.slice(1);
    return relative.startsWith(KIT_PREFIX) ? relative : null;
  };
  const server = createServer((req, res) => {
    try {
      const rawPath = req.url.split(/[?#]/, 1)[0].replace(/^https?:\/\/[^/\\]*/i, "");
      const pathWithSlashes = rawPath.replace(/\\|%2f|%5c/gi, "/");
      const url = new URL(req.url, "http://localhost");
      // Reserve the kit route before and after URL normalization, which can move a path into or out of it.
      const kitPath = kitPathFor(pathWithSlashes) ?? kitPathFor(url.pathname);
      if (kitPath !== null) {
        const hasDotSegment = /(?:^|\/)(?:\.|%2e){1,2}(?=\/|$)/i.test(rawPath);
        if (pathWithSlashes !== rawPath || hasDotSegment || (req.method !== "GET" && req.method !== "HEAD")) {
          return send(res, 404, "Not found", "text/plain");
        }
        const file = kitPath.slice(KIT_BASE.length);
        const bytes = kitPath.startsWith(KIT_BASE) && kit.get(file);
        if (!bytes) return send(res, 404, "Not found", "text/plain");
        return send(res, 200, bytes, TYPES[extname(file)] || "application/octet-stream");
      }
      const api = /^\/api\/data\/v1\/projects\/[^/]+\/(catalog|requests\/([^/]+)\/execute)$/.exec(url.pathname);
      if (api && api[1] === "catalog") return send(res, 200, { requests: example.requests.map((r) => ({ id: r.id, name: r.name, kind: r.effect === "read" ? "query" : "action" })) });
      if (api && req.method === "POST") {
        const request = byId.get(api[2]);
        if (!request) return send(res, 404, { error: "not_found", message: "No such Request." });
        let raw = "";
        req.on("data", (chunk) => { raw += chunk; });
        req.on("end", () => {
          try {
            const { parameters = {} } = raw ? JSON.parse(raw) : {};
            const result = execute(request, parameters, { searchPath: example.schema });
            send(res, 200, { ...result, execution_id: createHash("sha256").update(raw + Date.now()).digest("hex").slice(0, 32) });
          } catch (error) { send(res, 400, { error: "invalid_request", message: String(error.message || error).split("\n")[0] }); }
        });
        return;
      }
      const appPath = appPathFor(url.pathname);
      // The app lives at /projects/{project}/apps/{name}/, as on Ekaya, so relative links and the kit's
      // project lookup behave the same; the bare root redirects there.
      if (url.pathname === "/" || url.pathname === "/index.html") { res.writeHead(302, { Location: example.base }); return res.end(); }
      if (appPath === null) return send(res, 404, "Not found", "text/plain");
      if (appPath === "" || appPath === "index.html") return send(res, 200, example.page(), TYPES[".html"]);
      // An app's own file, from its folder only. Reserve encoded slashes the way the kit route does, so a path that
      // the URL parser cannot see through cannot escape here; a decoded dot segment is refused outright; and the
      // folder test needs the separator, so a sibling folder whose name starts with this app's name stays out.
      if (/%2f|%5c/i.test(appPath)) return send(res, 404, "Not found", "text/plain");
      let requested;
      try {
        requested = decodeURIComponent(appPath);
      } catch { // A malformed escape is a bad request for a file, not a server error.
        return send(res, 404, "Not found", "text/plain");
      }
      const segments = requested.split("/");
      if (segments.some((segment) => segment === "." || segment === "..")) return send(res, 404, "Not found", "text/plain");
      const path = normalize(join(example.dir, requested));
      if (!path.startsWith(example.dir + sep) || !existsSync(path) || !statSync(path).isFile()) return send(res, 404, "Not found", "text/plain");
      const own = [".html", ".js"].includes(extname(path));
      send(res, 200, own ? example.fillIds(readFileSync(path, "utf8")) : readFileSync(path), TYPES[extname(path)] || "application/octet-stream");
    } catch (error) { send(res, 500, { error: "server_error", message: String(error.message || error) }); }
  });
  return new Promise((ready) => server.listen(port, "127.0.0.1", () => ready(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) { console.error("usage: node scripts/preview.mjs examples/<name> [--port 4173]"); process.exit(2); }
  const at = process.argv.indexOf("--port");
  const port = at > 0 ? Number(process.argv[at + 1]) : 4173;
  const example = prepare(dir);
  await serve(example, port);
  console.log(`${example.name}: http://127.0.0.1:${port}${example.base}  (schema ${example.schema}, ${example.requests.length} Requests)`);
}
