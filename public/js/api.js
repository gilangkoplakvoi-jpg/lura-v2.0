import { secs } from './util.js';

const cache = new Map();
export async function get(path, ttl = 0) {
  const c = cache.get(path);
  if (ttl && c && Date.now() - c.t < ttl) return c.v;
  const r = await fetch('/api/' + path);
  let j = null;
  try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw new Error((j && j.error) || String(r.status));
  if (ttl) cache.set(path, { t: Date.now(), v: j });
  return j;
}
export async function post(path, body) {
  const r = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  let j = null;
  try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw new Error((j && j.error) || String(r.status));
  return j;
}

export const thumbOf = o => {
  const t = (o && (o.thumbnails || (o.thumbnail && o.thumbnail.thumbnails))) || o.thumbnail;
  if (Array.isArray(t) && t.length) return t[t.length - 1].url || '';
  return typeof t === 'string' ? t : '';
};
export const big = (u, n = 544) => !u ? '' :
  u.replace(/=w\d+-h\d+[^&?]*$/, `=w${n}-h${n}-l90-rj`).replace(/=s\d+[^&?]*$/, `=s${n}`);
export const artistOf = o =>
  (o.artists && o.artists.length ? o.artists.map(a => a.name).filter(Boolean).join(', ') : (o.artist && o.artist.name) || (typeof o.artist === 'string' ? o.artist : '') || '');

export const toTrack = (o, fb) => ({
  videoId: o.videoId,
  title: o.title || o.name || '',
  artist: artistOf(o) || o.byline || '',
  thumb: thumbOf(o) || fb || '',
  dur: o.duration || o.length || '',
  vtype: o.videoType || ''
});

/* jenis kartu: song | album | artist | playlist */
export function kindOf(o) {
  const rt = String(o.resultType || o.category || '').toLowerCase();
  if (o.videoId && rt !== 'video') return 'song';
  if (o.videoId) return 'song';
  if (/artist/.test(rt) || (o.browseId || '').startsWith('UC')) return 'artist';
  if (/album|single|ep/.test(rt) || (o.browseId || '').startsWith('MPRE') || o.audioPlaylistId) return 'album';
  if (o.playlistId || /playlist/.test(rt)) return 'playlist';
  if (o.browseId) return 'album';
  return 'song';
}
export function idOf(o, k) {
  if (k === 'playlist') return String(o.playlistId || o.browseId || '').replace(/^VL/, '');
  return o.browseId || o.channelId || '';
}
export const durSecs = t => (t && t.dur ? secs(t.dur) : 0);
