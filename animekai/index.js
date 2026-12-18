// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "animekai",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://animekaitv.to
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
