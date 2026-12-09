import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildPagePolicy, csp, validAppOrigin } from "../scripts/lib/page-policy.mjs";

const published = JSON.parse(readFileSync(new URL(
  "../vendor/ekaya-recipes/v1/hosted-app-page-policy.json", import.meta.url,
)));

test("page policy: the preview CSP without hosts is unchanged", () => {
  assert.equal(csp(), "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; " +
    "script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
    "font-src 'self' data:; connect-src 'self'; media-src 'self'; worker-src 'self' blob:");
});

test("page policy: declared origins join only the directives Engine marks for them", () => {
  const host = "https://cdn.example.com";
  const expected = published.directives.map(({ name, fixed_sources, external_hosts }) =>
    [name, ...fixed_sources, ...(external_hosts ? [host] : [])].join(" "));
  assert.deepEqual(csp([host]).split("; "), expected);
});

test("page policy: only bare HTTPS or loopback HTTP origins count", () => {
  for (const origin of [
    "https://cdn.example.com", "https://a.example.com:8443", "http://localhost:3000", "http://127.0.0.1:8080",
    "http://[::1]", "https://[2001:db8::1]",
  ]) {
    assert.ok(validAppOrigin(origin), origin);
  }
  for (const origin of [
    "https://cdn.example.com/", "https://cdn.example.com/lib.js", "http://cdn.example.com", "*.example.com",
    "https://*.example.com", "https://user@example.com", "https://example.com:", "https://example.com:70000",
    "https://ex ample.com", "'unsafe-eval'", "data:", "https://example.com?x=1", null,
  ]) {
    assert.ok(!validAppOrigin(origin), origin);
  }
});

test("page policy: repetitions and invalid entries consume no slots", () => {
  const many = Array.from({ length: 65 }, (_, i) => `https://h${i}.example.com`);
  const atLimit = many.slice(0, 64);
  assert.notEqual(csp(atLimit), csp());
  assert.equal(csp([...atLimit, "nonsense", atLimit[0]]), csp(atLimit));
  assert.equal(csp(many), csp());
});

test("page policy: malformed declarations grant no origins", () => {
  const origin = "https://a.example.com";
  for (const declaration of [null, {}, origin, [origin, 0], new Set([origin])]) {
    assert.equal(csp(declaration), csp());
  }
});

test("page policy: the builder takes directive order, sources, and the cap from the contract", () => {
  const policy = buildPagePolicy({
    ...published,
    directives: [
      { name: "connect-src", fixed_sources: ["'self'"], external_hosts: true },
      { name: "img-src", fixed_sources: ["data:", "blob:"], external_hosts: false },
    ],
    external_hosts: { ...published.external_hosts, max_unique_origins: 1 },
  });
  assert.equal(policy(["https://a.example.com"]), "connect-src 'self' https://a.example.com; img-src data: blob:");
  assert.equal(policy(["https://a.example.com", "https://b.example.com"]), "connect-src 'self'; img-src data: blob:");
});

test("page policy: unsupported versions and host-rule flags fail loudly", () => {
  assert.throws(() => buildPagePolicy({ ...published, format_version: 2 }), /format_version/);
  for (const key of [
    "origins_only", "https", "http_only_on_loopback", "invalid_entries_contribute_nothing", "repeats_do_not_count",
  ]) {
    const external_hosts = { ...published.external_hosts, [key]: false };
    assert.throws(() => buildPagePolicy({ ...published, external_hosts }), new RegExp(key));
  }
});

test("page policy: directives must be a non-empty array", () => {
  for (const directives of [undefined, {}, []]) {
    assert.throws(() => buildPagePolicy({ ...published, directives }), /directives/);
  }
});

test("page policy: directive names must be non-empty strings", () => {
  for (const fields of [{}, { name: "" }, { name: 0 }]) {
    const directives = [{ fixed_sources: ["'self'"], external_hosts: false, ...fields }];
    assert.throws(() => buildPagePolicy({ ...published, directives }), /\.name/);
  }
});

test("page policy: fixed_sources must be an array of non-empty strings", () => {
  for (const fixed_sources of [undefined, "'self'", [""], [0], Array(1)]) {
    const directives = [{ ...published.directives[0], fixed_sources }];
    assert.throws(() => buildPagePolicy({ ...published, directives }), /\.fixed_sources/);
  }
});
