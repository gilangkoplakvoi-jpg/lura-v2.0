/* Data lokal di perangkat: pengaturan, favorit, playlist, riwayat. */
const P = 'lura2_';
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(P + k)); return v ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} };

const subs = new Set();
export const onData = fn => { subs.add(fn); return () => subs.delete(fn); };
const fire = () => subs.forEach(f => { try { f(); } catch (e) {} });

export const SKINS = [
  { id: 'kaca', name: 'Kaca gelap', color: '#0e0f12' },
  { id: 'sampul', name: 'Warna sampul', color: '#1a0f0b' },
  { id: 'terang', name: 'Minimal terang', color: '#f5f3ee' }
];
export const settings = Object.assign({ skin: 'kaca', official: true }, load('set', {}));
export function applySkin() {
  const id = SKINS.some(s => s.id === settings.skin) ? settings.skin : 'kaca';
  document.documentElement.dataset.skin = id;
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = SKINS.find(s => s.id === id).color;
}
export function setSetting(k, v) {
  settings[k] = v;
  save('set', settings);
  if (k === 'skin') applySkin();
  fire();
}

let favs = load('fav', []);
export const getFavs = () => favs;
export const isFav = id => favs.some(t => t.videoId === id);
export function toggleFav(t) {
  if (!t || !t.videoId) return false;
  if (isFav(t.videoId)) favs = favs.filter(x => x.videoId !== t.videoId);
  else favs = [slim(t), ...favs];
  save('fav', favs);
  fire();
  return isFav(t.videoId);
}
const slim = t => ({ videoId: t.videoId, title: t.title, artist: t.artist, thumb: t.thumb, dur: t.dur, vtype: t.vtype || '' });

let pls = load('pl', []);
export const getPlaylists = () => pls;
export const getPlaylist = id => pls.find(p => p.id === id);
export function createPlaylist(name, first) {
  const arr = Array.isArray(first) ? first : (first ? [first] : []);
  const p = { id: 'p' + Date.now().toString(36), name: (name || 'Playlist baru').slice(0, 60), tracks: arr.map(slim) };
  pls = [p, ...pls];
  save('pl', pls);
  fire();
  return p;
}
export function addToPlaylist(id, t) {
  const p = getPlaylist(id);
  if (!p || p.tracks.some(x => x.videoId === t.videoId)) return false;
  p.tracks.push(slim(t));
  save('pl', pls);
  fire();
  return true;
}
export function removeFromPlaylist(id, vid) {
  const p = getPlaylist(id);
  if (!p) return;
  p.tracks = p.tracks.filter(x => x.videoId !== vid);
  save('pl', pls);
  fire();
}
export function deletePlaylist(id) {
  pls = pls.filter(p => p.id !== id);
  save('pl', pls);
  fire();
}
export function renamePlaylist(id, name) {
  const p = getPlaylist(id);
  if (p && name) { p.name = name.slice(0, 60); save('pl', pls); fire(); }
}

let recents = load('rec', []);
export const getRecents = () => recents;
export function pushRecent(t) {
  if (!t || !t.videoId) return;
  recents = [slim(t), ...recents.filter(x => x.videoId !== t.videoId)].slice(0, 30);
  save('rec', recents);
}

export const lyricPicks = load('lpick', {});
export function setLyricPick(vid, v) {
  if (v) lyricPicks[vid] = v; else delete lyricPicks[vid];
  save('lpick', lyricPicks);
}
