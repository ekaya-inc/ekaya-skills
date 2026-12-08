// Shared by the data-model tests: builds an example's schema in a local PostgreSQL and runs its Requests.
// The tests need PostgreSQL 14 or later reachable through the standard PG* environment variables; without it
// they are skipped, with the reason printed.
import { spawnSync } from "node:child_process";
import { prepare } from "../scripts/preview.mjs";
import { execute } from "../scripts/lib/sql.mjs";

export function postgresAvailable() {
  const probe = spawnSync(process.env.PSQL || "psql", ["-X", "-q", "-A", "-t", "-c", "select 1"], { encoding: "utf8" });
  return probe.status === 0 ? false : "PostgreSQL is not reachable (set PGHOST, PGPORT, PGUSER and PGDATABASE)";
}

// Each test process builds its own copies of the example schemas and drops them when it exits.
const made = new Set();
process.on("exit", () => {
  if (made.size) spawnSync(process.env.PSQL || "psql", ["-X", "-q", "-c", [...made].map((s) => `DROP SCHEMA IF EXISTS ${s} CASCADE;`).join(" ")], { encoding: "utf8" });
});

/** Rebuild the example's schema and return run(key, parameters) for its Requests. */
export function setup(exampleDir) {
  const example = prepare(exampleDir, { suffix: `t${process.pid}` });
  made.add(example.schema);
  const run = (key, parameters = {}) => {
    const request = example.requests.find((r) => r.key === key);
    if (!request) throw new Error(`no Request with key ${key}`);
    return execute(request, parameters, { searchPath: example.schema });
  };
  return { example, run };
}
