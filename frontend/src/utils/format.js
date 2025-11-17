// src/utils/format.js
// Small formatting helpers for RhythmicTunes

/**
 * formatMs(ms) -> "M:SS" or "H:MM:SS" when long
 * Accepts number (milliseconds) or falsy -> returns '0:00'
 */
export function formatMs(ms) {
  if (!ms && ms !== 0) return '0:00';
  const totalSec = Math.floor(ms / 1000);
  return formatSeconds(totalSec);
}

/**
 * formatSeconds(sec) -> "M:SS" or "H:MM:SS"
 * Accepts number (seconds) or falsy -> returns '0:00'
 */
export function formatSeconds(sec) {
  if (!sec && sec !== 0) return '0:00';
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  const totalMin = Math.floor(sec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);

  if (h > 0) {
    const mm = m.toString().padStart(2, '0');
    return `${h}:${mm}:${s}`;
  }
  return `${m}:${s}`;
}

/**
 * joinArtists(artists)
 * Accepts an array of artist objects (Spotify) or array of strings.
 * Returns "Name1, Name2 & Name3" (ampersand for last if >1)
 */
export function joinArtists(artists) {
  if (!artists) return '';
  if (!Array.isArray(artists)) return String(artists);
  const names = artists.map(a => (typeof a === 'string' ? a : a?.name || '')).filter(Boolean);
  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
}

/**
 * truncate(text, max = 40)
 * Shorten text and add ellipsis if longer than max
 */
export function truncate(text, max = 40) {
  if (!text) return '';
  if (text.length <= max) return text;
  return text.slice(0, max - 1).trimEnd() + '…';
}

/**
 * safeExternalUrl(url)
 * Returns the passed url if it looks safe (starts with http), otherwise null
 */
export function safeExternalUrl(url) {
  try {
    if (!url) return null;
    const u = new URL(url);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
    return null;
  } catch {
    return null;
  }
}
