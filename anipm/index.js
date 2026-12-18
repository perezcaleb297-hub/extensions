// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "anipm",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://ani.pm
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
