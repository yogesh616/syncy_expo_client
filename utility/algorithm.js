// algorithm.js
import axios from "axios";

const BASE_URL = "https://jiosaavn-api-privatecvc2.vercel.app";

/* -------------------------------------------------------------------------- */
/*                               API CLIENT                                   */
/* -------------------------------------------------------------------------- */

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  },
});

apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const config = error.config || {};
    config._retryCount = config._retryCount || 0;

    if (
      config._retryCount < 2 &&
      (error.code === "ECONNABORTED" ||
        error.code === "ETIMEDOUT" ||
        !error.response)
    ) {
      config._retryCount++;
      await new Promise((r) => setTimeout(r, 1000 * config._retryCount));
      return apiClient(config);
    }
    return Promise.reject(error);
  }
);

/* -------------------------------------------------------------------------- */
/*                                   CACHE                                    */
/* -------------------------------------------------------------------------- */

const cache = new Map();
const CACHE_TTL = 10 * 60 * 1000;

const getCached = (key) => {
  const item = cache.get(key);
  if (!item) return null;
  if (Date.now() - item.time > CACHE_TTL) {
    cache.delete(key);
    return null;
  }
  return item.data;
};

const setCache = (key, data) =>
  cache.set(key, { data, time: Date.now() });

/* -------------------------------------------------------------------------- */
/*                           LISTENING PROFILES                                */
/* -------------------------------------------------------------------------- */

function extractArtistProfiles(tracks) {
  const map = new Map();

  tracks.forEach((t, index) => {
    (t.primaryArtists || "")
      .split(",")
      .map((a) => a.trim().toLowerCase())
      .filter(Boolean)
      .forEach((artist) => {
        if (!map.has(artist)) {
          map.set(artist, { artist, frequency: 0, lastIndex: index });
        }
        const p = map.get(artist);
        p.frequency++;
        p.lastIndex = Math.min(p.lastIndex, index);
      });
  });

  return [...map.values()].sort(
    (a, b) =>
      b.frequency - a.frequency || a.lastIndex - b.lastIndex
  );
}

function getLanguagePreferences(tracks) {
  const freq = {};
  tracks.forEach((t) => {
    const lang = t.language || "hindi";
    freq[lang] = (freq[lang] || 0) + 1;
  });

  return Object.entries(freq).map(([lang, count]) => ({
    lang,
    weight: count / tracks.length,
  }));
}

/* -------------------------------------------------------------------------- */
/*                             SEARCH HELPERS                                  */
/* -------------------------------------------------------------------------- */

async function searchSongs(key, params) {
  const cached = getCached(key);
  if (cached) return cached;

  try {
    const res = await apiClient.get("/search/songs", { params });
    const data = res.data?.data?.results || [];
    setCache(key, data);
    return data;
  } catch {
    return [];
  }
}

const searchByArtist = (a, l = 15) =>
  searchSongs(`artist_${a}`, { query: a, limit: l, page: 1 });

const searchByQuery = (q, l = 15) =>
  searchSongs(`query_${q}`, { query: q, limit: l, page: 1 });

async function fetchTrendingByLanguage(lang, limit = 15) {
  const key = `trend_${lang}`;
  const cached = getCached(key);
  if (cached) return cached;

  try {
    const modules = await apiClient.get("/modules", {
      params: { language: lang },
    });
    const playlistId = modules.data?.data?.charts?.[0]?.id;
    if (!playlistId) return [];

    const pl = await apiClient.get("/playlists", {
      params: { id: playlistId },
    });

    const songs = pl.data?.data?.songs || [];
    setCache(key, songs);
    return songs.slice(0, limit);
  } catch {
    return [];
  }
}

/* -------------------------------------------------------------------------- */
/*                           SIMILARITY SCORING                                */
/* -------------------------------------------------------------------------- */

function calculateSimilarity(current, candidate, profiles, langPrefs) {
  let score = 0;

  const cArtists = current.primaryArtists
    .toLowerCase()
    .split(",")
    .map((a) => a.trim());

  const kArtists = candidate.primaryArtists
    .toLowerCase()
    .split(",")
    .map((a) => a.trim());

  /* 1. Same artist (35) */
  const same = kArtists.filter((a) => cArtists.includes(a)).length;
  score += Math.min(35, same * 20);

  /* 2. History artist affinity (25) */
  const hist = kArtists.find((a) =>
    profiles.some((p) => p.artist === a)
  );
  if (hist && same === 0) {
    const p = profiles.find((x) => x.artist === hist);
    score += Math.min(25, p.frequency * 4 + (10 - p.lastIndex));
  }

  /* 3. Language preference (15) */
  const lang = langPrefs.find((l) => l.lang === candidate.language);
  if (lang) score += 15 * lang.weight;

  /* 4. Era similarity (10) */
  const diff =
    Math.abs(+candidate.year - +current.year) || 20;
  score += Math.max(0, 10 - diff / 2);

  /* 5. Popularity normalized (10) */
  const plays = parseInt(candidate.playCount || 0);
  score += Math.min(10, (Math.log10(plays + 1) / 8) * 10);

  /* 6. Discovery bonus */
  if (!hist && same === 0) score += 5;

  return Math.min(100, score);
}

/* -------------------------------------------------------------------------- */
/*                             DIVERSIFICATION                                 */
/* -------------------------------------------------------------------------- */

function diversify(list, limit) {
  const res = [];
  const artistCount = {};

  for (const song of list) {
    const main =
      song.primaryArtists.split(",")[0].trim();
    artistCount[main] = artistCount[main] || 0;
    if (artistCount[main] >= 2) continue;

    artistCount[main]++;
    res.push(song);
    if (res.length === limit) break;
  }
  return res;
}

/* -------------------------------------------------------------------------- */
/*                         MAIN RECOMMENDER                                    */
/* -------------------------------------------------------------------------- */

async function getNextSongRecommendations(
  currentSong,
  recentTracks = [],
  count = 20
) {
  const history = [currentSong, ...recentTracks];
  const exclude = new Set(history.map((s) => s.id));

  const artistProfiles = extractArtistProfiles(history);
  const langPrefs = getLanguagePreferences(history);

  const currentArtists = currentSong.primaryArtists
    .split(",")
    .map((a) => a.trim());

  const eraQuery =
    +currentSong.year < 2010
      ? "bollywood romantic melody"
      : "bollywood soulful song";

  const [
    sameArtist,
    historyArtist,
    mood,
    trending,
  ] = await Promise.all([
    Promise.all(
      currentArtists.slice(0, 2).map((a) => searchByArtist(a))
    ).then((r) => r.flat()),
    Promise.all(
      artistProfiles.slice(0, 3).map((a) => searchByArtist(a.artist))
    ).then((r) => r.flat()),
    searchByQuery(eraQuery),
    Promise.all(
      langPrefs.slice(0, 2).map((l) =>
        fetchTrendingByLanguage(l.lang)
      )
    ).then((r) => r.flat()),
  ]);

  const candidates = [
    ...sameArtist,
    ...historyArtist,
    ...mood,
    ...trending,
  ];

  const scored = new Map();

  for (const song of candidates) {
    if (exclude.has(song.id)) continue;
    if (scored.has(song.id)) continue;

    const score = calculateSimilarity(
      currentSong,
      song,
      artistProfiles,
      langPrefs
    );

    scored.set(song.id, {
      ...song,
      score,
    });
  }

  const sorted = [...scored.values()].sort(
    (a, b) => b.score - a.score
  );

  return diversify(sorted, count);
}

/* -------------------------------------------------------------------------- */
/*                                   EXPORTS                                   */
/* -------------------------------------------------------------------------- */

function clearCache() {
  cache.clear();
}


export { getNextSongRecommendations, clearCache };