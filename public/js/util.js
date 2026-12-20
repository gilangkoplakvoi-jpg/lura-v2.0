export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const icon = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const fmt = s => {
  s = Math.max(0, Math.floor(Number.isFinite(s) ? s : 0));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
export const secs = d => String(d || '').split(':').reduce((a, x) => a * 60 + (+x || 0), 0);
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const debounce = (fn, ms) => {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
};
let tt;
export function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(tt);
  tt = setTimeout(() => el.classList.remove('on'), 3600);
}
export const timeout = (p, ms, fallback = null) =>
  Promise.race([p, new Promise(r => setTimeout(() => r(fallback), ms))]);
