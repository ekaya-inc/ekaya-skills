import { test } from "node:test";
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bind, psql } from "../scripts/lib/sql.mjs";
import { postgresAvailable, setup } from "./helpers.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const examples = new Map(globSync("examples/*/example.json", { cwd: root }).map((path) => {
  const config = JSON.parse(readFileSync(join(root, path), "utf8"));
  return [config.skill, join(root, dirname(path))];
}));
const skip = postgresAvailable();

test("EXPLAIN rejects a malformed typed Request sample", { skip }, () => {
  const sql = bind("SELECT {{id}}", [{ name: "id", type: "uuid" }], { id: "not-a-uuid" });
  assert.throws(() => psql(`EXPLAIN ${sql};`), /invalid input syntax for type uuid/);
});

for (const path of globSync("plugins/ekaya/skills/*/assets/requests.json", { cwd: root }).sort()) {
  const pattern = path.split("/")[3];
  test(`${pattern}: PostgreSQL can plan every Request with its sample values`, { skip }, () => {
    const exampleDir = examples.get(pattern);
    assert.ok(exampleDir, `${pattern}: needs a matching example.json`);
    const { example } = setup(exampleDir);
    // setup() fills the Request tokens from example.json before returning them.
    for (const request of example.requests) {
      const values = {};
      for (const parameter of request.parameters ?? []) {
        const value = parameter.example ?? parameter.default;
        if (value !== undefined) values[parameter.name] = value;
      }
      assert.doesNotThrow(() => {
        const sql = bind(request.sql, request.parameters, values);
        psql(`EXPLAIN ${sql};`, { searchPath: example.schema });
      }, `${pattern}/${request.key}`);
    }
  });
}
