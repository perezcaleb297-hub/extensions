const BASE_URL = 'https://www.miruro.to';

class SourceError extends Error {
  constructor(message, metadata = {}) {
    super(message);
    this.name = 'SourceError';
    this.metadata = metadata;
  }
}

function extractList(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  for (const key of ['episodes', 'data', 'items', 'results', 'sources', 'streams', 'links']) {
    if (Array.isArray(payload[key])) return payload[key];
    if (payload[key] && typeof payload[key] === 'object') {
      for (const nested of ['episodes', 'items', 'results', 'list', 'sources', 'streams', 'links']) {
        if (Array.isArray(payload[key][nested])) return payload[key][nested];
      }
    }
  }
  return [];
}

function tryParseJson(body) {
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

function resolveUrl(href, fallbackBase = BASE_URL) {
  if (!href) return '';
  try {
    return new URL(href, fallbackBase).toString();
  } catch {
    return href;
  }
}

const miruro = {
  async search(query, ctx) {
    const q = typeof query === 'string' ? query : (query?.title ?? query?.q ?? '');
    if (!String(q).trim()) return [];

    const pageRes = await ctx.http.get(`${BASE_URL}/search`, {
      query: { q },
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        Referer: `${BASE_URL}/`,
      },
      allowErrorStatus: true,
    });

    if (pageRes.status === 403 || pageRes.status === 429) {
      ctx.log?.warning?.('Miruro search blocked by host/WAF', { status: pageRes.status, q });
      return [];
    }

    if (!pageRes.ok) {
      throw new SourceError(`Miruro search failed (${pageRes.status})`, { status: pageRes.status, q });
    }

    const parsedJson = tryParseJson(pageRes.body);
    if (parsedJson) {
      const items = extractList(parsedJson);
      return items
        .map((item, idx) => {
          const title = item.title?.english || item.title?.romaji || item.title || item.name || '';
          const id = String(item.id ?? item.slug ?? item.malId ?? item.anilistId ?? idx);
          const href = item.url || item.href || `/anime/${encodeURIComponent(id)}`;
          if (!title) return null;
          return { id, title: String(title).trim(), data: { href } };
        })
        .filter(Boolean);
    }

    const html = typeof pageRes.body === 'string' ? pageRes.body : '';
    const doc = await ctx.html.parse(html);
    const cards = await doc.select('a[href*="/watch"], a[href*="/anime/"]', {
      fields: { href: '@href', title: '@text' },
    });

    const results = [];
    const seen = new Set();
    for (const card of cards) {
      const href = card.fields?.href ?? '';
      const title = (card.fields?.title ?? '').trim();
      if (!href || !title) continue;
      const cleanPath = href.split('?')[0].split('/').filter(Boolean);
      const id = cleanPath.pop() ?? href;
      const key = `${id}::${title.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({ id, title, data: { href } });
    }
    return results;
  },

  async episodes(anime, _range, ctx) {
    const animeId = String(anime?.id ?? '');
    const episodes = [];

    if (animeId) {
      const apiRes = await ctx.http.get(`${BASE_URL}/api/episodes/${encodeURIComponent(animeId)}`, {
        headers: {
          Accept: 'application/json, text/plain, */*',
          Referer: `${BASE_URL}/`,
        },
        allowErrorStatus: true,
      });

      if (apiRes.ok) {
        const parsed = tryParseJson(apiRes.body);
        if (parsed) {
          const raw = extractList(parsed);
          for (let i = 0; i < raw.length; i++) {
            const ep = raw[i];
            if (!ep || typeof ep !== 'object') continue;
            const epNum = Number(ep.number ?? ep.episode ?? i + 1);
            episodes.push({
              id: String(ep.id ?? ep.episodeId ?? `${animeId}-ep-${epNum}`),
              number: Number.isFinite(epNum) ? epNum : i + 1,
              title: String(ep.title || ep.name || `Episode ${Number.isFinite(epNum) ? epNum : i + 1}`).trim(),
              data: {
                href: ep.url || ep.href || anime?.data?.href || '',
                episodeId: ep.id ?? ep.episodeId ?? null,
                number: Number.isFinite(epNum) ? epNum : i + 1,
              },
            });
          }
          if (episodes.length > 0) return episodes;
        }
      }
    }

    const pageUrl = resolveUrl(anime?.data?.href || `/anime/${encodeURIComponent(animeId)}`);
    if (!pageUrl) return episodes;

    const pageRes = await ctx.http.get(pageUrl, {
      headers: {
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      allowErrorStatus: true,
    });

    if (pageRes.ok && typeof pageRes.body === 'string') {
      const doc = await ctx.html.parse(pageRes.body);
      const links = await doc.select('a[href*="/watch"], a[href*="episode"]', {
        fields: { href: '@href', title: '@text' },
      });

      const seen = new Set();
      let counter = 1;
      for (const item of links) {
        const href = item.fields?.href ?? '';
        if (!href) continue;
        const resolved = resolveUrl(href, pageUrl);
        if (seen.has(resolved)) continue;
        seen.add(resolved);

        const label = (item.fields?.title ?? '').trim();
        const match = label.match(/(d+(?:.d+)?)/);
        const epNum = match ? Number(match[1]) : counter;

        episodes.push({
          id: resolved,
          number: Number.isFinite(epNum) ? epNum : counter,
          title: label || `Episode ${counter}`,
          data: {
            href: resolved,
            number: Number.isFinite(epNum) ? epNum : counter,
          },
        });
        counter += 1;
      }
    }

    return episodes;
  },

  async links(_anime, episode, ctx) {
    const targetUrl = resolveUrl(episode?.data?.href || episode?.id || '');
    if (!targetUrl) return [];

    const res = await ctx.http.get(targetUrl, {
      headers: {
        Accept: 'application/json, text/html, */*',
      },
      allowErrorStatus: true,
    });

    if (!res.ok) return [];

    const parsed = tryParseJson(res.body);
    if (parsed) {
      const list = extractList(parsed);
      return list
        .map((s, idx) => {
          const url = s?.url || s?.file || s?.src || s?.link || '';
          if (!url) return null;
          return {
            id: String(s.id ?? `stream-${idx}`),
            url: resolveUrl(url, targetUrl),
            audio: String(s?.category ?? s?.audio ?? s?.type ?? '').toLowerCase().includes('dub') ? 'en' : 'ja',
          };
        })
        .filter(Boolean);
    }

    if (typeof res.body === 'string') {
      const m3u8Matches = [...res.body.matchAll(/https?://[^s"'<>\]+.m3u8[^s"'<>\]*/gi)];
      if (m3u8Matches.length > 0) {
        return m3u8Matches.map((m, idx) => ({
          id: `hls-${idx}`,
          url: m[0],
          audio: 'ja',
        }));
      }
    }

    return [];
  },
};

registerExtension({
  sources: {
    miruro,
  },
});
