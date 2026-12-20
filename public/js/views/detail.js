import { get, thumbOf, big, toTrack, artistOf } from '../api.js';
import { esc, icon, toast } from '../util.js';
import { bind, listHTML, railHTML } from '../parts.js';
import { playList, setShuffle } from '../player.js';
import { getPlaylist, createPlaylist, deletePlaylist, renamePlaylist } from '../data.js';

const back = `<button class="ib" data-back aria-label="Kembali">${icon('back')}</button>`;
const shell = (inner) => `<header class="top">${back}</header>${inner}`;

function heroHTML({ img, title, sub, round, acts }) {
  return `<div class="hero ${round ? 'round' : ''}"><div class="art" style="background-image:url('${esc(big(img, 600))}')"></div>
    <h1>${esc(title)}</h1><p>${esc(sub || '')}</p><div class="act">${acts}</div></div>`;
}
const actsHTML = (extra = '') => `<button class="btn pri" data-do="play">${icon('play', 'f')}Putar</button><button class="btn" data-do="shuffle">${icon('shuffle')}Acak</button>${extra}`;

function wire(root, getTracks, extra) {
  bind(root, e => {
    if (e.target.closest('[data-back]')) { history.length > 1 ? history.back() : (location.hash = '#/home'); return true; }
    const d = e.target.closest('[data-do]');
    if (!d) return extra ? extra(e) : false;
    const tracks = getTracks();
    if (d.dataset.do === 'play') { setShuffle(false); playList(tracks, 0); return true; }
    if (d.dataset.do === 'shuffle') { setShuffle(true); playList(tracks, Math.floor(Math.random() * tracks.length)); return true; }
    return extra ? extra(e) : false;
  });
}

export async function detail(root, kind, id) {
  root.innerHTML = shell('<p class="msg">Memuat…</p>');
  wire(root, () => []);
  let d;
  try { d = await get(`${kind === 'ar' ? 'artist' : kind === 'al' ? 'album' : 'playlist'}/${encodeURIComponent(id)}`, 300000); }
  catch (e) { root.innerHTML = shell('<p class="msg">Gagal dimuat. Periksa koneksi lalu coba lagi.</p>'); wire(root, () => []); return; }

  if (kind === 'ar') {
    const songs = ((d.songs && d.songs.results) || []).filter(o => o.videoId).map(o => toTrack(o, thumbOf(d)));
    const albums = (d.albums && d.albums.results) || [];
    const singles = (d.singles && d.singles.results) || [];
    root.innerHTML = shell(heroHTML({ img: thumbOf(d), title: d.name || '', sub: 'Artis', round: true, acts: actsHTML() })
      + (songs.length ? `<div class="sec"><h2>Lagu populer</h2></div>${listHTML(songs)}` : '')
      + railHTML('Album', albums) + railHTML('Single', singles));
    wire(root, () => songs);
    return;
  }
  const art = thumbOf(d);
  const sub = kind === 'al' ? [artistOf(d), d.year].filter(Boolean).join(' · ') : (d.author && (d.author.name || d.author)) || '';
  const tracks = (d.tracks || []).filter(o => o.videoId).map(o => {
    const t = toTrack(o, art);
    if (!t.artist) t.artist = artistOf(d);
    return t;
  });
  root.innerHTML = shell(heroHTML({ img: art, title: d.title || '', sub: `${sub}${sub ? ' · ' : ''}${tracks.length} lagu`, acts: actsHTML(`<button class="btn" data-do="save">${icon('plus')}Simpan</button>`) })
    + (tracks.length ? listHTML(tracks) : '<p class="msg">Tidak ada lagu yang bisa diputar.</p>'));
  wire(root, () => tracks, e => {
    if (e.target.closest('[data-do="save"]')) {
      createPlaylist(d.title || 'Playlist', tracks);
      toast('Disimpan ke Pustaka');
      return true;
    }
    return false;
  });
}

/* playlist buatan sendiri (disimpan di perangkat) */
export function mine(root, id) {
  const p = getPlaylist(id);
  if (!p) { root.innerHTML = shell('<p class="msg">Playlist tidak ditemukan.</p>'); wire(root, () => []); return; }
  const first = p.tracks[0];
  root.innerHTML = shell(heroHTML({ img: first ? first.thumb : '', title: p.name, sub: `${p.tracks.length} lagu · di perangkat ini`, acts: actsHTML(`<button class="btn" data-do="rename">${icon('edit')}Ubah nama</button><button class="btn" data-do="del">${icon('trash')}Hapus</button>`) })
    + (p.tracks.length ? listHTML(p.tracks) : '<p class="msg">Playlist masih kosong. Tambahkan lagu dengan tombol + di daftar lagu.</p>'));
  wire(root, () => p.tracks, e => {
    const d = e.target.closest('[data-do]');
    if (!d) return false;
    if (d.dataset.do === 'del') { if (confirm('Hapus playlist ini?')) { deletePlaylist(id); location.hash = '#/library'; } return true; }
    if (d.dataset.do === 'rename') { const n = prompt('Nama playlist', p.name); if (n && n.trim()) { renamePlaylist(id, n.trim()); mine(root, id); } return true; }
    return false;
  });
}
