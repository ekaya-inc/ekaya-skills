import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { kitVersion } from "../build-kit.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));

export function loadKit() {
  // PLAN task 1 switches this check to the vendored hosted-app-kit.json. Until then, the local tag pins the files.
  const tag = `v${kitVersion()}`;
  const tree = execFileSync("git", ["ls-tree", "-rz", "--format=%(objectname)%x09%(path)", tag, "--", "kit/"], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, GIT_NO_LAZY_FETCH: "1" },
    timeout: 30_000,
  });
  const files = new Map();
  for (const entry of tree.split("\0").filter(Boolean)) {
    const [expected, path] = entry.split("\t");
    const bytes = readFileSync(join(root, path));
    const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
    if (blob !== expected) throw new Error(`${path} differs from ${tag}`);
    files.set(path.slice("kit/".length), bytes);
  }
  if (!files.size) throw new Error(`${tag} has no kit files`);
  return files;
}
