/* Mesin pemutar: satu antrean, tiga sumber suara berurutan.
   1) APK: plugin ekstraktor memberi alamat audio langsung dari HP.
   2) Server: /api/audio (hanya kalau server melaporkan ytdlp aktif).
   3) Pemutar YouTube tertanam (cadangan terakhir). */
import { get } from './api.js';
import { native, extractor } from './platform.js';
import { toast, timeout } from './util.js';
import { durSecs } from './api.js';
import { settings, pushRecent } from './data.js';

export const S = {
  queue: [], index: -1, playing: false, loading: false,
  pos: 0, dur: 0, shuffle: false, repeat: 0, engine: '', err: ''
};
const subs = new Set(), ticks = new Set();
export const subscribe = fn => { subs.add(fn); return () => subs.delete(fn); };
export const onTick = fn => { ticks.add(fn); return () => ticks.delete(fn); };
const emit = () => subs.forEach(f => { try { f(S); } catch (e) { console.error(e); } });
export const current = () => S.queue[S.index] || null;

let aud = null, yt = null, ytReady = false, ytWaiters = [];
let seq = 0, played = new Set(), hist = [], errCount = 0, caps = { ytdlp: false };

export function init() {
  aud = document.getElementById('aud');
  aud.volume = 1;
  get('capabilities').then(c => { caps = c || caps; }).catch(() => {});
  aud.addEventListener('playing', () => { if (S.engine !== 'aud') return; errCount = 0; S.playing = true; S.loading = false; emit(); });
  aud.addEventListener('pause', () => { if (S.engine !== 'aud' || aud.ended) return; S.playing = false; emit(); });
  aud.addEventListener('waiting', () => { if (S.engine !== 'aud') return; S.loading = true; emit(); });
  aud.addEventListener('canplay', () => { if (S.engine === 'aud' && S.loading) { S.loading = false; emit(); } });
  aud.addEventListener('ended', () => { if (S.engine === 'aud') onEnded(); });
  setInterval(tick, 250);
}

function tick() {
  let p = 0, d = 0;
  if (S.engine === 'aud' && aud) { p = aud.currentTime || 0; d = aud.duration || 0; }
  else if (S.engine === 'yt' && ytReady) {
    try { p = yt.getCurrentTime() || 0; d = yt.getDuration() || 0; } catch (e) {}
  }
  if (!Number.isFinite(d) || d <= 0) d = durSecs(current());
  S.pos = p; S.dur = d;
  ticks.forEach(f => { try { f(p, d); } catch (e) {} });
}

/* ---------- pemutar YouTube tertanam ---------- */
function ensureYt() {
  if (yt && ytReady) return Promise.resolve(true);
  return new Promise(res => {
    ytWaiters.push(res);
    const create = () => {
      if (yt) return;
      yt = new window.YT.Player('yt', {
        width: '200', height: '112',
        playerVars: { playsinline: 1, rel: 0, controls: 0 },
        events: {
          onReady: () => { ytReady = true; ytWaiters.splice(0).forEach(f => f(true)); },
          onStateChange: e => {
            if (S.engine !== 'yt') return;
            const st = e.data, Y = window.YT.PlayerState;
            if (st === Y.PLAYING) { errCount = 0; S.playing = true; S.loading = false; }
            else if (st === Y.PAUSED) S.playing = false;
            else if (st === Y.BUFFERING) S.loading = true;
            else if (st === Y.ENDED) { S.playing = false; onEnded(); return; }
            emit();
          },
          onError: () => { if (S.engine === 'yt') fail('YouTube menolak lagu ini'); }
        }
      });
    };
    if (window.YT && window.YT.Player) create();
    else if (!document.getElementById('yt-api')) {
      const s = document.createElement('script');
      s.id = 'yt-api';
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => ytWaiters.splice(0).forEach(f => f(false));
      document.head.appendChild(s);
      window.onYouTubeIframeAPIReady = create;
    }
    setTimeout(() => { if (!ytReady) ytWaiters.splice(0).forEach(f => f(false)); }, 12000);
  });
}

/* ---------- sumber audio ---------- */
async function audioUrl(t) {
  if (native && extractor) {
    try {
      const r = await extractor.resolve({ id: t.videoId, ua: navigator.userAgent });
      return r.url;
    } catch (e) {
      S.err = String((e && e.message) || e).replace(/\s+/g, ' ').slice(0, 110);
      return null;
    }
  }
  if (caps.ytdlp) return '/api/audio/' + t.videoId;
  return null;
}
function waitPlaying(ms) {
  return new Promise(res => {
    const done = v => { clearTimeout(tm); aud.removeEventListener('playing', ok); aud.removeEventListener('error', bad); res(v); };
    const ok = () => done(true), bad = () => done(false);
    const tm = setTimeout(() => done(false), ms);
    aud.addEventListener('playing', ok);
    aud.addEventListener('error', bad);
  });
}
async function startAudio(t, my) {
  const url = await audioUrl(t);
  if (my !== seq) return true;
  if (!url) return false;
  S.engine = 'aud';
  aud.src = url;
  aud.play().catch(() => {});
  const ok = await waitPlaying(20000);
  if (my !== seq) return true;
  if (!ok) {
    if (!S.err) S.err = 'audio tidak bisa dibuka (kode ' + (aud.error ? aud.error.code : '?') + ')';
    aud.removeAttribute('src');
    aud.load();
  }
  return ok;
}
async function startYt(t, my) {
  const ok = await ensureYt();
  if (my !== seq) return;
  if (!ok) return fail(S.err || 'pemutar YouTube tidak bisa dimuat');
  S.engine = 'yt';
  try { yt.loadVideoById(t.videoId); } catch (e) { fail('pemutar YouTube error'); }
}

/* ---------- versi official ---------- */
const needsOfficial = t =>
  settings.official && t && !t._off && (t.vtype === 'MUSIC_VIDEO_TYPE_UGC' || t.vtype === 'MUSIC_VIDEO_TYPE_OMV');
async function swapOfficial(t, my) {
  const q = `official?vid=${encodeURIComponent(t.videoId)}&title=${encodeURIComponent(t.title || '')}&artist=${encodeURIComponent(t.artist || '')}&dur=${durSecs(t)}`;
  const r = await timeout(get(q).catch(() => null), 6000, null);
  if (my !== seq) return;
  const i = S.queue.indexOf(t);
  if (i < 0) return;
  if (r && r.videoId) {
    S.queue[i] = Object.assign({}, t, { videoId: r.videoId, title: r.title || t.title, artist: r.artist || t.artist, thumb: r.thumb || t.thumb, dur: r.dur || t.dur, vtype: r.vtype || 'MUSIC_VIDEO_TYPE_ATV', _off: 1, orig: t.videoId });
  } else {
    S.queue[i] = Object.assign({}, t, { _off: 1 });
  }
}

/* ---------- memuat lagu ---------- */
function stopAll() {
  try { if (aud) { aud.pause(); aud.removeAttribute('src'); aud.load(); } } catch (e) {}
  try { if (yt && ytReady) yt.stopVideo(); } catch (e) {}
  S.engine = ''; S.err = ''; S.playing = false; S.pos = 0; S.dur = 0;
}
async function load() {
  let t = current();
  if (!t) return;
  const my = ++seq;
  stopAll();
  S.loading = true;
  document.body.classList.add('has-track');
  emit();
  if (needsOfficial(t)) {
    await swapOfficial(t, my);
    if (my !== seq) return;
    t = current();
    emit();
  }
  pushRecent(t);
  const ok = await startAudio(t, my);
  if (my !== seq) return;
  if (!ok) await startYt(t, my);
}
function fail(why) {
  const t = current();
  errCount++;
  S.loading = false;
  S.playing = false;
  emit();
  if (errCount > 2) {
    toast('Beberapa lagu berturut-turut gagal' + (why ? ' (' + why + ')' : '') + '. Periksa koneksi lalu coba lagi.');
    return;
  }
  toast('Lagu tidak bisa diputar' + (why ? ' (' + why + ')' : '') + ', dilewati');
  const n = pickNext(false);
  if (n >= 0 && t) go(n); else if (n < 0) emit();
}

/* ---------- antrean ---------- */
function go(i, push = true) {
  if (push && S.index >= 0) hist.push(S.index);
  S.index = i;
  load();
}
export function playList(list, i = 0) {
  const tracks = list.filter(x => x && x.videoId);
  if (!tracks.length) return;
  const t = list[i];
  S.queue = tracks.map(x => Object.assign({}, x));
  S.index = Math.max(0, tracks.findIndex(x => x.videoId === (t && t.videoId)));
  hist = []; played = new Set(); errCount = 0;
  load();
}
export function playIndex(i) { if (i >= 0 && i < S.queue.length) go(i); }
export function enqueue(t, next = false) {
  if (!t || !t.videoId) return;
  if (!S.queue.length) return playList([t], 0);
  if (next) S.queue.splice(S.index + 1, 0, Object.assign({}, t));
  else S.queue.push(Object.assign({}, t));
  emit();
}
export function removeAt(i) {
  if (i === S.index || i < 0 || i >= S.queue.length) return;
  S.queue.splice(i, 1);
  if (i < S.index) S.index--;
  emit();
}
function pickNext(auto) {
  const n = S.queue.length;
  if (!n) return -1;
  if (S.shuffle) {
    played.add(S.index);
    let left = [...Array(n).keys()].filter(i => !played.has(i));
    if (!left.length) {
      if (S.repeat === 2 || !auto) {
        played = new Set([S.index]);
        left = [...Array(n).keys()].filter(i => i !== S.index);
        return left.length ? left[Math.floor(Math.random() * left.length)] : S.index;
      }
      return -1;
    }
    return left[Math.floor(Math.random() * left.length)];
  }
  if (S.index < n - 1) return S.index + 1;
  return S.repeat === 2 ? 0 : -1;
}
function onEnded() {
  if (S.repeat === 1) { seek(0); play(); return; }
  const n = pickNext(true);
  if (n >= 0) go(n); else { S.playing = false; emit(); }
}
export function next() {
  const n = pickNext(false);
  if (n >= 0) go(n); else toast('Ini lagu terakhir di antrean');
}
export function prev() {
  if (S.pos > 4) return seek(0);
  if (hist.length) go(hist.pop(), false);
  else if (S.index > 0) go(S.index - 1, false);
  else seek(0);
}

/* ---------- kontrol ---------- */
export function play() {
  if (S.engine === 'aud') aud.play().catch(() => {});
  else if (S.engine === 'yt' && ytReady) { try { yt.playVideo(); } catch (e) {} }
  else if (!S.loading && current()) load();
}
export function pause() {
  if (S.engine === 'aud') aud.pause();
  else if (S.engine === 'yt' && ytReady) { try { yt.pauseVideo(); } catch (e) {} }
}
export const toggle = () => (S.playing ? pause() : play());
export function seek(sec) {
  sec = Math.max(0, sec || 0);
  if (S.engine === 'aud') { try { aud.currentTime = sec; } catch (e) {} }
  else if (S.engine === 'yt' && ytReady) { try { yt.seekTo(sec, true); } catch (e) {} }
  S.pos = sec;
}
export function setShuffle(v) { S.shuffle = !!v; played = new Set(); emit(); }
export function cycleRepeat() { S.repeat = (S.repeat + 1) % 3; emit(); return S.repeat; }
