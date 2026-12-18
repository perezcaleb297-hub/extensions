// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "hentaimama",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://hentaimama.io
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
