// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "anidap",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://anidap.lol
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
