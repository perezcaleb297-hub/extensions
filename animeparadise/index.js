// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "animeparadise",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://animeparadise.moe
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
