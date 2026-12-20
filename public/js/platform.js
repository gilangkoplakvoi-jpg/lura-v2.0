/* Lapisan platform: satu tempat untuk membedakan APK (Capacitor) dan web. */
const C = window.Capacitor;
export const native = !!(C && C.isNativePlatform && C.isNativePlatform());

export function plugin(name) {
  if (!native) return null;
  try { return (C.Plugins && C.Plugins[name]) || C.registerPlugin(name); } catch (e) { return null; }
}
export const extractor = plugin('LuraExtractor');
export const mediaPlugin = plugin('MediaSession');
export const appPlugin = plugin('App');

export const loginUrl = (provider, mode = 'login') =>
  `/api/auth/start/${provider}?mode=${mode}${native ? '&app=1' : ''}`;

/* login Google di APK berjalan di Chrome, lalu kembali lewat tautan lura2://auth */
export function initDeepLinks() {
  if (!appPlugin) return;
  const SCHEME = 'lura2://auth';
  const handle = url => {
    if (!url || !url.startsWith(SCHEME)) return;
    try {
      if (localStorage.getItem('lura2_dl') === url) return;
      localStorage.setItem('lura2_dl', url);
    } catch (e) {}
    location.href = '/api/auth/ticket?' + (url.split('?')[1] || '');
  };
  try { appPlugin.addListener('appUrlOpen', e => handle(e && e.url)); } catch (e) {}
  try { appPlugin.getLaunchUrl().then(r => handle(r && r.url)).catch(() => {}); } catch (e) {}
}
