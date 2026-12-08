// Runs a skill's data model the way Ekaya would, against a local PostgreSQL, so every statement a skill
// ships is exercised before an agent ever sends it. Used by the tests and by the local preview server.
//
// A skill's SQL uses two kinds of placeholder:
//   [[name]]  a literal the agent fills in once, when it creates the Request (for example the board key)
//   {{name}}  a Request parameter, bound on every call
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

/** Split a schema.sql file into statements: blank lines separate statements, comment-only blocks are dropped. */
export function statements(sqlText) {
  return sqlText
    .split(/\n[ \t]*\n/)
    .map((chunk) => chunk.split("\n").filter((line) => !/^\s*--/.test(line)).join("\n").trim())
    .filter(Boolean)
    .map((chunk) => chunk.replace(/;\s*$/, ""));
}

/** Fill [[name]] tokens. Throws when a token has no value, so a half-filled statement never runs. */
export function fill(text, tokens) {
  return text.replace(/\[\[([a-z_]+)\]\]/g, (_, name) => {
    if (!(name in tokens)) throw new Error(`no value for [[${name}]]`);
    return String(tokens[name]);
  });
}

const quote = (value) => "'" + String(value).replace(/'/g, "''") + "'";

function literal(value, type) {
  if (value === null || value === undefined) return "NULL";
  switch (type) {
    case "integer": case "decimal":
      if (!Number.isFinite(Number(value))) throw new Error(`not a number: ${value}`);
      return String(Number(value));
    case "boolean": return value ? "TRUE" : "FALSE";
    case "uuid": return quote(value) + "::uuid";
    case "date": return quote(value) + "::date";
    case "timestamp": return quote(value) + "::timestamp";
    case "timestamptz": return quote(value) + "::timestamptz";
    case "string[]": return "ARRAY[" + value.map(quote).join(",") + "]::text[]";
    case "integer[]": return "ARRAY[" + value.map(Number).join(",") + "]::integer[]";
    case "json": return quote(JSON.stringify(value));
    default: return quote(value);
  }
}

/** Bind {{name}} parameters as typed literals, applying the same checks Ekaya applies to a call. */
export function bind(sql, definitions = [], values = {}) {
  const byName = new Map(definitions.map((d) => [d.name, d]));
  for (const name of Object.keys(values)) if (!byName.has(name)) throw new Error(`undeclared parameter: ${name}`);
  for (const d of definitions) {
    const value = values[d.name];
    if ((value === undefined || value === null) && d.required !== false) throw new Error(`missing required parameter: ${d.name}`);
    if (value !== undefined && value !== null && d.enum && !d.enum.includes(value)) throw new Error(`${d.name} must be one of ${d.enum.join(", ")}`);
  }
  return sql.replace(/\{\{([a-z_]+)\}\}/g, (_, name) => {
    const d = byName.get(name);
    if (!d) throw new Error(`statement uses {{${name}}} but declares no such parameter`);
    return literal(values[name], d.type);
  });
}

/** Connection settings come from the standard PG* environment variables. searchPath names the schema to run in. */
export function psql(sql, { database, searchPath } = {}) {
  const args = ["-X", "-q", "-A", "-t", "-v", "ON_ERROR_STOP=1"];
  if (database) args.push("-d", database);
  const input = searchPath ? `SET search_path TO ${searchPath}, public;\n${sql}` : sql;
  const run = spawnSync(process.env.PSQL || "psql", args, { input, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (run.error) throw run.error;
  if (run.status !== 0) throw new Error(run.stderr.trim() || `psql exited ${run.status}`);
  return run.stdout;
}

/** Run a read and return its rows as objects, the shape an app receives. */
export function readRows(sql, options) {
  const out = psql(`SELECT coalesce(json_agg(row_to_json(q)), '[]'::json) FROM (${sql}\n) q;`, options);
  return JSON.parse(out.trim() || "[]");
}

/** Run a write and return { rows_affected, rows }. Refuses to go past max_affected_rows, as Ekaya does. */
export function writeRows(sql, { maxAffectedRows, ...options } = {}) {
  const returning = /\bRETURNING\b/i.test(sql);
  const body = returning ? sql : sql + "\nRETURNING 1 AS ok";
  const cap = Number.isFinite(maxAffectedRows) ? maxAffectedRows : 1;
  const out = psql(
    `BEGIN;\nCREATE TEMP TABLE _w ON COMMIT DROP AS WITH w AS (${body}\n) SELECT * FROM w;\n` +
    `DO $$ BEGIN IF (SELECT count(*) FROM _w) > ${cap} THEN RAISE EXCEPTION 'write cap exceeded'; END IF; END $$;\n` +
    `SELECT json_build_object('rows_affected', (SELECT count(*) FROM _w), 'rows', (SELECT coalesce(json_agg(row_to_json(_w)), '[]'::json) FROM _w));\nCOMMIT;`, options);
  const result = JSON.parse(out.trim());
  if (!returning) result.rows = [];
  return result;
}

/** Load a skill's requests.json with its [[tokens]] filled. */
export function loadRequests(path, tokens) {
  const file = JSON.parse(readFileSync(path, "utf8"));
  return file.requests.map((request) => ({ ...request, name: fill(request.name, tokens), sql: fill(request.sql, tokens) }));
}

/** Execute one Request definition with parameters; returns the same envelope an app gets over HTTP. */
export function execute(request, values, options) {
  const sql = bind(request.sql, request.parameters, values);
  if (request.effect === "read") {
    const rows = readRows(sql, options);
    return { rows, row_count: rows.length, stream_status: "complete", outcome: "succeeded" };
  }
  const result = writeRows(sql, { maxAffectedRows: request.max_affected_rows, ...options });
  return { rows: result.rows, rows_affected: result.rows_affected, outcome: "succeeded" };
}
