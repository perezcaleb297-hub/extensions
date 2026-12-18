// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "anichi",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://anichi.to
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
