import { $ } from './util.js';
import { home } from './views/home.js';
import { search } from './views/search.js';
import { library } from './views/library.js';
import { settingsView } from './views/settings.js';
import { detail, mine } from './views/detail.js';

const TAB = { home: 'home', search: 'search', library: 'library', my: 'library', settings: 'settings', account: 'settings' };
let lastTab = 'home';

function parse() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, qs] = h.split('?');
  const parts = (path || 'home').split('/');
  return { name: parts[0] || 'home', id: decodeURIComponent(parts[1] || ''), params: new URLSearchParams(qs || '') };
}
export async function render() {
  const { name, id, params } = parse();
  const view = $('#view');
  if (TAB[name]) lastTab = TAB[name];
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === lastTab));
  window.scrollTo(0, 0);
  try {
    if (name === 'search') await search(view, params);
    else if (name === 'library') library(view);
    else if (name === 'settings' || name === 'account') await settingsView(view);
    else if (name === 'pl' || name === 'al' || name === 'ar') await detail(view, name, id);
    else if (name === 'my') mine(view, id);
    else await home(view);
  } catch (e) {
    console.error(e);
    view.innerHTML = '<p class="msg">Terjadi kesalahan saat memuat halaman. Coba lagi.</p>';
  }
}
export function startRouter() {
  window.addEventListener('hashchange', render);
  render();
}
