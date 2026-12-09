// The plugin must install the same way in every assistant: one name, one version, one MCP address, and skills that
// every client accepts. These checks need no database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, lstatSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { spawnSync } from "node:child_process";
import { KIT_BASE } from "../scripts/build-kit.mjs";
import { loadKit } from "../scripts/lib/kit.mjs";

const root = new URL("..", import.meta.url).pathname;
const json = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const plugin = "plugins/ekaya";
const claude = json(`${plugin}/.claude-plugin/plugin.json`);
const portable = json(`${plugin}/plugin.json`);

function walk(dir) {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name);
    return lstatSync(join(root, path)).isDirectory() ? walk(path) : [path];
  });
}
function frontmatter(path) {
  const text = readFileSync(join(root, path), "utf8");
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  assert.ok(match, `${path} has no frontmatter`);
  return { body: text.slice(match[0].length), fields: Object.fromEntries(match[1].split("\n").map((line) => {
    const at = line.indexOf(":");
    return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
  })) };
}
const skills = readdirSync(join(root, plugin, "skills")).filter((name) => existsSync(join(root, plugin, "skills", name, "SKILL.md")));

test("package: both manifests describe the same plugin", () => {
  for (const field of ["name", "version", "description", "license", "homepage", "repository"]) {
    assert.deepEqual(claude[field], portable[field], `${field} differs between .claude-plugin/plugin.json and plugin.json`);
  }
  assert.equal(portable.$schema, "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
  assert.match(claude.version, /^\d+\.\d+\.\d+$/);
});

test("package: both marketplaces list the plugin folder", () => {
  const claudeMarket = json(".claude-plugin/marketplace.json");
  const codexMarket = json(".agents/plugins/marketplace.json");
  assert.equal(claudeMarket.name, codexMarket.name);
  assert.deepEqual(claudeMarket.plugins.map((p) => [p.name, p.source]), [[claude.name, `./${plugin}`]]);
  assert.deepEqual(codexMarket.plugins.map((p) => [p.name, p.source.path]), [[claude.name, `./${plugin}`]]);
  assert.equal(claudeMarket.plugins[0].description, claude.description);
});

test("package: both MCP files point at the same server with no secrets", () => {
  const forClaude = json(`${plugin}/.mcp.json`).mcpServers;
  const portableServers = json(`${plugin}/mcp.json`).mcpServers;
  assert.deepEqual(Object.keys(forClaude), Object.keys(portableServers));
  for (const key of Object.keys(forClaude)) {
    assert.equal(forClaude[key].url, portableServers[key].url);
    assert.deepEqual(Object.keys(forClaude[key]).sort(), ["type", "url"]);
    assert.deepEqual(Object.keys(portableServers[key]).sort(), ["type", "url"]);
    assert.equal(forClaude[key].type, "http");
    assert.equal(portableServers[key].type, "streamable-http");
    assert.match(forClaude[key].url, /^https:\/\//);
  }
});

test("package: the OpenAI listing fields fit their limits", () => {
  const ui = portable.extensions["com.openai"].interface;
  assert.ok(ui.displayName.length <= 30 && ui.shortDescription.length <= 30);
  assert.ok(ui.longDescription.length <= 4000);
  assert.ok(ui.defaultPrompt.length <= 3 && ui.defaultPrompt.every((p) => p.length <= 128 && !p.includes("@")));
  assert.ok(ui.capabilities.length <= 20 && ui.capabilities.every((c) => c.length <= 120));
  for (const key of ["composerIcon", "composerIconDark", "logo", "logoDark"]) assert.ok(existsSync(join(root, plugin, ui[key])), `${key} file exists`);
  assert.ok(existsSync(join(root, plugin, claude.icon)));
});

test("package: every skill is valid on every client", () => {
  assert.ok(skills.length >= 2);
  for (const name of skills) {
    const path = `${plugin}/skills/${name}/SKILL.md`;
    const { fields, body } = frontmatter(path);
    assert.deepEqual(Object.keys(fields).sort(), ["description", "license", "name"], `${path}: only name, description and license`);
    assert.equal(fields.name, name, `${path}: name matches its folder`);
    assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(name.length <= 64);
    assert.ok(fields.description.startsWith("Use when"), `${path}: description says when to use it`);
    assert.ok(fields.description.length <= 1024, `${path}: description is at most 1,024 characters`);
    assert.equal(fields.license, "Apache-2.0");
    assert.ok(body.split("\n").length <= 500, `${path}: under 500 lines`);
    assert.doesNotMatch(body, /\$\{CLAUDE_|\$ARGUMENTS|mcp__/, `${path}: no client-specific variables or tool prefixes`);
    for (const ref of body.matchAll(/`((?:references|assets)\/[^`\s]+)`/g)) {
      assert.ok(existsSync(join(root, plugin, "skills", name, ref[1])), `${path} points at ${ref[1]}, which exists`);
    }
  }
});

test("package: no skill restates the page policy, which describe_hosted_app_publishing states", () => {
  const directives = /\b(default|script|style|img|font|connect|media|worker|object|frame|child)-src\b|\b(frame-ancestors|base-uri|form-action)\b|unsafe-inline|Content-Security-Policy/i;
  for (const file of walk(`${plugin}/skills`).filter((f) => f.endsWith(".md"))) {
    assert.doesNotMatch(readFileSync(join(root, file), "utf8"), directives, `${file}: names a page-policy directive`);
  }
});

test("package: every page template links the kit through {{kit}}, the one value that says where the kit is", () => {
  const kit = loadKit();
  const templates = walk(`${plugin}/skills`).filter((f) => f.endsWith("/assets/index.html"));
  assert.ok(templates.length >= 5);
  for (const file of templates) {
    const page = readFileSync(join(root, file), "utf8");
    assert.match(page, /href="\{\{kit\}\}ekaya-kit\.css"/, `${file}: the stylesheet comes from {{kit}}`);
    assert.match(page, /src="\{\{kit\}\}ekaya-kit\.js"/, `${file}: the script comes from {{kit}}`);
    assert.doesNotMatch(page, /(href|src)="(\.?\/)?(kit|_ekaya)\//, `${file}: no kit path written out`);
    for (const [, path] of page.matchAll(/(?:href|src)="\{\{kit\}\}([^"]+)"/g)) {
      assert.ok(kit.has(path), `${file}: ${path} exists in ${KIT_BASE}`);
    }
  }
});

test("package: the skill table names skills that exist", () => {
  const { body } = frontmatter(`${plugin}/skills/building-apps/SKILL.md`);
  const named = [...body.matchAll(/\| `([a-z-]+)` \|/g)].map((m) => m[1]);
  assert.ok(named.length >= 1);
  for (const name of named) assert.ok(skills.includes(name), `building-apps names ${name}, which exists`);
});

test("package: the first publication uses the Application from step 2", () => {
  const { body } = frontmatter(`${plugin}/skills/building-apps/SKILL.md`);
  const publish = body.split(/^\d+\. /m).find((step) => /^Publish\b/i.test(step));
  assert.ok(publish, "building-apps has a publish step");
  assert.match(publish, /\b(?:first|initial)\s+publication\b/i);
  assert.match(publish, /\bstep\s+2\b/i);
  assert.match(publish, /\bapplication_id\b/);
});

test("package: the plugin folder holds only what every directory accepts", () => {
  const allowedBinary = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".woff2"]);
  const files = walk(plugin);
  assert.ok(files.length <= 512);
  for (const file of files) {
    const stat = lstatSync(join(root, file));
    assert.ok(!stat.isSymbolicLink(), `${file} is not a link`);
    assert.ok(!/(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini)$/.test(file), `${file} is not system clutter`);
    if (!allowedBinary.has(extname(file))) assert.ok(stat.size <= 256 * 1024, `${file} is at most 256 KiB`);
    assert.ok(stat.size <= 5 * 1024 * 1024, `${file} is at most 5 MiB`);
  }
  assert.ok(!existsSync(join(root, plugin, "bin")), "no top-level bin/");
  assert.ok(existsSync(join(root, plugin, "LICENSE")) && existsSync(join(root, plugin, "README.md")));
  const readmeWords = readFileSync(join(root, plugin, "README.md"), "utf8").replace(/```[\s\S]*?```/g, "").split(/\s+/).filter(Boolean).length;
  assert.ok(readmeWords >= 40, "the plugin's README has at least 40 words");
});

test("package: the built kit is current", () => {
  const run = spawnSync(process.execPath, [join(root, "scripts/build-kit.mjs"), "--check"], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
});

test("package: the skills use the versioned platform kit", () => {
  assert.equal(KIT_BASE, "_ekaya/kit/0.1.0/");
  const locations = [];
  for (const file of walk(`${plugin}/skills`)) {
    assert.ok(!file.endsWith("/kit-files.md"), `${file}: remove the staging reference`);
    const text = readFileSync(join(root, file), "utf8");
    assert.doesNotMatch(text, /kit-files\.md|\bstag(?:e[ds]?|ing)\s+(?:[\w*-]+\s+)*[`*]*(?:kit\b|chart\s+files?\b)/i, `${file}: use the platform kit`);
    assert.doesNotMatch(text, /raw\.githubusercontent\.com\/ekaya-inc\/ekaya-skills\/[^\s`"'<>]+\/kit\//i, `${file}: link to the platform kit`);
    if (file.endsWith(".md") && text.includes(`\`${KIT_BASE}\``)) locations.push(file);
  }
  assert.deepEqual(locations, [`${plugin}/skills/building-apps/references/kit.md`]);
});
