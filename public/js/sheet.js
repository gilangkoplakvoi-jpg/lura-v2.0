/* Lembar bawah sederhana */
import { $ } from './util.js';
export function openSheet(html) {
  const el = $('#sheet');
  el.innerHTML = `<div class="bd"></div><div class="sh"><div class="grab"></div>${html}</div>`;
  el.classList.add('open');
  el.querySelector('.bd').onclick = closeSheet;
  return el.querySelector('.sh');
}
export function closeSheet() {
  const el = $('#sheet');
  el.classList.remove('open');
  el.innerHTML = '';
}
