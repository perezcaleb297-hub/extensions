// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "myronix",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://myronix.strangled.net
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
