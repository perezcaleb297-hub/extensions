// @ts-check
/// <reference path="../extension-api.d.ts" />

registerExtension({
  id: "animeroute",
  async search(ctx, params) {
    // TODO: Implement search scraper for https://animeroute.site
    return [];
  },
  async getDownloads(ctx, item) {
    // TODO: Implement download/episode link extractor
    return [];
  }
});
