import { get, post } from './api.js';
let me = null, loaded = false;
export async function getMe(force = false) {
  if (loaded && !force) return me;
  try { me = await get('auth/me'); } catch (e) { me = me || { user: null, providers: {} }; }
  loaded = true;
  return me;
}
export async function logout() {
  try { await post('auth/logout', {}); } catch (e) {}
  return getMe(true);
}
