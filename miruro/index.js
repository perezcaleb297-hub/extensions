// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "miruro",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://www.miruro.to
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
