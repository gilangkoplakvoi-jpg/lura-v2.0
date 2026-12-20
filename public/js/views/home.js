import { get, toTrack } from '../api.js';
import { esc, icon } from '../util.js';
import { getFavs, getRecents } from '../data.js';
import { getMe } from '../account.js';
import { bind, railHTML, reg, skel } from '../parts.js';

const MOODS = [['Santai', 'lagu santai'], ['Semangat', 'lagu semangat'], ['Fokus', 'musik fokus belajar'], ['Galau', 'lagu galau'], ['Pesta', 'lagu pesta']];

function trackRail(title, tracks) {
  if (!tracks.length) return '';
  const k = reg(tracks);
  const cards = tracks.map((t, i) => `<button class="card" data-list="${k}" data-i="${i}"><div class="img" style="background-image:url('${esc(t.thumb)}')"></div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></button>`).join('');
  return `<div class="sec"><h2>${esc(title)}</h2></div><div class="rail">${cards}</div>`;
}

export async function home(root) {
  const h = new Date().getHours();
  const hi = h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
  root.innerHTML = `<header class="top"><h1 id="hi">${hi}<span class="sub">Apa yang ingin kamu dengar hari ini?</span></h1></header>
    <div class="chips">${MOODS.map(m => `<button class="chip" data-go="#/search?q=${encodeURIComponent(m[1])}">${m[0]}</button>`).join('')}</div>
    <div id="rec">${trackRail('Dengarkan lagi', getRecents().slice(0, 12))}</div>
    <div id="recs"><div class="sec"><h2>Rekomendasi untukmu</h2></div>${skel(4)}</div>`;
  bind(root);
  getMe().then(m => {
    const el = root.querySelector('#hi');
    if (el && m && m.user) el.firstChild.textContent = `${hi}, ${m.user.display}`;
  });
  const seeds = [...new Set(getFavs().map(t => (t.artist || '').split(',')[0].trim()).filter(Boolean))].slice(0, 3);
  try {
    const d = await get('recommend?seeds=' + encodeURIComponent(seeds.join('|')), 300000);
    const box = root.querySelector('#recs');
    if (!box) return;
    const html = (d.sections || []).map(s => railHTML(s.title, s.contents)).join('');
    box.innerHTML = html || '<p class="msg">Belum ada rekomendasi. Coba cari lagu dulu.</p>';
  } catch (e) {
    const box = root.querySelector('#recs');
    if (box) box.innerHTML = '<p class="msg">Rekomendasi gagal dimuat. Periksa koneksi.</p>';
  }
}
