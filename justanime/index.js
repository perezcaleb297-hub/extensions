// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "justanime",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://justanime.to
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
