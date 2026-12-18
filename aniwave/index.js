// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "aniwave",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://aniwave.ms
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
