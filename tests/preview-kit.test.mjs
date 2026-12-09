import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { request } from "node:http";
import { KIT_BASE } from "../scripts/build-kit.mjs";
import { csp } from "../scripts/lib/page-policy.mjs";
import { PROJECT_ID, serve } from "../scripts/preview.mjs";

function fetchPath(port, path, method = "GET") {
  return new Promise((resolve, reject) => {
    // Pass the path as-is so the client does not normalize dot segments or backslashes.
    const req = request({ host: "127.0.0.1", port, path, method, agent: false, signal: AbortSignal.timeout(60_000) }, async (res) => {
      try {
        const chunks = [];
        for await (const chunk of res) chunks.push(chunk);
        resolve({ status: res.statusCode, headers: res.headers, bytes: Buffer.concat(chunks) });
      } catch (error) { reject(error); }
    });
    req.on("error", reject);
    req.end();
  });
}

const example = {
  base: `/projects/${PROJECT_ID}/apps/investor-pipeline/`,
  requests: [],
  page: () => "<p>Investor pipeline</p>",
  policy: csp([]),
};

for (const [label, prefix] of [["host root", "/"], ["app root", example.base]]) {
  test(`preview kit: ${label}`, async (t) => {
    const server = await serve(example, 0);
    t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
    const { port } = server.address();
    const file = `${KIT_BASE}ekaya-kit.css`;

    await t.test("GET serves the kit bytes with no-store", async () => {
      const result = await fetchPath(port, `${prefix}${file}?query=%2F../`);
      assert.equal(result.status, 200);
      assert.equal(result.headers["cache-control"], "no-store");
      assert.deepEqual(result.bytes, readFileSync(new URL("../kit/ekaya-kit.css", import.meta.url)));
    });
    for (const [name, type] of [
      ["ekaya-kit.css", "text/css; charset=utf-8"],
      ["vendor/echarts.min.js", "text/javascript; charset=utf-8"],
      ["fonts/atkinson-hyperlegible-next-latin.woff2", "font/woff2"],
    ]) {
      await t.test(`GET ${name} serves the kit bytes with the type a nosniff page needs`, async () => {
        const result = await fetchPath(port, `${prefix}${KIT_BASE}${name}`);
        assert.equal(result.status, 200);
        assert.deepEqual(result.bytes, readFileSync(new URL(`../kit/${name}`, import.meta.url)));
        assert.equal(result.headers["content-type"], type);
        assert.equal(result.headers["x-content-type-options"], "nosniff");
      });
    }
    await t.test("HEAD serves no body", async () => {
      const result = await fetchPath(port, prefix + file, "HEAD");
      assert.equal(result.status, 200);
      assert.equal(result.bytes.length, 0);
    });
    for (const [label, path, method] of [
      ["unknown version", "_ekaya/kit/9.9.9/ekaya-kit.css"],
      ["missing file", `${KIT_BASE}missing.css`],
      ["Engine kit license", `${KIT_BASE}LICENSE`],
      ["Engine kit readme", `${KIT_BASE}README.md`],
      ["unsupported method", file, "POST"],
      ["dot segment", `${KIT_BASE}./ekaya-kit.css`],
      ["parent segment", `${KIT_BASE}src/../ekaya-kit.css`],
      ["encoded dot segment", `${KIT_BASE}%2E/ekaya-kit.css`],
      ["partly encoded parent segment", `${KIT_BASE}src/.%2e/ekaya-kit.css`],
      ["dot segment before the kit route", `other/../${file}`],
      ["parent segments that leave the kit route", `${KIT_BASE}../../../index.html`],
      ["backslash", `${KIT_BASE}src\\core.js`],
      ["encoded slash", `${KIT_BASE}src%2Fcore.js`],
      ["encoded backslash", `${KIT_BASE}src%5ccore.js`],
    ]) {
      await t.test(`${label} returns 404`, async () => {
        assert.equal((await fetchPath(port, prefix + path, method)).status, 404);
      });
    }
  });
}
