// Every pattern's tables and Requests keep Ekaya's platform rules, so an assistant can create them as they are.
// These checks read the files; the pattern tests run the SQL.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { statements } from "../scripts/lib/sql.mjs";

const root = new URL("..", import.meta.url).pathname;
const base = join(root, "plugins/ekaya/skills");
const patterns = readdirSync(base).filter((name) => existsSync(join(base, name, "assets/requests.json")));
const TYPES = new Set(["string", "integer", "decimal", "uuid", "date", "timestamp", "timestamptz", "boolean", "string[]", "integer[]", "timestamp[]", "timestamptz[]", "json"]);
const strip = (sql) => sql.replace(/'(?:[^']|'')*'/g, "''").replace(/--[^\n]*/g, "");

for (const name of patterns) {
  const file = JSON.parse(readFileSync(join(base, name, "assets/requests.json"), "utf8"));
  const ddl = statements(readFileSync(join(base, name, "assets/schema.sql"), "utf8"));

  test(`${name}: schema.sql is accepted by Ekaya's migration rules`, () => {
    const tables = ddl.map((s) => /^CREATE TABLE (\w+)/i.exec(s)).filter(Boolean).map((m) => m[1]);
    assert.ok(tables.length >= 1);
    const prefix = tables[0].split("_")[0] + "_";
    for (const table of tables) assert.ok(table.startsWith(prefix), `${table} carries the pattern's prefix ${prefix}`);
    for (const statement of ddl) {
      assert.match(statement, /^CREATE (TABLE|INDEX|UNIQUE INDEX|VIEW|FUNCTION|TRIGGER|OR REPLACE FUNCTION|OR REPLACE VIEW) /i, `allowed statement: ${statement.slice(0, 60)}`);
      assert.doesNotMatch(statement, /CREATE TYPE|MATERIALIZED|CREATE EXTENSION/i);
    }
  });

  test(`${name}: every Request is one statement that keeps the platform's rules`, () => {
    assert.ok(file.requests.length >= 1);
    const keys = new Set();
    for (const request of file.requests) {
      const where = `${name}/${request.key}`;
      assert.ok(!keys.has(request.key), `${where}: keys are unique`); keys.add(request.key);
      assert.ok(request.name && request.description, `${where}: has a name and a description`);
      assert.ok(["read", "write"].includes(request.effect));
      const sql = strip(request.sql);
      assert.doesNotMatch(sql, /;/, `${where}: one statement`);
      assert.doesNotMatch(sql, /\b(BEGIN|COMMIT|ROLLBACK|EXECUTE|WITH\s+RECURSIVE)\b/i, `${where}: no transaction control, dynamic SQL or recursion`);
      const used = new Set([...request.sql.matchAll(/\{\{([a-z_]+)\}\}/g)].map((m) => m[1]));
      const declared = new Set((request.parameters || []).map((p) => p.name));
      assert.deepEqual([...used].sort(), [...declared].sort(), `${where}: parameters used and declared agree`);
      for (const p of request.parameters || []) {
        assert.ok(TYPES.has(p.type), `${where}: ${p.name} has a known type`);
        if (p.type === "json") assert.ok(p.schema, `${where}: json parameter ${p.name} has a schema`);
      }
      for (const token of request.sql.matchAll(/\[\[([a-z_]+)\]\]/g)) assert.ok(file.tokens[token[1]], `${where}: [[${token[1]}]] is described in tokens`);
      if (request.effect === "write") {
        assert.ok(Number.isInteger(request.max_affected_rows) && request.max_affected_rows > 0, `${where}: a write has a cap`);
        assert.doesNotMatch(sql, /^\s*WITH\b/i, `${where}: a write does not start with WITH`);
        assert.match(sql, /^\s*(INSERT|UPDATE|DELETE)\b/i);
        if (/^\s*(UPDATE|DELETE)\b/i.test(sql)) assert.match(sql, /\bWHERE\b/i, `${where}: an update names its rows`);
      } else {
        assert.equal(request.max_affected_rows, undefined);
        assert.match(sql, /^\s*(SELECT|WITH)\b/i);
      }
      assert.ok(Object.keys(file.tokens).some((t) => request.sql.includes(`[[${t}]]`)), `${where}: scoped to one instance by a [[token]]`);
    }
  });
}
