// The preview also serves an app's own files (its scripts, styles, data). These tests keep that route inside the
// app's folder: a neighbour folder of the same prefix, an escaped encoded slash or backslash, and an undecodable
// path must all answer 404, while the app's real files — including a nested one and one with a space in its name —
// are served byte for byte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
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

test("preview app files: an app's own files stay inside its folder", async (t) => {
  const scratch = mkdtempSync(join(tmpdir(), "ekaya-preview-app-"));
  t.after(() => rmSync(scratch, { recursive: true, force: true }));
  const example = {
    base: `/projects/${PROJECT_ID}/apps/acme/`,
    dir: join(scratch, "acme"),
    requests: [],
    page: () => "<p>Acme</p>",
    fillIds: (text) => text,
    policy: csp([]),
  };
  mkdirSync(join(example.dir, "data"), { recursive: true });
  mkdirSync(join(scratch, "acme-backup"), { recursive: true });
  writeFileSync(join(example.dir, "app.css"), "h1 { color: rebeccapurple; }\n");
  writeFileSync(join(example.dir, "data/rows.json"), '{"rows":[{"n":1}]}\n');
  writeFileSync(join(example.dir, "my notes.txt"), "notes whose name has a space\n");
  writeFileSync(join(example.dir, "back\\slash.txt"), "a name with a backslash\n");
  writeFileSync(join(scratch, "acme-backup/secret.txt"), "a file that is not the app's\n");

  const server = await serve(example, 0);
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const { port } = server.address();

  for (const [path, name] of [["app.css", "app.css"], ["data/rows.json", "data/rows.json"], ["my%20notes.txt", "my notes.txt"]]) {
    await t.test(`GET ${path} serves the app's own bytes`, async () => {
      const result = await fetchPath(port, `${example.base}${path}`);
      assert.equal(result.status, 200);
      assert.deepEqual(result.bytes, readFileSync(join(example.dir, name)));
    });
  }

  for (const [label, path] of [
    ["encoded parent segment and encoded slash", "%2e%2e%2facme-backup%2fsecret.txt"],
    ["parent segment and encoded slash", "..%2facme-backup%2fsecret.txt"],
    ["encoded backslash in a file name the folder holds", "back%5cslash.txt"],
    ["encoded slash that escapes afterwards", "data%2f..%2f..%2facme-backup%2fsecret.txt"],
    ["undecodable escape", "%zz"],
    ["encoded dot segments with plain slashes", "data/%2e%2e/%2e%2e/acme-backup/secret.txt"],
  ]) {
    await t.test(`${label} returns 404`, async () => {
      assert.equal((await fetchPath(port, `${example.base}${path}`)).status, 404);
    });
  }

  await t.test("a path whose dot segment the URL parser resolves leaves the app", async () => {
    assert.equal((await fetchPath(port, `/projects/${PROJECT_ID}/apps/acme/../acme-backup/secret.txt`)).status, 404);
  });
});
