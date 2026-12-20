/* Pemutar penuh: sampul, kontrol, lirik besar, antrean. */
import { $, esc, icon, fmt, toast } from './util.js';
import { S, subscribe, onTick, current, toggle, next, prev, seek, setShuffle, cycleRepeat, playIndex, removeAt } from './player.js';
import { big } from './api.js';
import { isFav, toggleFav, lyricPicks } from './data.js';
import { fetchLyrics, renderLyrics, openSources } from './lyrics.js';
import { coverColor } from './color.js';
import { addSheet } from './parts.js';

let mode = 'cover', sync = null, shownId = '', lyrFor = '', seeking = false;
const el = () => $('#full');

export function openFull() {
  if (document.body.classList.contains('full-open')) return;
  document.body.classList.add('full-open');
  try { history.pushState({ full: 1 }, ''); } catch (e) {}
}
export function closeFull() {
  if (!document.body.classList.contains('full-open')) return;
  if (history.state && history.state.full) history.back();
  else document.body.classList.remove('full-open');
}

function setMode(m) {
  mode = m;
  const cover = $('#fpCover'), pane = $('#fpPane');
  cover.hidden = m !== 'cover';
  pane.hidden = m === 'cover';
  $('#fpLyr').classList.toggle('on', m === 'lyrics');
  $('#fpQ').classList.toggle('on', m === 'queue');
  $('#fpSrc').hidden = m !== 'lyrics';
  $('#fpHead').textContent = m === 'lyrics' ? 'Lirik' : m === 'queue' ? 'Antrean' : 'Sedang diputar';
  if (m === 'lyrics') loadLyrics(true);
  else if (m === 'queue') renderQueue();
  else $('#fpNote').textContent = '';
}

async function loadLyrics(force) {
  const t = current();
  const pane = $('#fpPane');
  if (!t || mode !== 'lyrics') return;
  const key = t.videoId + '|' + JSON.stringify(lyricPicks[t.videoId] || '');
  if (!force && key === lyrFor) return;
  lyrFor = key;
  sync = null;
  pane.innerHTML = '<p class="msg">Memuat lirik…</p>';
  const d = await fetchLyrics(t);
  if (current() !== t || mode !== 'lyrics') return;
  sync = renderLyrics(pane, d, sec => seek(sec));
  $('#fpNote').textContent = d && d.source ? 'Lirik dari ' + d.source + (d.warn ? ' · mungkin bukan versi lagu ini' : '') : '';
  if (sync) sync(S.pos, true);
}

function renderQueue() {
  const pane = $('#fpPane');
  if (mode !== 'queue') return;
  pane.innerHTML = '<div style="padding:8px 0 24px">' + S.queue.map((t, i) =>
    `<div class="qrow ${i === S.index ? 'cur' : ''}" data-q="${i}"><div class="th" style="background-image:url('${esc(t.thumb)}')"></div><div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div>${i === S.index ? '' : `<button class="ib" data-rm="${i}" aria-label="Hapus dari antrean">${icon('x')}</button>`}</div>`).join('') + '</div>';
  const cur = pane.querySelector('.qrow.cur');
  if (cur) pane.scrollTop = Math.max(0, cur.offsetTop - 80);
}

function paint() {
  const t = current();
  const root = el();
  if (!t) return;
  $('#fpPlay').innerHTML = icon(S.playing ? 'pause' : 'play', 'f');
  $('#fpPlay').classList.toggle('load', S.loading && !S.playing);
  document.body.classList.toggle('paused', !S.playing);
  $('#fpShuf').classList.toggle('on', S.shuffle);
  $('#fpRep').classList.toggle('on', S.repeat > 0);
  $('#fpRep').innerHTML = icon('repeat') + (S.repeat === 1 ? '<span style="position:absolute;font-size:9px;font-weight:600;margin:-2px 0 0 -14px">1</span>' : '');
  $('#fpFav').classList.toggle('on', isFav(t.videoId));
  $('#fpFav').innerHTML = icon('heart', isFav(t.videoId) ? 'f' : '');
  const msg = S.loading && !S.playing ? 'Menyiapkan audio…' : (!S.playing && !S.loading && S.err && !S.engine ? 'Gagal diputar' : '');
  if (mode === 'cover') $('#fpNote').textContent = msg;
  if (t.videoId !== shownId) {
    shownId = t.videoId;
    $('#fpTitle').textContent = t.title;
    $('#fpArtist').textContent = t.artist;
    const u = t.thumb ? `url("${big(t.thumb, 700)}")` : 'none';
    $('#fpCover').style.backgroundImage = u;
    root.style.setProperty('--cv', u);
    coverColor(big(t.thumb, 64), t.title).then(c => document.documentElement.style.setProperty('--cover', c));
    if (mode === 'lyrics') loadLyrics(true);
  }
  if (mode === 'queue') renderQueue();
}

export function initFull() {
  const root = el();
  root.innerHTML = `<div class="bg"></div>
    <div class="fp-top"><button class="ib" data-a="close" aria-label="Tutup pemutar">${icon('down')}</button><span id="fpHead">Sedang diputar</span><span style="width:40px"></span></div>
    <div class="fp-stage"><div class="fp-cover" id="fpCover"></div><div class="fp-pane" id="fpPane" hidden></div></div>
    <div class="fp-meta"><div class="tx"><b id="fpTitle"></b><span id="fpArtist"></span></div><button class="ib" data-a="fav" id="fpFav" aria-label="Suka">${icon('heart')}</button></div>
    <div class="fp-seek"><input type="range" id="fpSeek" min="0" max="1000" value="0" aria-label="Posisi lagu"><div class="fp-times"><span id="fpPos">0:00</span><span id="fpDur">0:00</span></div></div>
    <div class="fp-ctl"><button class="ib" data-a="shuffle" id="fpShuf" aria-label="Acak">${icon('shuffle')}</button><button class="ib" data-a="prev" aria-label="Sebelumnya">${icon('prev', 'f')}</button><button class="play" data-a="toggle" id="fpPlay" aria-label="Putar atau jeda">${icon('play', 'f')}</button><button class="ib" data-a="next" aria-label="Berikutnya">${icon('next', 'f')}</button><button class="ib" data-a="repeat" id="fpRep" aria-label="Ulangi">${icon('repeat')}</button></div>
    <div class="fp-chips"><button class="chip" data-a="lyrics" id="fpLyr">${icon('lyrics')}Lirik</button><button class="chip" data-a="queue" id="fpQ">${icon('queue')}Antrean</button><button class="chip" data-a="src" id="fpSrc" hidden>${icon('swap')}Sumber lirik</button><button class="chip" data-a="add">${icon('plus')}Simpan</button></div>
    <div class="fp-note" id="fpNote"></div>`;

  root.addEventListener('click', e => {
    const q = e.target.closest('[data-rm]');
    if (q) { removeAt(+q.dataset.rm); return; }
    const row = e.target.closest('[data-q]');
    if (row) { playIndex(+row.dataset.q); return; }
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const t = current();
    switch (b.dataset.a) {
      case 'close': closeFull(); break;
      case 'toggle': toggle(); break;
      case 'next': next(); break;
      case 'prev': prev(); break;
      case 'shuffle': setShuffle(!S.shuffle); toast('Acak ' + (S.shuffle ? 'nyala' : 'mati')); break;
      case 'repeat': { const r = cycleRepeat(); toast('Ulangi: ' + ['mati', 'satu lagu', 'semua lagu'][r]); break; }
      case 'fav': if (t) { toggleFav(t); paint(); } break;
      case 'lyrics': setMode(mode === 'lyrics' ? 'cover' : 'lyrics'); break;
      case 'queue': setMode(mode === 'queue' ? 'cover' : 'queue'); break;
      case 'src': if (t) openSources(t, () => loadLyrics(true)); break;
      case 'add': if (t) addSheet(t); break;
    }
  });
  const sk = $('#fpSeek');
  sk.addEventListener('input', () => {
    seeking = true;
    sk.style.setProperty('--p', sk.value / 10 + '%');
    $('#fpPos').textContent = fmt(S.dur * sk.value / 1000);
  });
  sk.addEventListener('change', () => { seek(S.dur * sk.value / 1000); seeking = false; });

  window.addEventListener('popstate', () => {
    if (!(history.state && history.state.full)) document.body.classList.remove('full-open');
  });
  subscribe(paint);
  onTick((p, d) => {
    if (!document.body.classList.contains('full-open')) return;
    if (!seeking) {
      sk.value = d ? Math.min(1000, Math.round(p / d * 1000)) : 0;
      sk.style.setProperty('--p', (d ? p / d * 100 : 0) + '%');
      $('#fpPos').textContent = fmt(p);
    }
    $('#fpDur').textContent = fmt(d);
    if (sync) sync(p);
  });
}
