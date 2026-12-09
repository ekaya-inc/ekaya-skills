import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const source = new URL("https://ekaya.ai/recipes/v1/");
const vendor = "vendor/ekaya-recipes/v1";
const artifacts = {
  "tool-manifest.json": `${vendor}/tool-manifest.json`,
  "hosted-app-page-policy.json": `${vendor}/hosted-app-page-policy.json`,
  "hosted-app-kit.json": `${vendor}/hosted-app-kit.json`,
  "skills/build-app/v1/SKILL.md": "plugins/ekaya/skills/building-apps/references/build-app-recipe.md",
};

async function download(path) {
  const url = new URL(path, source);
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const checksumBytes = await download("checksums.json");
const published = JSON.parse(checksumBytes);
if (published.format_version !== 1 || !published.files) {
  throw new Error("Unsupported checksums.json format");
}
const verified = await Promise.all(Object.entries(artifacts).map(async ([path, destination]) => {
  const bytes = await download(path);
  const hash = createHash("sha256").update(bytes).digest("hex");
  if (`sha256:${hash}` !== published.files[path]) throw new Error(`Checksum mismatch for ${path}`);
  return [destination, bytes];
}));

for (const [destination, bytes] of [...verified, [`${vendor}/checksums.json`, checksumBytes]]) {
  const path = fileURLToPath(new URL(`../${destination}`, import.meta.url));
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes);
}
console.log(`Vendored ${verified.length} verified artifacts and checksums.json from ${source}`);
