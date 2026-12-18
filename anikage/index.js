// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "anikage",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://anikage.cc
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
