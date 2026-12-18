// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "anikoto",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://anikototv.to
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
