/* Lirik: ambil dari server (banyak sumber), tampilkan bergaya besar, baris aktif terang. */
import { get } from './api.js';
import { esc, icon, toast } from './util.js';
import { durSecs } from './api.js';
import { lyricPicks, setLyricPick } from './data.js';
import { openSheet, closeSheet } from './sheet.js';

const store = new Map();

export async function fetchLyrics(t) {
  const pick = lyricPicks[t.videoId];
  const key = t.videoId + '|' + (pick ? pick.id : 'auto');
  if (store.has(key)) return store.get(key);
  let d = null;
  try {
    d = pick
      ? await get(`lyr/pick?src=${encodeURIComponent(pick.src)}&id=${encodeURIComponent(pick.id)}`)
      : await get(`lyr/auto?vid=${encodeURIComponent(t.videoId)}&title=${encodeURIComponent(t.title || '')}&artist=${encodeURIComponent(t.artist || '')}&dur=${durSecs(t)}&vtype=${encodeURIComponent(t.vtype || '')}`);
  } catch (e) { d = null; }
  store.set(key, d);
  return d;
}

/* tampilkan ke elemen host; kembalikan fungsi untuk menyorot baris sesuai posisi (detik) */
export function renderLyrics(host, data, onSeek) {
  host.innerHTML = '';
  const lines = data && data.synced && data.lines && data.lines.length ? data.lines : null;
  const plain = !lines && data && data.lyrics ? String(data.lyrics).split('\n') : null;
  if (!lines && !plain) {
    host.innerHTML = '<p class="msg">Lirik belum tersedia untuk lagu ini.</p>';
    return null;
  }
  const wrap = document.createElement('div');
  wrap.className = 'ly' + (lines ? '' : ' plain');
  if (lines) {
    wrap.innerHTML = lines.map((l, i) => `<p data-i="${i}"${l.text ? '' : ' class="gap"'}>${esc(l.text) || '&nbsp;'}</p>`).join('');
    wrap.addEventListener('click', e => {
      const p = e.target.closest('p[data-i]');
      if (p && onSeek) onSeek(lines[+p.dataset.i].t / 1000);
    });
  } else {
    wrap.innerHTML = plain.map(l => (l.trim() ? `<p>${esc(l)}</p>` : '<p class="gap"></p>')).join('');
  }
  host.appendChild(wrap);
  if (!lines) return null;
  const els = [...wrap.children];
  let cur = -1;
  return function sync(posSec, force) {
    const ms = posSec * 1000 + 250;
    let lo = 0, hi = lines.length - 1, i = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (lines[m].t <= ms) { i = m; lo = m + 1; } else hi = m - 1; }
    if (i === cur && !force) return;
    cur = i;
    els.forEach((e, k) => { e.classList.toggle('on', k === i); e.classList.toggle('past', k < i); });
    if (i >= 0) {
      const e = els[i];
      host.scrollTo({ top: e.offsetTop - host.clientHeight * 0.32, behavior: force ? 'auto' : 'smooth' });
    }
  };
}

/* lembar "Sumber lirik": pilih sumber per lagu, dengan status tiap sumber */
export function openSources(t, onChange) {
  const q = `lyr/sources?vid=${encodeURIComponent(t.videoId)}&title=${encodeURIComponent(t.title || '')}&artist=${encodeURIComponent(t.artist || '')}&dur=${durSecs(t)}&vtype=${encodeURIComponent(t.vtype || '')}`;
  const pick = lyricPicks[t.videoId];
  const sh = openSheet(`<h3>Sumber lirik</h3><p class="sub">${esc(t.title || '')}${t.artist ? ' · ' + esc(t.artist) : ''}</p><div id="srcList"><p class="msg">Memeriksa sumber…</p></div>`);
  get(q).then(d => {
    const box = sh.querySelector('#srcList');
    if (!box) return;
    const items = d.items || [];
    box.innerHTML = `<button class="opt" data-auto="1"><span class="tx"><b>Otomatis</b><small>${d.auto ? 'Sekarang: ' + esc(d.auto) : 'Pilih yang terbaik'}</small></span>${pick ? '' : icon('check', 'ck')}</button>`
      + items.map((r, i) => `<button class="opt ${r.state === 'none' ? 'off' : ''}" data-i="${i}"><span class="tx"><b>${esc(r.label)}</b><small>${esc(r.note)}</small></span>${pick && pick.p === r.p ? icon('check', 'ck') : ''}</button>`).join('');
    box.onclick = e => {
      const b = e.target.closest('.opt');
      if (!b) return;
      if (b.dataset.auto) { setLyricPick(t.videoId, null); toast('Lirik: otomatis'); }
      else {
        const r = items[+b.dataset.i];
        if (!r || r.state === 'none') return;
        setLyricPick(t.videoId, { src: 'sx', id: r.id, p: r.p });
        toast('Lirik dari ' + r.label);
      }
      closeSheet();
      onChange && onChange();
    };
  }).catch(() => {
    const box = sh.querySelector('#srcList');
    if (box) box.innerHTML = '<p class="msg">Gagal memeriksa sumber. Coba lagi.</p>';
  });
}
