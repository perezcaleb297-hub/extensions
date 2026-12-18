// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "senshi",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://senshi.to
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
