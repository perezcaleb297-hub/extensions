// @ts-check
/// <reference path="../extension-api.d.ts" />

const WEB_BASE = 'https://justanime.to';
const API_BASE = 'https://core.justanime.to/api';

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  'Origin': WEB_BASE,
  'Referer': `${WEB_BASE}/`,
};

function extractItems(body) {
  if (Array.isArray(body)) return body;
  if (!body || typeof body !== 'object') return [];
  for (const key of ['data', 'results', 'items', 'anime', 'shows']) {
    if (Array.isArray(body[key])) return body[key];
    if (body[key] && typeof body[key] === 'object') {
      for (const nested of ['data', 'results', 'items', 'list']) {
        if (Array.isArray(body[key][nested])) return body[key][nested];
      }
    }
  }
  return [];
}

function parseJsonSafe(body) {
  if (body && typeof body === 'object') return body;
  if (typeof body !== 'string') return null;
  const trimmed = body.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
}

registerExtension({
  sources: {
    justanime: {
      async search(query, ctx) {
        const q = typeof query === 'string' ? query.trim() : String(query?.title ?? query?.q ?? '').trim();
        if (!q) return [];

        const res = await ctx.http.get(`${API_BASE}/search`, {
          query: { q },
          headers: BROWSER_HEADERS,
          allowErrorStatus: true,
        });

        if (res.status === 403 || res.status === 429) {
          ctx.log?.warning?.('JustAnime API blocked request', { status: res.status, query: q });
          return [];
        }

        if (!res.ok) {
          throw new SourceError(`JustAnime search failed (${res.status})`, {
            status: res.status,
            query: q,
          });
        }

        const parsed = parseJsonSafe(res.body);
        if (!parsed) return [];

        const results = [];
        for (const item of extractItems(parsed)) {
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
          headers: BROWSER_HEADERS,
          allowErrorStatus: true,
        });

        const episodes = [];
        if (res.ok) {
          const parsed = parseJsonSafe(res.body);
          const list = extractItems(parsed);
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
          headers: BROWSER_HEADERS,
          allowErrorStatus: true,
        });

        const links = [];
        if (res.ok) {
          const parsed = parseJsonSafe(res.body);
          const list = extractItems(parsed);
          for (let i = 0; i < list.length; i++) {
            const s = list[i];
            const url =
              typeof s?.url === 'string'
                ? s.url
                : typeof s?.streamUrl === 'string'
                  ? s.streamUrl
                  : undefined;
            if (!url) continue;
            const audio = String(s?.category ?? s?.audio ?? s?.type ?? '')
              .toLowerCase()
              .includes('dub')
              ? 'en'
              : 'ja';
            links.push({
              id: String(s?.id ?? s?.server ?? `${episode.id}-${i}`),
              url,
              audio,
              headers: BROWSER_HEADERS,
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
