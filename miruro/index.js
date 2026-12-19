// @ts-check
/// <reference path="../extension-api.d.ts" />

const BASE_URL = 'https://www.miruro.to';

/**
 * Safely extract a list of anime items from a JSON payload or HTML fallback.
 * @param {any} payload
 * @returns {any[]}
 */
function extractList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

/**
 * Normalize raw items into Senpwai `Anime` records.
 * @param {any[]} items
 * @returns {Anime[]}
 */
function toAnimeList(items) {
  /** @type {Anime[]} */
  const out = [];
  for (const item of items) {
    const id = String(item?.id ?? item?.slug ?? item?.anilistId ?? item?.malId ?? '').trim();
    const title = String(
      item?.title?.english ??
        item?.title?.romaji ??
        item?.title?.userPreferred ??
        item?.title ??
        item?.name ??
        '',
    ).trim();
    if (!id || !title) continue;

    /** @type {string[]} */
    const altTitles = [];
    if (typeof item?.title === 'object' && item.title) {
      for (const v of Object.values(item.title)) {
        if (typeof v === 'string' && v.trim() && v.trim() !== title) {
          altTitles.push(v.trim());
        }
      }
    }
    if (Array.isArray(item?.synonyms)) {
      for (const s of item.synonyms) {
        if (typeof s === 'string' && s.trim()) altTitles.push(s.trim());
      }
    }

    const year = typeof item?.year === 'number' ? item.year : undefined;
    out.push({
      id,
      title,
      altTitles: altTitles.length ? altTitles : undefined,
      year,
      data: item,
    });
  }
  return out;
}

registerExtension({
  sources: {
    miruro: {
      async search(query, ctx) {
        const q = query.trim();
        if (!q) return [];

        const apiRes = await ctx.http.get(`${BASE_URL}/api/search`, {
          query: { q },
          responseType: 'json',
          allowErrorStatus: true,
        });

        if (apiRes.ok) {
          const parsed = toAnimeList(extractList(apiRes.body));
          if (parsed.length > 0) return parsed;
        }

        const pageRes = await ctx.http.get(`${BASE_URL}/search`, {
          query: { q },
          allowErrorStatus: true,
        });
        if (!pageRes.ok) {
          throw new SourceError(`Miruro search failed (${pageRes.status})`);
        }

        const doc = await ctx.html.parse(pageRes.body);
        const cards = await doc.select('a[href*="/watch"], a[href*="/anime/"]', {
          fields: { href: '@href', title: '@text' },
        });

        /** @type {Anime[]} */
        const results = [];
        for (const card of cards) {
          const href = card.fields.href ?? '';
          const title = (card.fields.title ?? '').trim();
          if (!href || !title) continue;
          const id = href.split('?')[0].split('/').filter(Boolean).pop() ?? href;
          results.push({ id, title, data: { href } });
        }
        return results;
      },

      async episodes(anime, _range, ctx) {
        const res = await ctx.http.get(`${BASE_URL}/api/episodes/${encodeURIComponent(anime.id)}`, {
          responseType: 'json',
          allowErrorStatus: true,
        });

        /** @type {Episode[]} */
        const episodes = [];
        if (res.ok) {
          const raw = extractList(res.body);
          for (let i = 0; i < raw.length; i++) {
            const ep = raw[i];
            const num = Number(ep?.number ?? ep?.episode ?? ep?.ep ?? i + 1);
            if (!Number.isFinite(num) || num <= 0 || !Number.isInteger(num)) continue;
            const epId = String(ep?.id ?? ep?.episodeId ?? `${anime.id}-ep-${num}`);
            episodes.push({ number: num, id: epId, data: ep });
          }
        }

        if (episodes.length === 0) {
          throw new SourceError(`No episodes returned from Miruro for "${anime.title}"`, {
            animeId: anime.id,
          });
        }
        return episodes;
      },

      async links(anime, episode, ctx) {
        const res = await ctx.http.get(`${BASE_URL}/api/sources`, {
          query: {
            animeId: anime.id,
            episodeId: episode.id,
            ep: episode.number,
          },
          responseType: 'json',
          allowErrorStatus: true,
        });

        /** @type {Link[]} */
        const links = [];
        if (res.ok) {
          const raw = extractList(res.body);
          for (let i = 0; i < raw.length; i++) {
            const src = raw[i];
            const url = typeof src?.url === 'string' ? src.url : typeof src?.file === 'string' ? src.file : undefined;
            const audio =
              src?.dub === true || String(src?.type ?? '').toLowerCase() === 'dub'
                ? 'en'
                : 'ja';
            links.push({
              id: String(src?.id ?? `${episode.id}-${i}`),
              url,
              audio,
              headers: { Referer: `${BASE_URL}/` },
              data: src,
            });
          }
        }

        if (links.length === 0) {
          throw new SourceError(`No stream/download links found on Miruro for episode ${episode.number}`, {
            animeId: anime.id,
            episodeId: episode.id,
          });
        }
        return links;
      },
    },
  },
});
