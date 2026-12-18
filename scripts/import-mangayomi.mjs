import fs from "node:fs";
import path from "node:path";

const INDEX_URL =
  "https://raw.githubusercontent.com/Mallyd11/mangayomi-anime-extensions/main/anime_index.json";

const res = await fetch(INDEX_URL);
const data = await res.json();
const sources = Array.isArray(data) ? data : data.extensions ?? [];

for (const src of sources) {
  const rawName = src.name || src.id || "source";
  const id = rawName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const dir = path.join(process.cwd(), id);

  let hosts = [];
  if (src.baseUrl) {
    try {
      hosts.push(new URL(src.baseUrl).hostname);
    } catch {}
  }

  fs.mkdirSync(dir, { recursive: true });

  const manifest = {
    id,
    name: rawName,
    version: "0.1.0",
    color: "#6366F1",
    hosts,
    sources: [{ id, name: rawName, kind: "shows" }],
  };
  fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));

  const indexPath = path.join(dir, "index.js");
  if (!fs.existsSync(indexPath)) {
    fs.writeFileSync(
      indexPath,
      `// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "${id}",
  async search(ctx, params) {
    // TODO: Implement search scraper for ${src.baseUrl || rawName}
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
`
    );
  }
}

console.log(`Scaffolded ${sources.length} extensions.`);
