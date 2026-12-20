import { applySkin, onData } from './data.js';
import { init as initPlayer } from './player.js';
import { initMediaSession } from './mediasession.js';
import { initFull } from './full.js';
import { initMini } from './mini.js';
import { initDeepLinks } from './platform.js';
import { startRouter } from './router.js';
import { toast } from './util.js';
import { isFav } from './data.js';
import { icon } from './util.js';

applySkin();
initPlayer();
initMediaSession();
initFull();
initMini();
initDeepLinks();

/* pesan dari login Google (server mengarahkan ke /?auth=...&msg=...) */
const sp = new URLSearchParams(location.search);
if (sp.get('msg')) {
  toast(sp.get('msg'));
  history.replaceState(null, '', location.pathname + '#/settings');
}
if (!location.hash) location.hash = '#/home';

/* ikon hati di daftar ikut berubah saat favorit diubah di tempat lain */
onData(() => {
  document.querySelectorAll('.row[data-v] [data-fav]').forEach(b => {
    const on = isFav(b.closest('.row').dataset.v);
    b.classList.toggle('on', on);
    b.innerHTML = icon('heart', on ? 'f' : '');
  });
});
startRouter();
