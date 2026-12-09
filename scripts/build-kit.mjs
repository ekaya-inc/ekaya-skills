// Builds kit/ekaya-kit.css and kit/ekaya-kit.js by joining the files in kit/src in a fixed order.
// There is no bundler and no minifier: what ships is what is in src, readable in the browser.
//   node scripts/build-kit.mjs          write the files
//   node scripts/build-kit.mjs --check  exit 1 if any is out of date
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const PARTS = ["core", "kanban", "flow", "cohorts", "scorecard", "calendar"];
/* The kit's own version, not the plugin's. kit/ is frozen at 0.1.0, the bytes Engine serves; the v0.1.0 tag carries it. */
const VERSION = /Ekaya\.version = "([^"]+)"/.exec(readFileSync(join(root, "kit/src/core.js"), "utf8"))[1];
export const kitVersion = () => VERSION;
export const KIT_PREFIX = "_ekaya/kit/";
export const KIT_BASE = `${KIT_PREFIX}${VERSION}/`;

const banner = (kind) =>
  `/*! Ekaya Kit ${VERSION} (${kind}) | Apache-2.0 | https://github.com/ekaya-inc/ekaya-skills\n` +
  `    Built from kit/src by scripts/build-kit.mjs. Edit the sources, not this file. */\n`;

export function build(extension) {
  const parts = PARTS.map((name) => join(root, "kit/src", `${name}.${extension}`)).filter(existsSync);
  return banner(extension) + parts.map((path) => readFileSync(path, "utf8").trimEnd()).join("\n\n") + "\n";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  let stale = false;
  for (const extension of ["css", "js"]) {
    const shown = `kit/ekaya-kit.${extension}`;
    const path = join(root, shown);
    const text = build(extension);
    if (check) {
      if (!existsSync(path) || readFileSync(path, "utf8") !== text) { console.error(`out of date: ${shown} (run node scripts/build-kit.mjs)`); stale = true; }
    } else {
      writeFileSync(path, text);
      console.log(`${shown}  ${text.length.toLocaleString("en-US")} bytes`);
    }
  }
  process.exit(stale ? 1 : 0);
}
