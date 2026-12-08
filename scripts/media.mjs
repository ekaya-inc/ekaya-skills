// Makes the README's and the articles' pictures from the example apps, so every image shows the real kit against
// invented data. Needs PostgreSQL (PG* variables), Chrome and, for animations, ffmpeg.
//   node scripts/media.mjs            every picture
//   node scripts/media.mjs kanban     only the ones whose name starts with "kanban"
import { mkdirSync, writeFileSync, rmSync, mkdtempSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { prepare, serve } from "./preview.mjs";
import { launch } from "./lib/browser.mjs";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const MEDIA = join(root, "media");
const ARTICLE = join(root, "articles/investor-pipeline");
const only = process.argv[2] || "";
let port = 4400;

async function withExample(dir, fn) {
  const example = prepare(join(root, dir));
  const server = await serve(example, ++port);
  try { await fn(`http://127.0.0.1:${port}${example.base}`); } finally { server.close(); }
}

async function open(browser, url, options = {}, ready = "true") {
  const page = await browser.page({ width: 1440, height: 900, ...options });
  await page.goto(url, { settle: 300 });
  await page.until(ready);
  await page.sleep(250);
  if (page.errors.length) throw new Error(`${url}: ${page.errors.join("; ")}`);
  return page;
}

async function save(page, path, options) {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, await page.screenshot(options));
  console.log(path.slice(root.length + 1));
}

/** frames: [{ png, ms }] -> an animated GIF the width given. */
function gif(frames, path, width = 1200) {
  const work = mkdtempSync(join(process.env.TMPDIR || tmpdir(), "ekaya-gif-"));
  try {
    const list = [];
    frames.forEach((frame, i) => {
      const file = join(work, `f${String(i).padStart(4, "0")}.png`);
      writeFileSync(file, frame.png);
      list.push(`file '${file}'`, `duration ${(frame.ms / 1000).toFixed(3)}`);
    });
    list.push(`file '${join(work, `f${String(frames.length - 1).padStart(4, "0")}.png`)}'`);
    writeFileSync(join(work, "list.txt"), list.join("\n") + "\n");
    const filter = `scale=${width}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=200:stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle`;
    const run = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(work, "list.txt"), "-filter_complex", filter, "-loop", "0", path]);
    if (run.status !== 0) throw new Error("ffmpeg: " + run.stderr);
    console.log(path.slice(root.length + 1));
  } finally { rmSync(work, { recursive: true, force: true }); }
}

const SHOTS = {
  async kanban(browser) {
    await withExample("examples/investor-pipeline", async (url) => {
      const ready = "document.querySelectorAll('.ek-kb-card').length > 0";
      let page = await open(browser, url, {}, ready);
      await save(page, join(MEDIA, "kanban-board.png"));
      await save(page, join(ARTICLE, "board.png"));

      // The moment that sells it: a card dragged to the next stage, the drawer with its history.
      const frames = [];
      const still = async (ms) => frames.push({ png: await page.screenshot(), ms });
      await still(1400);
      const from = await page.centre(".ek-kb-col[data-stage=contacted] .ek-kb-card");
      const to = await page.evaluate("(() => { const c = document.querySelectorAll('.ek-kb-col[data-stage=meeting] .ek-kb-card'); const r = c[1].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 8 }; })()");
      await page.mouse("mouseMoved", from.x, from.y);
      await still(400);
      await page.drag(from, to, { steps: 16, onStep: async () => still(55) });
      await page.sleep(350);
      await still(1300);
      await page.click(".ek-kb-col[data-stage=meeting] .ek-kb-card:nth-child(2)");
      await page.until("document.querySelector('.ek-drawer[open]') && document.querySelectorAll('.ek-kb-event').length > 0");
      await page.sleep(300);
      await still(2600);
      gif(frames, join(MEDIA, "kanban-in-use.gif"));
      await save(page, join(ARTICLE, "drawer.png"));
      await page.evaluate("document.querySelector('.ek-drawer').close()");

      await page.click(".ek-seg button[data-view=steps]");
      await page.sleep(250);
      await save(page, join(ARTICLE, "next-steps.png"));
      await page.close();

      page = await open(browser, url, { dark: true }, ready);
      await save(page, join(MEDIA, "kanban-board-dark.png"));
      await save(page, join(ARTICLE, "board-dark.png"));
      await page.close();

      page = await open(browser, url, { width: 390, height: 844, touch: true }, ready);
      await save(page, join(ARTICLE, "phone.png"));
      await page.close();
    });
  },
};

// One picture per other pattern, from its example, for the README.
const READY = "document.querySelector('.ek-main') && document.querySelector('.ek-main').children.length > 1 && !document.querySelector('.ek-loading')";
for (const [name, dir] of [["sankey-funnel", "examples/acquisition-funnel"], ["retention-cohorts", "examples/customer-retention"],
  ["metrics-scorecard", "examples/weekly-scorecard"], ["planning-calendar", "examples/content-calendar"]]) {
  SHOTS[name] = async (browser) => {
    await withExample(dir, async (url) => {
      const page = await open(browser, url, {}, READY);
      await page.sleep(500);
      await save(page, join(MEDIA, `${name}.png`));
      await page.close();
    });
  };
}

const browser = await launch();
try {
  for (const [name, shoot] of Object.entries(SHOTS)) if (name.startsWith(only)) await shoot(browser);
} finally { await browser.close(); }
