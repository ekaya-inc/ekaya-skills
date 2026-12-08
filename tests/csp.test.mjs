// The preview must serve the page policy Ekaya serves, so a page that works here works there. The policy is built
// the way Gateway builds it; when a checkout of ekaya-gateway sits beside this repository (or EKAYA_GATEWAY_DIR names
// one), every directive is checked against Gateway's own source. These checks need no database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { csp, validAppOrigin } from "../scripts/lib/csp.mjs";

const root = new URL("..", import.meta.url).pathname;
const gateway = process.env.EKAYA_GATEWAY_DIR || join(root, "..", "ekaya-gateway");
const source = join(gateway, "handlers", "hosted_app_csp.go");
const directives = (policy) => policy.split("; ");

test("csp: every directive is the one Gateway writes", { skip: existsSync(source) ? false : `no Gateway checkout at ${gateway}` }, () => {
  const go = readFileSync(source, "utf8");
  for (const directive of directives(csp([]))) assert.ok(go.includes(directive), `Gateway's builder writes "${directive}"`);
});

test("csp: a declared origin joins the directives Gateway adds it to, and no others", () => {
  const host = "https://cdn.example.com";
  const policy = Object.fromEntries(directives(csp([host])).map((d) => [d.split(" ")[0], d]));
  for (const name of ["script-src", "style-src", "img-src", "font-src", "connect-src", "media-src"]) {
    assert.ok(policy[name].endsWith(" " + host), `${name} admits the declared origin`);
  }
  for (const name of ["default-src", "base-uri", "frame-ancestors", "form-action", "object-src", "worker-src"]) {
    assert.ok(!policy[name].includes(host), `${name} does not`);
  }
  assert.ok(!policy["script-src"].includes("unsafe-eval"), "eval stays blocked");
});

test("csp: only bare origins count, each once, and more than 64 falls back to none", () => {
  for (const ok of ["https://cdn.example.com", "https://a.example.com:8443", "http://localhost:3000", "http://127.0.0.1:8080", "https://[2001:db8::1]"]) {
    assert.ok(validAppOrigin(ok), ok);
  }
  for (const bad of ["https://cdn.example.com/", "https://cdn.example.com/lib.js", "http://cdn.example.com", "*.example.com",
    "https://*.example.com", "https://user@example.com", "https://example.com:", "https://example.com:70000", "https://ex ample.com",
    "'unsafe-eval'", "data:", "https://example.com?x=1"]) {
    assert.ok(!validAppOrigin(bad), bad);
  }
  assert.equal(csp(["https://a.example.com", "https://a.example.com", "nonsense"]), csp(["https://a.example.com"]));
  const many = Array.from({ length: 65 }, (_, i) => `https://h${i}.example.com`);
  assert.equal(csp(many), csp([]));
  assert.notEqual(csp(many.slice(0, 64)), csp([]));
});
