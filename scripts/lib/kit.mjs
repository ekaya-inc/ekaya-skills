import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { kitVersion } from "../build-kit.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));

export function loadKit() {
  // PLAN task 1 switches this check to the vendored hosted-app-kit.json. Until then, the local tag pins the files.
  const tag = `refs/tags/v${kitVersion()}`;
  const env = { ...process.env, GIT_NO_LAZY_FETCH: "1" };
  const git = (...args) => execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    env,
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 30_000,
  });
  for (const name of git("rev-parse", "--local-env-vars").trim().split("\n")) delete env[name];
  const tree = git("ls-tree", "-rz", "--format=%(objectname)%x09%(path)", tag, "--", "kit/");
  const tracked = new Set(git("ls-files", "-z", "--", "kit/").split("\0").filter(Boolean));
  const files = new Map();
  for (const entry of tree.split("\0").filter(Boolean)) {
    const tab = entry.indexOf("\t");
    const expected = entry.slice(0, tab);
    const path = entry.slice(tab + 1);
    if (!tracked.delete(path)) throw new Error(`${path} from ${tag} is not tracked`);
    const bytes = readFileSync(join(root, path));
    const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
    if (blob !== expected) throw new Error(`${path} differs from ${tag}`);
    files.set(path.slice("kit/".length), bytes);
  }
  if (!files.size) throw new Error(`${tag} has no kit files`);
  if (tracked.size) throw new Error(`Tracked kit paths missing from ${tag}: ${[...tracked].join(", ")}`);
  return files;
}
