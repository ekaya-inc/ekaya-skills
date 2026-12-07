// Runs an example's loader module (example.json "load") against the example's schema, in a process of its own so
// prepare() can stay synchronous. The loader's default export receives run(key, parameters), which executes the
// skill's own Requests: sample data goes in through the same Requests an assistant would use.
//   node scripts/lib/load-example.mjs <example dir> <schema>
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { loadRequests, execute } from "./sql.mjs";

const [dir, schema, assets] = process.argv.slice(2).map((v, i) => (i === 1 ? v : resolve(v)));
const config = JSON.parse(readFileSync(join(dir, "example.json"), "utf8"));
const requests = loadRequests(join(assets, "requests.json"), config.tokens || {});
const run = (key, parameters = {}) => {
  const request = requests.find((r) => r.key === key);
  if (!request) throw new Error(`no Request with key ${key}`);
  return execute(request, parameters, { searchPath: schema });
};
const loader = await import(pathToFileURL(join(dir, config.load)).href);
await loader.default(run);
