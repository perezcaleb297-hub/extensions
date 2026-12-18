// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "1anime",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://1anime.app
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
