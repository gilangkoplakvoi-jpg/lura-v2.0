/* Kartu notifikasi dan tombol layar kunci. APK: plugin MediaSession. Web: navigator.mediaSession. */
import { native, mediaPlugin } from './platform.js';
import { S, subscribe, onTick, current, play, pause, next, prev, seek } from './player.js';
import { big } from './api.js';

const ACTIONS = {
  play: () => play(),
  pause: () => pause(),
  nexttrack: () => next(),
  previoustrack: () => prev(),
  seekto: d => { if (d && d.seekTime != null) seek(d.seekTime); }
};
const abs = u => { try { return new URL(u, location.href).href; } catch (e) { return u; } };
const art = t => (t && t.thumb ? [{ src: abs(big(t.thumb, 512)), sizes: '512x512', type: '' }] : []);

export function initMediaSession() {
  let lastId = '', lastPlaying = null, lastPos = 0;

  if (native && mediaPlugin) {
    const call = (m, a) => { try { const r = mediaPlugin[m](...a); if (r && r.catch) r.catch(() => {}); } catch (e) {} };
    Object.keys(ACTIONS).forEach(k => call('setActionHandler', [{ action: k }, d => { try { ACTIONS[k](d || {}); } catch (e) {} }]));
    subscribe(() => {
      const t = current();
      if (t && t.videoId !== lastId) {
        lastId = t.videoId;
        call('setMetadata', [{ title: t.title || '', artist: t.artist || '', album: '', artwork: art(t) }]);
      }
      if (lastPlaying !== S.playing) {
        lastPlaying = S.playing;
        call('setPlaybackState', [{ playbackState: S.playing ? 'playing' : 'paused' }]);
      }
    });
    onTick((p, d) => {
      const n = Date.now();
      if (!S.playing || !d || n - lastPos < 1000) return;
      lastPos = n;
      call('setPositionState', [{ duration: d, playbackRate: 1, position: Math.min(p, d) }]);
    });
    return;
  }

  if (!('mediaSession' in navigator)) return;
  const ms = navigator.mediaSession;
  Object.keys(ACTIONS).forEach(k => { try { ms.setActionHandler(k, d => ACTIONS[k](d || {})); } catch (e) {} });

  /* elemen senyap menjaga kartu notifikasi Chrome tetap ada saat suara datang dari pemutar YouTube */
  let keeper = null;
  const wav = () => {
    const rate = 8000, n = rate * 10, b = new ArrayBuffer(44 + n), v = new DataView(b);
    const s = (o, x) => { for (let i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i)); };
    s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVE'); s(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    s(36, 'data'); v.setUint32(40, n, true);
    new Uint8Array(b, 44).fill(128);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  };
  let offTimer = 0;
  subscribe(() => {
    const t = current();
    if (t && t.videoId !== lastId) {
      lastId = t.videoId;
      try { ms.metadata = new MediaMetadata({ title: t.title || '', artist: t.artist || '', artwork: art(t) }); } catch (e) {}
    }
    try { ms.playbackState = S.playing ? 'playing' : 'paused'; } catch (e) {}
    clearTimeout(offTimer);
    if (S.playing && S.engine === 'yt') {
      if (!keeper) { keeper = new Audio(); keeper.loop = true; keeper.src = wav(); }
      if (keeper.paused) keeper.play().catch(() => {});
    } else if (keeper && !keeper.paused) {
      offTimer = setTimeout(() => { if (!S.playing) keeper.pause(); }, 12000);
    }
  });
  onTick((p, d) => {
    const n = Date.now();
    if (!S.playing || !d || n - lastPos < 1000 || !ms.setPositionState) return;
    lastPos = n;
    try { ms.setPositionState({ duration: d, playbackRate: 1, position: Math.min(p, d) }); } catch (e) {}
  });
}
