import { get, kindOf, toTrack } from '../api.js';
import { esc, icon, debounce } from '../util.js';
import { bind, listHTML, railHTML } from '../parts.js';

const FILTERS = [['', 'Semua'], ['songs', 'Lagu'], ['albums', 'Album'], ['artists', 'Artis'], ['playlists', 'Playlist']];
let lastQ = '', lastF = '';

export async function search(root, params) {
  let q = params.get('q') || lastQ, f = params.get('f') ?? lastF;
  root.innerHTML = `<header class="top"><h1>Cari</h1></header>
    <label class="search">${icon('search')}<input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Lagu, artis, album, playlist" value="${esc(q)}"></label>
    <div class="chips" id="fl">${FILTERS.map(x => `<button class="chip ${x[0] === f ? 'on' : ''}" data-f="${x[0]}">${x[1]}</button>`).join('')}</div>
    <div id="res"></div>`;
  bind(root, e => {
    const c = e.target.closest('[data-f]');
    if (!c) return false;
    f = c.dataset.f;
    root.querySelectorAll('#fl .chip').forEach(x => x.classList.toggle('on', x === c));
    run();
    return true;
  });
  const box = root.querySelector('#res');
  const input = root.querySelector('#q');
  let seq = 0;
  async function run() {
    q = input.value.trim();
    lastQ = q; lastF = f;
    if (!q) { box.innerHTML = '<p class="msg">Ketik judul lagu, nama artis, atau album.</p>'; return; }
    const my = ++seq;
    box.innerHTML = '<p class="msg">Mencari…</p>';
    try {
      const res = await get(`search?q=${encodeURIComponent(q)}${f ? '&filter=' + f : ''}`, 120000);
      if (my !== seq) return;
      const songs = [], albums = [], artists = [], pls = [];
      (Array.isArray(res) ? res : []).forEach(o => {
        const k = kindOf(o);
        if (k === 'song') { if (o.videoId) songs.push(toTrack(o)); }
        else if (k === 'album') albums.push(o);
        else if (k === 'artist') artists.push(o);
        else pls.push(o);
      });
      let html = '';
      if (songs.length) html += `<div class="sec"><h2>Lagu</h2></div>${listHTML(f ? songs : songs.slice(0, 10))}`;
      html += railHTML('Artis', artists) + railHTML('Album', albums) + railHTML('Playlist', pls);
      box.innerHTML = html || '<p class="msg">Tidak ada hasil.</p>';
    } catch (e) {
      if (my === seq) box.innerHTML = '<p class="msg">Pencarian gagal. Periksa koneksi lalu coba lagi.</p>';
    }
  }
  const later = debounce(run, 450);
  input.addEventListener('input', later);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { input.blur(); run(); } });
  if (q) run(); else input.focus();
}
