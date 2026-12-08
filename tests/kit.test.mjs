import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { loadKit } from "../scripts/lib/kit.mjs";

const tag = "v0.1.0";
const localGitVars = execFileSync("git", ["rev-parse", "--local-env-vars"], {
  encoding: "utf8",
  timeout: 60_000,
}).trim().split("\n");
const gitEnv = { ...process.env };
for (const name of localGitVars) delete gitEnv[name];

async function kitLoader(dir) {
  const { loadKit } = await import(pathToFileURL(join(dir, "scripts/lib/kit.mjs")));
  return loadKit;
}

async function kitCheckout(t) {
  const scratch = mkdtempSync(join(tmpdir(), "ekaya-kit-"));
  t.after(() => rmSync(scratch, { recursive: true, force: true }));
  const dir = join(scratch, "source");
  const git = (...args) => execFileSync("git", ["-c", "commit.gpgSign=false", "-c", "tag.gpgSign=false", ...args], {
    cwd: dir,
    encoding: "utf8",
    env: gitEnv,
    timeout: 60_000,
  });
  mkdirSync(dir);
  git("init", "--quiet", "--object-format=sha1", "--initial-branch=main");
  assert.equal(git("rev-parse", "--show-toplevel").trimEnd(), realpathSync(dir));
  mkdirSync(join(dir, "scripts/lib"), { recursive: true });
  mkdirSync(join(dir, "kit/src"), { recursive: true });
  for (const path of ["scripts/build-kit.mjs", "scripts/lib/kit.mjs"]) {
    copyFileSync(new URL(`../${path}`, import.meta.url), join(dir, path));
  }
  writeFileSync(join(dir, "kit/src/core.js"), 'Ekaya.version = "0.1.0";\n');
  writeFileSync(join(dir, "kit/ekaya-kit.js"), "// Frozen kit.\n");
  git("add", "--", "kit/src/core.js", "kit/ekaya-kit.js", "scripts/build-kit.mjs", "scripts/lib/kit.mjs");
  git("-c", "user.name=Kit Test", "-c", "user.email=kit@example.com", "commit", "--quiet", "-m", "Freeze the kit");
  return { dir, scratch, git, loadKit: await kitLoader(dir) };
}

test("kit: the loader verifies its own checkout with another Git repository in the environment", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ekaya-kit-git-env-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet", dir], { env: gitEnv, timeout: 60_000 });

  for (const [name, value] of Object.entries({ GIT_DIR: join(dir, ".git"), GIT_WORK_TREE: dir })) {
    const previous = process.env[name];
    t.after(() => {
      if (previous === undefined) delete process.env[name];
      else process.env[name] = previous;
    });
    process.env[name] = value;
  }

  const bytes = readFileSync(new URL("../kit/ekaya-kit.js", import.meta.url));
  assert.deepEqual(loadKit().get("ekaya-kit.js"), bytes);
});

test("kit: a branch cannot stand in for the frozen tag", async (t) => {
  const { git, loadKit } = await kitCheckout(t);
  git("branch", tag);
  assert.throws(loadKit, /refs\/tags\/v0\.1\.0/);
});

test("kit: a shallow checkout can load the kit from the tag", async (t) => {
  const { dir, scratch, git } = await kitCheckout(t);
  git("tag", tag);
  const shallow = join(scratch, "shallow");
  git("-c", "advice.detachedHead=false", "clone", "--quiet", "--depth=1", "--branch", tag, pathToFileURL(dir).href, shallow);
  const loadKit = await kitLoader(shallow);
  assert.equal(loadKit().get("ekaya-kit.js").toString(), "// Frozen kit.\n");
});

test("kit: an extra tracked file is rejected", async (t) => {
  const { dir, git, loadKit } = await kitCheckout(t);
  git("tag", tag);
  writeFileSync(join(dir, "kit/extra.js"), "// Local file.\n");
  assert.ok(!loadKit().has("extra.js"));
  git("add", "--", "kit/extra.js");
  assert.throws(loadKit, /kit\/extra\.js/);
});

test("kit: a one-byte edit to a tagged file is rejected", async (t) => {
  const { dir, git, loadKit } = await kitCheckout(t);
  git("tag", tag);
  const path = join(dir, "kit/ekaya-kit.js");
  const bytes = readFileSync(path);
  bytes[0] ^= 1;
  writeFileSync(path, bytes);
  assert.throws(loadKit, /kit\/ekaya-kit\.js differs from refs\/tags\/v0\.1\.0/);
});

test("kit: a file removed from the index is rejected even when it is still on disk", async (t) => {
  const { git, loadKit } = await kitCheckout(t);
  git("tag", tag);
  git("rm", "--quiet", "--cached", "--", "kit/ekaya-kit.js");
  assert.throws(loadKit, /kit\/ekaya-kit\.js/);
});
