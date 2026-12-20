/* Potongan tampilan bersama: kartu, baris lagu, dan penanganan ketukan. */
import { esc, icon, toast, $ } from './util.js';
import { thumbOf, big, kindOf, idOf, toTrack, artistOf } from './api.js';
import { playList, enqueue } from './player.js';
import { isFav, toggleFav, getPlaylists, createPlaylist, addToPlaylist } from './data.js';
import { openSheet, closeSheet } from './sheet.js';

const lists = new Map();
let lid = 0;
export function reg(tracks) {
  const k = 'l' + (++lid);
  lists.set(k, tracks);
  if (lists.size > 40) lists.delete(lists.keys().next().value);
  return k;
}
const bg = u => (u ? `style="background-image:url('${esc(u)}')"` : '');

export function rowHTML(t, k, i) {
  return `<div class="row" data-list="${k}" data-i="${i}" data-v="${esc(t.videoId)}">
    <div class="th" ${bg(t.thumb)}></div>
    <div class="tx"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div>
    <div class="ac"><button class="ib ${isFav(t.videoId) ? 'on' : ''}" data-fav aria-label="Suka">${icon('heart', isFav(t.videoId) ? 'f' : '')}</button><button class="ib" data-add aria-label="Tambah ke playlist">${icon('plus')}</button><span class="du">${esc(t.dur || '')}</span></div>
  </div>`;
}
export const listHTML = tracks => {
  const k = reg(tracks);
  return `<div class="list">${tracks.map((t, i) => rowHTML(t, k, i)).join('')}</div>`;
};

/* kartu untuk hasil API (lagu, album, artis, playlist) */
export function cardOf(o, k, i) {
  const kind = kindOf(o);
  const img = thumbOf(o);
  if (kind === 'song') {
    const t = toTrack(o);
    return `<button class="card" data-list="${k}" data-i="${i}"><div class="img" ${bg(big(img, 300))}></div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></button>`;
  }
  const id = idOf(o, kind);
  const go = { artist: '#/ar/', album: '#/al/', playlist: '#/pl/' }[kind] + encodeURIComponent(id);
  const sub = kind === 'artist' ? 'Artis' : (o.author && (o.author.name || o.author)) || artistOf(o) || o.year || (kind === 'album' ? 'Album' : 'Playlist');
  return `<button class="card ${kind === 'artist' ? 'round' : ''}" data-go="${esc(go)}"><div class="img" ${bg(big(img, 300))}></div><b>${esc(o.title || o.name || o.artist || '')}</b><small>${esc(typeof sub === 'string' ? sub : '')}</small></button>`;
}
export function railHTML(title, items) {
  if (!items || !items.length) return '';
  const songs = items.filter(o => kindOf(o) === 'song').map(o => toTrack(o));
  const k = songs.length ? reg(songs) : '';
  let si = 0;
  const cards = items.map(o => cardOf(o, k, kindOf(o) === 'song' ? si++ : 0)).join('');
  return `<div class="sec"><h2>${esc(title)}</h2></div><div class="rail">${cards}</div>`;
}

/* sheet tambah ke playlist */
export function addSheet(t) {
  const pls = getPlaylists();
  const sh = openSheet(`<h3>Simpan ke playlist</h3><p class="sub">${esc(t.title)}</p>
    ${pls.map(p => `<button class="opt" data-pl="${esc(p.id)}"><span class="tx"><b>${esc(p.name)}</b><small>${p.tracks.length} lagu</small></span></button>`).join('')}
    <button class="opt" data-q="1"><span class="tx"><b>Tambah ke antrean</b><small>Putar setelah lagu ini</small></span></button>
    <input class="inp" id="npl" maxlength="60" placeholder="Nama playlist baru">
    <button class="btn pri" data-new="1">${icon('plus')}Buat dan simpan</button>`);
  sh.onclick = e => {
    const pl = e.target.closest('[data-pl]');
    if (pl) { toast(addToPlaylist(pl.dataset.pl, t) ? 'Ditambahkan' : 'Sudah ada di playlist itu'); return closeSheet(); }
    if (e.target.closest('[data-q]')) { enqueue(t, true); toast('Akan diputar berikutnya'); return closeSheet(); }
    if (e.target.closest('[data-new]')) {
      const name = ($('#npl') || {}).value || '';
      if (!name.trim()) return toast('Isi nama playlist dulu');
      createPlaylist(name.trim(), t);
      toast('Playlist dibuat');
      closeSheet();
    }
  };
}

/* penanganan ketukan umum di dalam satu tampilan */
export function bind(root, extra) {
  root.onclick = e => {
    if (extra && extra(e) === true) return;
    const row = e.target.closest('[data-list]');
    const track = row && (lists.get(row.dataset.list) || [])[+row.dataset.i];
    if (e.target.closest('[data-fav]') && track) {
      const on = toggleFav(track);
      const b = e.target.closest('[data-fav]');
      b.classList.toggle('on', on);
      b.innerHTML = icon('heart', on ? 'f' : '');
      return;
    }
    if (e.target.closest('[data-add]') && track) return addSheet(track);
    if (row && track) return playList(lists.get(row.dataset.list), +row.dataset.i);
    const go = e.target.closest('[data-go]');
    if (go) location.hash = go.dataset.go;
  };
}
export const skel = (n = 4) => `<div class="rail">${Array.from({ length: n }, () => '<div class="card"><div class="img skl"></div></div>').join('')}</div>`;
