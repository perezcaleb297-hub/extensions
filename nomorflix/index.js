// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "nomorflix",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://nomorflix.pro
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
