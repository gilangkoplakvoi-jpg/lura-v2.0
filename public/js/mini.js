import { $, esc, icon } from './util.js';
import { S, subscribe, onTick, current, toggle, next } from './player.js';
import { openFull } from './full.js';

export function initMini() {
  const el = $('#mini');
  el.innerHTML = `<div class="th" id="mnTh"></div><div class="tx" id="mnTx"><b id="mnT"></b><small id="mnA"></small></div>
    <button class="ib" data-a="toggle" id="mnP" aria-label="Putar atau jeda">${icon('play', 'f')}</button>
    <button class="ib" data-a="next" aria-label="Berikutnya">${icon('next', 'f')}</button><div class="bar" id="mnBar"></div>`;
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (b) { b.dataset.a === 'toggle' ? toggle() : next(); return; }
    if (e.target.closest('#mnTh,#mnTx')) openFull();
  });
  let shown = '';
  subscribe(() => {
    const t = current();
    if (!t) return;
    if (t.videoId !== shown) {
      shown = t.videoId;
      $('#mnT').textContent = t.title;
      $('#mnA').textContent = t.artist;
      $('#mnTh').style.backgroundImage = t.thumb ? `url("${t.thumb}")` : 'none';
    }
    $('#mnP').innerHTML = icon(S.playing ? 'pause' : 'play', 'f');
    el.classList.toggle('load', S.loading && !S.playing);
    document.querySelectorAll('.row[data-v]').forEach(r => r.classList.toggle('cur', r.dataset.v === t.videoId));
  });
  onTick((p, d) => { $('#mnBar').style.width = d ? Math.min(100, p / d * 100) + '%' : '0'; });
}
