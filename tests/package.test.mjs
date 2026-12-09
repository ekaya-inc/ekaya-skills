// The plugin must install the same way in every assistant: one name, one version, one MCP address, and skills that
// every client accepts. These checks need no database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, lstatSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { KIT_BASE } from "../scripts/build-kit.mjs";
import { loadKit } from "../scripts/lib/kit.mjs";

const root = new URL("..", import.meta.url).pathname;
const json = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const plugin = "plugins/ekaya";
const vendor = "vendor/ekaya-recipes/v1";
const buildAppRecipe = `${plugin}/skills/building-apps/references/build-app-recipe.md`;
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

test("package: vendored recipe files match Engine's published checksums", () => {
  const checksums = `${vendor}/checksums.json`;
  const artifacts = {
    "tool-manifest.json": `${vendor}/tool-manifest.json`,
    "hosted-app-page-policy.json": `${vendor}/hosted-app-page-policy.json`,
    "hosted-app-kit.json": `${vendor}/hosted-app-kit.json`,
    "skills/build-app/v1/SKILL.md": buildAppRecipe,
  };
  const published = json(checksums);
  assert.equal(published.format_version, 1);
  const vendorFiles = Object.values(artifacts).filter((path) => path.startsWith(`${vendor}/`));
  assert.deepEqual(walk("vendor").sort(), [checksums, ...vendorFiles].sort());
  for (const [publishedPath, localPath] of Object.entries(artifacts)) {
    const hex = createHash("sha256").update(readFileSync(join(root, localPath))).digest("hex");
    assert.equal(`sha256:${hex}`, published.files[publishedPath], localPath);
  }
});

// API fields and kit error kinds used in shared docs, outside a pattern's assets.
const nonToolNames = {
  [`${plugin}/skills/building-apps/SKILL.md`]: new Set([
    "application_id", "max_affected_rows", "strict_recording", // Tool parameters.
    "__", // Client tool-name separator.
  ]),
  [`${plugin}/skills/building-apps/references/platform.md`]: new Set([
    "max_affected_rows", // Request parameter.
    "owner_sub", // Column for per-viewer rows.
    "confirmation_required", // Request response status.
  ]),
  [`${plugin}/skills/building-apps/references/kit.md`]: new Set(["not_found", "too_large", "sign_in"]), // Kit errors.
  [buildAppRecipe]: new Set(["strict_recording"]), // Publication parameter.
};
const snakeCase = /\b[a-z0-9]*_[a-z0-9_]*\b/g;
const inlineIdentifier = /(?<!`)`([a-z0-9]*_[a-z0-9_]*)`(?!`)/g;

function checkToolNames(file, markdown, tools, assetNames) {
  // Engine's recipe spells tool names in plain text. Plugin-authored Markdown uses inline code.
  const tokens = file === buildAppRecipe ? snakeCase : inlineIdentifier;
  for (const [token, identifier] of markdown.matchAll(tokens)) {
    const name = identifier ?? token;
    assert.ok(tools.has(name) || assetNames?.has(name) || nonToolNames[file]?.has(name),
      `${file}: unknown tool or identifier \`${name}\``);
  }
}

function withoutSqlComments(sql) {
  return sql.replace(/('(?:''|[^'])*'|"(?:""|[^"])*")|--[^\r\n]*|\/\*[\s\S]*?\*\//g,
    (_, quoted) => quoted ?? " ");
}

function withoutPageComments(html) {
  const stringsOrComments = /("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`)|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g;
  return html.replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi,
      (_, open, script, close) => open + script.replace(stringsOrComments, (_, quoted) => quoted ?? " ") + close);
}

function assetIdentifiers(schema, { tokens, requests }, page) {
  const sources = [withoutSqlComments(schema), withoutPageComments(page), ...Object.keys(tokens)];
  for (const { key, sql, parameters } of requests) {
    sources.push(key, withoutSqlComments(sql), ...parameters.map(({ name }) => name));
  }
  return new Set(sources.flatMap((text) => text.match(snakeCase) ?? []));
}

test("package: named tools exist in Engine's tool manifest", () => {
  const tools = new Set(json(`${vendor}/tool-manifest.json`).tools.map(({ name }) => name));
  const patternAssets = new Map();
  for (const skill of skills) {
    const dir = `${plugin}/skills/${skill}/assets`;
    if (!existsSync(join(root, dir))) continue;
    const schema = readFileSync(join(root, dir, "schema.sql"), "utf8");
    const page = readFileSync(join(root, dir, "index.html"), "utf8");
    patternAssets.set(skill, assetIdentifiers(schema, json(`${dir}/requests.json`), page));
  }
  for (const file of walk(plugin).filter((path) => path.endsWith(".md"))) {
    const skill = /^plugins\/ekaya\/skills\/([^/]+)\//.exec(file)?.[1];
    checkToolNames(file, readFileSync(join(root, file), "utf8"), tools, patternAssets.get(skill));
  }
});

test("package: the tool-name check rejects a misspelled tool", () => {
  const tools = new Set(json(`${vendor}/tool-manifest.json`).tools.map(({ name }) => name));
  const file = `${plugin}/skills/building-apps/SKILL.md`;
  for (const name of ["publish_app_versions", "get__schema"]) {
    assert.throws(() => checkToolNames(file, `Call \`${name}\`.`, tools), {
      message: `${file}: unknown tool or identifier \`${name}\``,
    });
  }
});

test("package: a tool removed from the manifest can't survive in an asset comment", () => {
  const tools = new Set(json(`${vendor}/tool-manifest.json`).tools.map(({ name }) => name));
  const name = "propose_project_database_migration";
  assert.ok(tools.delete(name));
  const file = `${plugin}/skills/kanban-board/SKILL.md`;
  const requests = { tokens: {}, requests: [] };
  for (const [kind, sql, page] of [
    ["SQL line", `-- Call ${name}\nCREATE TABLE test_table (id int);`, ""],
    ["SQL block", `CREATE TABLE /* ${name} */ test_table (id int);`, ""],
    ["HTML", "", `<!-- ${name} --><script>const field = "test_field";</script>`],
    ["JS line", "", `<script>// ${name}\nconst field = "test_field";</script>`],
    ["JS block", "", `<script>const field = /* ${name} */ "test_field";</script>`],
  ]) {
    assert.throws(() => checkToolNames(file, `Call \`${name}\`.`, tools, assetIdentifiers(sql, requests, page)), {
      message: `${file}: unknown tool or identifier \`${name}\``,
    }, `${kind} comment`);
  }
});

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

test("package: building-apps follows the published recipe sections in order", () => {
  const { body } = frontmatter(`${plugin}/skills/building-apps/SKILL.md`);
  const recipe = readFileSync(join(root, buildAppRecipe), "utf8");
  const sections = recipe.match(/^## .+$/gm);
  assert.match(body, /`references\/build-app-recipe\.md`/);
  assert.ok(sections.length === 3);
  assert.deepEqual(body.match(/^### .+$/gm), sections.map((heading) => `#${heading}`));
});

test("package: building-apps opens reused and newly created Applications", () => {
  const { body } = frontmatter(`${plugin}/skills/building-apps/SKILL.md`);
  const open = body.split(/^### Open the Application\n/m)[1]?.split(/^### /m)[0];
  assert.ok(open, "building-apps has an Application opening section");
  const instructions = [
    "If `describe_project` lists an Application for this app, use it.",
    "Otherwise create one with `create_application`, with the outcome in the person's own words.",
    "Either way, open it with `describe_application` and follow its next action.",
  ].join(" ");
  assert.ok(open.replace(/\s+/g, " ").includes(instructions),
    "describe_application follows both reuse and creation");
});

function buildingAppsCitations(markdown) {
  const citations = [];
  for (const paragraph of markdown.split(/\n\s*\n/)) {
    if (!/\bbuilding-apps\b/i.test(paragraph)) continue;
    for (const [, bold] of paragraph.matchAll(/\*\*([^*]+)\*\*/g)) {
      const text = bold.replace(/\s+/g, " "); // A citation may wrap across lines.
      if (!text.endsWith(":")) citations.push(text); // Skip a label such as **REQUIRED:**.
    }
  }
  return citations;
}

test("package: skills refer to building-apps sections by name", () => {
  const sections = new Set(readFileSync(join(root, `${plugin}/skills/building-apps/SKILL.md`), "utf8")
    .match(/^### (.+)$/gm).map((heading) => heading.slice(4)));
  let citations = 0;
  for (const file of walk(`${plugin}/skills`).filter((path) => path.endsWith(".md"))) {
    const markdown = readFileSync(join(root, file), "utf8");
    for (const paragraph of markdown.split(/\n\s*\n/)) {
      if (!/\bbuilding-apps\b/i.test(paragraph)) continue;
      assert.doesNotMatch(paragraph, /\bsteps?\s+(?:#\s*)?\d+\b/i, `${file}: refer to building-apps by heading`);
    }
    for (const text of buildingAppsCitations(markdown)) {
      citations += 1;
      assert.ok(sections.has(text), `${file}: **${text}** is not a building-apps section`);
    }
  }
  assert.ok(citations > 0, "at least one citation of a building-apps section is checked");
});

test("package: a building-apps citation may wrap across lines", () => {
  const markdown = "**REQUIRED:** follow `building-apps`. Use **Store data and author\nRequests** first.";
  assert.deepEqual(buildingAppsCitations(markdown), ["Store data and author Requests"]);
});

test("package: pattern pages call only Request keys in their catalogue", () => {
  for (const skill of skills) {
    const dir = `${plugin}/skills/${skill}/assets`;
    if (!existsSync(join(root, dir))) continue;
    const page = readFileSync(join(root, dir, "index.html"), "utf8");
    const placeholders = withoutPageComments(page).matchAll(/\{\{request:([^{}]+)\}\}/g);
    const pageKeys = new Set(Array.from(placeholders, ([, key]) => key));
    const requestKeys = new Set(json(`${dir}/requests.json`).requests.map(({ key }) => key));
    for (const key of pageKeys) assert.ok(requestKeys.has(key), `${dir}/index.html: unknown Request key ${key}`);
    if (skill === "kanban-board") {
      assert.equal(pageKeys.size, 8);
      assert.deepEqual([...requestKeys].filter((key) => !pageKeys.has(key)).sort(), ["importActivities", "importCards", "saveStages"]);
    }
  }
});

test("package: building-apps declares the Requests filled into the page", () => {
  const { body } = frontmatter(`${plugin}/skills/building-apps/SKILL.md`);
  assert.match(body, /Request ids the page calls[^.]*\{\{request:<key>\}\}/);
  const entireCatalogue = /\b(?:declare|pass)\b[^.]*\b(?:all|every|each|(?:full|complete|entire)\s+list\s+of)\b[^.]*\bRequest\s+ids?\b/i;
  assert.doesNotMatch(body, entireCatalogue);
});

test("package: the first publication uses the Application opened at the start", () => {
  const { body } = frontmatter(`${plugin}/skills/building-apps/SKILL.md`);
  const publish = body.split(/^### Write the page, publish it, and share it\n/m)[1]?.split(/^## /m)[0];
  assert.ok(publish, "building-apps has a publication section");
  assert.match(publish, /\bfirst publication\b[^.]+\bApplication\b[^.]+\bOpen the Application\b[^.]+`application_id`/);
});

test("package: the publication section names the publishing tools", () => {
  const { body } = frontmatter(`${plugin}/skills/building-apps/SKILL.md`);
  const publish = body.split(/^### Write the page, publish it, and share it\n/m)[1]?.split(/^## /m)[0];
  assert.ok(publish, "building-apps has a publication section");
  for (const tool of ["`describe_hosted_app_publishing`", "`publish_app_version`", "`set_app_access`"]) {
    assert.ok(publish.includes(tool), `the publication section names ${tool}`);
  }
  assert.match(publish, /`strict_recording`[^.]*`true`/);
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
