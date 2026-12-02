/**
 * Lightweight Stale-While-Revalidate (SWR) localStorage cache helpers.
 * Enables 0ms instant rendering of counts, charts, and lists on repeat visits
 * while fresh data syncs in the background.
 */

const CACHE_PREFIX = 'tiwtn_swr_';

export const getSWRCache = (key, maxAgeMs = 1000 * 60 * 60 * 24) => {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (maxAgeMs && parsed.ts && Date.now() - parsed.ts > maxAgeMs) {
      return null;
    }
    return parsed.data ?? null;
  } catch {
    return null;
  }
};

export const setSWRCache = (key, data) => {
  try {
    localStorage.setItem(
      `${CACHE_PREFIX}${key}`,
      JSON.stringify({ ts: Date.now(), data })
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
};
