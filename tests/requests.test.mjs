// Every pattern's tables and Requests keep Ekaya's platform rules, so an assistant can create them as they are.
// These checks read the files; the pattern tests run the SQL.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, globSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { fill, statements } from "../scripts/lib/sql.mjs";

const root = new URL("..", import.meta.url).pathname;
const base = join(root, "plugins/ekaya/skills");
const patterns = readdirSync(base).filter((name) => existsSync(join(base, name, "assets/requests.json")));
const examples = globSync("examples/*/example.json", { cwd: root }).map((path) => ({
  path,
  ...JSON.parse(readFileSync(join(root, path), "utf8")),
}));
const TYPES = new Set(["string", "integer", "decimal", "uuid", "date", "timestamp", "timestamptz", "boolean", "string[]", "integer[]", "timestamp[]", "timestamptz[]", "json"]);
const strip = (sql) => sql.replace(/'(?:[^']|'')*'/g, "''").replace(/--[^\n]*/g, "");

const JSON_SCHEMA_KEYWORDS = new Set(["type", "enum", "pattern", "minItems", "maxItems", "required", "additionalProperties", "properties", "items"]);
const JSON_TYPES = {
  array: Array.isArray,
  boolean: (value) => typeof value === "boolean",
  integer: Number.isInteger,
  null: (value) => value === null,
  number: Number.isFinite,
  object: (value) => value !== null && typeof value === "object" && !Array.isArray(value),
  string: (value) => typeof value === "string",
};

// Check every part of the schema, even where a sample omits a property or has an empty array.
function checkSchema(schema, where) {
  assert.ok(JSON_TYPES.object(schema), `${where}: expected a JSON Schema object`);
  for (const keyword of Object.keys(schema)) {
    assert.ok(JSON_SCHEMA_KEYWORDS.has(keyword), `${where}: unsupported JSON Schema keyword ${keyword}`);
  }
  if (schema.type !== undefined) {
    for (const type of [schema.type].flat()) {
      assert.ok(Object.hasOwn(JSON_TYPES, type), `${where}: unsupported JSON Schema type ${type}`);
    }
  }
  for (const [key, property] of Object.entries(schema.properties ?? {})) checkSchema(property, `${where}.${key}`);
  if (schema.items !== undefined) checkSchema(schema.items, `${where}[]`);
  if (schema.additionalProperties !== undefined && schema.additionalProperties !== false) {
    checkSchema(schema.additionalProperties, `${where}.*`);
  }
}

function checkJson(value, schema, where) {
  if (schema.type !== undefined) {
    assert.ok([schema.type].flat().some((type) => JSON_TYPES[type](value)), `${where}: expected JSON type ${schema.type}`);
  }
  if (schema.enum) {
    assert.ok(schema.enum.some((choice) => isDeepStrictEqual(choice, value)), `${where}: expected a value from the schema enum`);
  }
  if (typeof value === "string" && schema.pattern !== undefined) {
    assert.match(value, new RegExp(schema.pattern), `${where}: expected pattern ${schema.pattern}`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined) assert.ok(value.length >= schema.minItems, `${where}: expected at least ${schema.minItems} items`);
    if (schema.maxItems !== undefined) assert.ok(value.length <= schema.maxItems, `${where}: expected at most ${schema.maxItems} items`);
    if (schema.items) value.forEach((item, index) => checkJson(item, schema.items, `${where}[${index}]`));
  }
  if (JSON_TYPES.object(value)) {
    for (const key of schema.required ?? []) {
      assert.ok(Object.hasOwn(value, key), `${where}: missing required property ${key}`);
    }
    const properties = schema.properties ?? {};
    for (const [key, item] of Object.entries(value)) {
      if (Object.hasOwn(properties, key)) {
        checkJson(item, properties[key], `${where}.${key}`);
      } else if (schema.additionalProperties !== undefined) {
        assert.notEqual(schema.additionalProperties, false, `${where}: unexpected property ${key}`);
        checkJson(item, schema.additionalProperties, `${where}.${key}`);
      }
    }
  }
}

function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function checkSample(value, type, schema, where) {
  const isString = typeof value === "string";
  switch (type) {
    case "uuid":
      assert.ok(isString && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value), `${where}: expected a UUID`);
      break;
    case "date":
      assert.ok(isString && isCalendarDate(value), `${where}: expected a calendar date (YYYY-MM-DD)`);
      break;
    case "timestamp":
      assert.ok(isString && /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?$/.test(value) &&
        isCalendarDate(value.slice(0, 10)), `${where}: expected a local timestamp (YYYY-MM-DDTHH:mm:ss[.fraction])`);
      break;
    case "timestamptz":
      assert.ok(isString && /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
        isCalendarDate(value.slice(0, 10)) && Number.isFinite(Date.parse(value)),
        `${where}: expected an RFC 3339 timestamp with a zone (Z or ±HH:mm)`);
      break;
    case "integer":
      assert.ok(Number.isInteger(value), `${where}: expected an integer`);
      break;
    case "decimal":
      assert.ok(Number.isFinite(value), `${where}: expected a finite number`);
      break;
    case "boolean":
      assert.equal(typeof value, "boolean", `${where}: expected a boolean`);
      break;
    case "string":
      assert.ok(isString && value.trim().length > 0, `${where}: expected a non-empty string`);
      break;
    case "json":
      checkJson(value, schema, where);
      break;
    default:
      assert.ok(type.endsWith("[]") && Array.isArray(value), `${where}: expected a ${type} array`);
      value.forEach((item, index) => checkSample(item, type.slice(0, -2), undefined, `${where}[${index}]`));
  }
}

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

  test(`${name}: required parameters have sample values and all examples and defaults are valid`, () => {
    for (const request of file.requests) {
      for (const parameter of request.parameters ?? []) {
        const where = `${name}/${request.key}/${parameter.name}`;
        if (parameter.required !== false) {
          assert.ok(parameter.example != null || parameter.default != null, `${where}: required parameter has no example or default`);
        }
        if (parameter.type === "json") checkSchema(parameter.schema, where);
        for (const field of ["example", "default"]) {
          if (!Object.hasOwn(parameter, field)) continue;
          const value = parameter[field];
          const sample = `${where} ${field}`;
          checkSample(value, parameter.type, parameter.schema, sample);
          if (parameter.enum) assert.ok(parameter.enum.includes(value), `${sample}: must be in the parameter enum`);
        }
      }
    }
  });

  test(`${name}: Request names and descriptions avoid doubled nouns`, () => {
    const suggested = {};
    const nameSuffixes = [];
    for (const [token, description] of Object.entries(file.tokens)) {
      const suggestion = /\bfor example (.+)$/.exec(description);
      assert.ok(suggestion, `${name}/${token}: token description needs a suggested value`);
      suggested[token] = suggestion[1];
      if (token.endsWith("_name")) {
        const noun = /^The ([a-z]+)'s name\b/i.exec(description);
        assert.ok(noun, `${name}/${token}: token description needs to name the pattern noun`);
        nameSuffixes.push(new RegExp(String.raw`\[\[${token}\]\]\s+${noun[1]}\b`, "i"));
      }
    }
    const matchingExamples = examples.filter((example) => example.skill === name);
    assert.ok(matchingExamples.length > 0, `${name}: needs a matching example.json`);
    const fills = [["suggested values", suggested], ...matchingExamples.map(({ path, tokens }) => [path, tokens])];
    for (const request of file.requests) {
      for (const field of ["name", "description"]) {
        const where = `${name}/${request.key}/${field}`;
        for (const [source, tokens] of fills) {
          assert.doesNotMatch(fill(request[field], tokens), /\b(\w+)\s+\1\b/i, `${where}: repeated word with ${source}`);
        }
        for (const suffix of nameSuffixes) {
          assert.doesNotMatch(request[field], suffix, `${where}: pattern noun follows a name token`);
        }
      }
    }
  });
}
