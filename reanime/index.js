// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "reanime",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://reanime.cz
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
