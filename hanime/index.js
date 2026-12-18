// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "hanime",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://hanime.tv
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
