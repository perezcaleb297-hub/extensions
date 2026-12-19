// @ts-check
/// <reference path="../extension-api.d.ts" />

const WEB_BASE = 'https://justanime.to';
const API_BASE = 'https://core.justanime.to/api';

const DEFAULT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Referer: `${WEB_BASE}/`,
};

/**
 * Extract an array from common API shapes.
 * @param {any} body
 * @returns {any[]}
 */
function extractItems(body) {
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.results)) return body.results;
  if (Array.isArray(body?.items)) return body.items;
  return [];
}

registerExtension({
  sources: {
    justanime: {
      async search(query, ctx) {
        const q = query.trim();
        if (!q) return [];

        const res = await ctx.http.get(`${API_BASE}/search`, {
          query: { q },
          headers: DEFAULT_HEADERS,
          responseType: 'json',
          allowErrorStatus: true,
        });

        if (!res.ok) {
          throw new SourceError(`JustAnime search failed (${res.status})`, { query: q });
        }

        /** @type {Anime[]} */
        const results = [];
        for (const item of extractItems(res.body)) {
          const id = String(item?.id ?? item?.anilistId ?? item?.slug ?? '').trim();
          const title = String(
            item?.title?.english ??
              item?.title?.romaji ??
              item?.title?.userPreferred ??
              item?.title ??
              item?.name ??
              '',
          ).trim();
          if (!id || !title) continue;

          const year =
            typeof item?.seasonYear === 'number'
              ? item.seasonYear
              : typeof item?.year === 'number'
                ? item.year
                : undefined;

          results.push({
            id,
            title,
            year,
            data: item,
          });
        }
        return results;
      },

      async episodes(anime, _range, ctx) {
        const res = await ctx.http.get(`${API_BASE}/episodes/${encodeURIComponent(anime.id)}`, {
          headers: DEFAULT_HEADERS,
          responseType: 'json',
          allowErrorStatus: true,
        });

        /** @type {Episode[]} */
        const episodes = [];
        if (res.ok) {
          const list = extractItems(res.body);
          for (let i = 0; i < list.length; i++) {
            const ep = list[i];
            const num = Number(ep?.number ?? ep?.episodeNumber ?? ep?.ep ?? i + 1);
            if (!Number.isFinite(num) || num <= 0 || !Number.isInteger(num)) continue;
            const id = String(ep?.id ?? `${anime.id}|${num}`);
            episodes.push({
              number: num,
              id,
              data: ep,
            });
          }
        }

        if (episodes.length === 0) {
          throw new SourceError(`No episodes returned from JustAnime for "${anime.title}"`, {
            animeId: anime.id,
          });
        }
        return episodes;
      },

      async links(anime, episode, ctx) {
        const res = await ctx.http.get(`${API_BASE}/streams`, {
          query: {
            animeId: anime.id,
            episodeId: episode.id,
            ep: episode.number,
          },
          headers: DEFAULT_HEADERS,
          responseType: 'json',
          allowErrorStatus: true,
        });

        /** @type {Link[]} */
        const links = [];
        if (res.ok) {
          const list = extractItems(res.body);
          for (let i = 0; i < list.length; i++) {
            const s = list[i];
            const url = typeof s?.url === 'string' ? s.url : typeof s?.streamUrl === 'string' ? s.streamUrl : undefined;
            const audio = String(s?.category ?? s?.audio ?? s?.type ?? '').toLowerCase().includes('dub')
              ? 'en'
              : 'ja';
            links.push({
              id: String(s?.id ?? s?.server ?? `${episode.id}-${i}`),
              url,
              audio,
              headers: DEFAULT_HEADERS,
              data: s,
            });
          }
        }

        if (links.length === 0) {
          throw new SourceError(`No links found on JustAnime for episode ${episode.number}`, {
            animeId: anime.id,
            episodeId: episode.id,
          });
        }
        return links;
      },
    },
  },
});
