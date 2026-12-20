import { esc, icon, toast } from '../util.js';
import { settings, setSetting, SKINS } from '../data.js';
import { getMe, logout } from '../account.js';
import { loginUrl, native } from '../platform.js';
import { bind } from '../parts.js';

export async function settingsView(root) {
  const me = await getMe();
  const u = me && me.user;
  const g = me && me.providers && me.providers.google;
  root.innerHTML = `<header class="top"><h1>Pengaturan</h1></header>
    <div class="sec"><h2>Akun</h2></div>
    <div class="set">
      <div class="srow"><div class="tx"><b>${u ? esc(u.display) : 'Belum masuk'}</b><small>${u ? '@' + esc(u.name) : 'Masuk untuk menyimpan akunmu di server'}</small></div>
        ${u ? '<button class="btn" data-do="out">Keluar</button>' : (g ? '<button class="btn pri" data-do="in">Masuk dengan Google</button>' : '<small>Login belum disiapkan</small>')}</div>
    </div>
    <div class="sec"><h2>Tampilan</h2></div>
    <div class="set"><div class="skins">${SKINS.map(s => `<button class="skin ${settings.skin === s.id ? 'on' : ''}" data-sk="${s.id}"><i class="${s.id}-i"></i>${esc(s.name)}</button>`).join('')}</div></div>
    <div class="sec"><h2>Pemutaran</h2></div>
    <div class="set">
      <div class="srow"><div class="tx"><b>Utamakan versi official</b><small>Ganti unggahan penggemar dengan rilisan resminya, supaya lirik pas</small></div><button class="sw ${settings.official ? 'on' : ''}" data-do="official" role="switch" aria-checked="${settings.official}" aria-label="Utamakan versi official"></button></div>
    </div>
    <div class="sec"><h2>Tentang</h2></div>
    <div class="set">
      <div class="srow"><div class="tx"><b>Versi</b><small>LURA Baru 0.1 · tahap fondasi</small></div></div>
      <div class="srow"><div class="tx"><b>Pencipta</b><small>gilangnp X Claude Ai</small></div></div>
      <div class="srow"><div class="tx"><b>Platform</b><small>${native ? 'Aplikasi Android' : 'Web'}</small></div></div>
    </div>`;
  bind(root, e => {
    const sk = e.target.closest('[data-sk]');
    if (sk) {
      setSetting('skin', sk.dataset.sk);
      root.querySelectorAll('.skin').forEach(x => x.classList.toggle('on', x === sk));
      return true;
    }
    const d = e.target.closest('[data-do]');
    if (!d) return false;
    if (d.dataset.do === 'official') {
      setSetting('official', !settings.official);
      d.classList.toggle('on', settings.official);
      d.setAttribute('aria-checked', String(settings.official));
      toast(settings.official ? 'Versi official diutamakan' : 'Versi asli dipakai apa adanya');
    } else if (d.dataset.do === 'in') location.href = loginUrl('google', 'login');
    else if (d.dataset.do === 'out') { logout().then(() => settingsView(root)); toast('Sudah keluar'); }
    return true;
  });
}
