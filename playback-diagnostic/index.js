// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "playback-diagnostic",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://example.invalid
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
