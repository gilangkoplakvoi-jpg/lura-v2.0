import { esc, icon, toast } from '../util.js';
import { getFavs, getPlaylists, createPlaylist } from '../data.js';
import { bind, listHTML } from '../parts.js';

let tab = 'fav';
export function library(root) {
  const favs = getFavs(), pls = getPlaylists();
  const body = tab === 'fav'
    ? (favs.length ? listHTML(favs) : '<p class="msg">Belum ada lagu favorit. Ketuk ikon hati di daftar lagu.</p>')
    : `<div class="pad"><button class="btn" data-new>${icon('plus')}Playlist baru</button></div>
       ${pls.length ? `<div class="grid" style="margin-top:16px">${pls.map(p => `<button class="card" data-go="#/my/${esc(p.id)}"><div class="img" style="background-image:url('${esc((p.tracks[0] || {}).thumb || '')}')"></div><b>${esc(p.name)}</b><small>${p.tracks.length} lagu</small></button>`).join('')}</div>` : '<p class="msg">Belum ada playlist. Buat satu, atau simpan album dan playlist dari hasil pencarian.</p>'}`;
  root.innerHTML = `<header class="top"><h1>Pustaka</h1></header>
    <div class="chips" style="margin-bottom:12px"><button class="chip ${tab === 'fav' ? 'on' : ''}" data-tab="fav">Favorit${favs.length ? ' · ' + favs.length : ''}</button><button class="chip ${tab === 'pl' ? 'on' : ''}" data-tab="pl">Playlist${pls.length ? ' · ' + pls.length : ''}</button></div>${body}`;
  bind(root, e => {
    const t = e.target.closest('[data-tab]');
    if (t) { tab = t.dataset.tab; library(root); return true; }
    if (e.target.closest('[data-new]')) {
      const n = prompt('Nama playlist baru');
      if (n && n.trim()) { createPlaylist(n.trim()); toast('Playlist dibuat'); library(root); }
      return true;
    }
    return false;
  });
}
