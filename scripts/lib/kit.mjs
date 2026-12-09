import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { kitVersion } from "../build-kit.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const manifestPath = new URL("../../vendor/ekaya-recipes/v1/hosted-app-kit.json", import.meta.url);

export function loadKit() {
  const version = kitVersion();
  const manifest = JSON.parse(readFileSync(manifestPath));
  if (manifest.format_version !== 1) throw new Error(`Unsupported kit manifest format_version: ${manifest.format_version}`);
  const published = manifest.versions.find((entry) => entry.version === version);
  if (!published) throw new Error(`Kit ${version} is not listed in hosted-app-kit.json`);

  const env = { ...process.env };
  const git = (...args) => execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    env,
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 30_000,
  });
  for (const name of git("rev-parse", "--local-env-vars").trim().split("\n")) delete env[name];
  const tracked = new Set(git("ls-files", "-z", "--", "kit/").split("\0").filter(Boolean));
  // Engine adds these files when it serves the kit. The preview serves the tracked kit bytes.
  const manifestOnly = new Set(["LICENSE", "README.md"]);
  const files = new Map();
  for (const entry of published.files) {
    const localPath = `kit/${entry.path}`;
    if (!tracked.delete(localPath)) {
      if (!manifestOnly.delete(entry.path)) throw new Error(`Unexpected manifest-only kit path: ${localPath}`);
      continue;
    }
    let bytes;
    try {
      bytes = readFileSync(join(root, localPath));
    } catch (error) {
      if (error.code === "ENOENT") throw new Error(`${localPath} is missing from the working tree`);
      throw error;
    }
    if (bytes.length !== entry.bytes) throw new Error(`${localPath} byte length differs from the kit manifest`);
    const hash = createHash("sha256").update(bytes).digest("hex");
    if (hash !== entry.sha256) throw new Error(`${localPath} sha256 differs from the kit manifest`);
    files.set(entry.path, bytes);
  }
  if (manifestOnly.size) throw new Error(`Missing manifest-only kit paths: ${[...manifestOnly].join(", ")}`);
  if (tracked.size) throw new Error(`Tracked kit paths missing from the manifest: ${[...tracked].join(", ")}`);
  if (!files.size) throw new Error(`Kit ${version} has no tracked files`);
  return files;
}
