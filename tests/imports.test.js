import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function getFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    return entry.isDirectory() ? getFiles(path) : [path];
  });
}

test("all local JavaScript imports point to existing files", () => {
  const files = [
    ...getFiles(join(root, "src")).filter((path) => path.endsWith(".js")),
    ...getFiles(join(root, "tests")).filter((path) => path.endsWith(".js")),
    join(root, "service-worker.js")
  ];

  const importPattern = /(?:import\s+(?:[^"']*?\s+from\s+)?|export\s+[^"']*?\s+from\s+)["']([^"']+)["']/g;

  for (const file of files) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(importPattern)) {
      const specifier = match[1];
      if (!specifier.startsWith(".")) continue;
      const target = resolve(dirname(file), specifier);
      assert.ok(existsSync(target), `${file} imports missing file: ${specifier}`);
    }
  }
});

test("HTML links to the local stylesheet and app entry point", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  assert.match(html, /rel="stylesheet" href="\.\/src\/ui\/styles\.css"/);
  assert.match(html, /type="module" src="\.\/src\/main\.js"/);
});

test("PWA manifest icons and app shell files exist", () => {
  const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
  assert.ok(manifest.icons.length > 0, "PWA manifest must include at least one icon");

  for (const icon of manifest.icons) {
    assert.ok(existsSync(join(root, icon.src.replace(/^\.\//, ""))), `Missing PWA icon: ${icon.src}`);
  }

  const serviceWorker = readFileSync(join(root, "service-worker.js"), "utf8");
  const appShell = [...serviceWorker.matchAll(/"\.\/([^"]+)"/g)].map((match) => match[1]);

  for (const file of appShell) {
    assert.ok(existsSync(join(root, file)), `Missing service-worker asset: ${file}`);
  }

  const fallback = readFileSync(join(root, "404.html"), "utf8");
  assert.match(fallback, /Ai-roleplay-bot/);
  assert.match(fallback, /encodeURIComponent/);
});
