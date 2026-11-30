// Tesla (Fleet API) via workeren: bilens batteri og opladning, start/stop og ladegrænse.
// Udvikler-appens nøgler og login ligger kun i workeren. Workeren henter sparsomt, fordi Tesla tager betaling pr. kald.
import { workerFetch, hasProxy } from './util.js';

export const state = { status: null, car: null, at: 0, err: '', busy: false, cmdBusy: '' };

async function call(path, body) {
  const r = await workerFetch('/tesla/' + path, body ? { method: 'POST', body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => ({}));
  if (j && j.error && !j.car) throw new Error(j.error);
  return j;
}

export async function status() { if (!hasProxy()) return null; state.status = await call('status'); return state.status; }
export async function saveApp(id, secret) { await call('app', { id, secret }); return status(); }
export async function register() { await call('register', {}); return status(); }
export async function startLogin() { const j = await call('login-url', { returnTo: location.href.split('#')[0] }); location.href = j.url; }
export async function logout(all) { await workerFetch('/tesla/logout' + (all ? '?all=1' : ''), { method: 'POST', body: '{}' }); state.car = null; state.at = 0; return status(); }

// Skærmen spørger højst hvert 2. minut – workeren svarer fra sin egen gemte kopi, indtil det er tid til at spørge Tesla igen
export async function load(force = false) {
  if (!hasProxy() || state.busy) return false;
  if (!force && state.at && Date.now() - state.at < 2 * 60000) return false;
  state.busy = true;
  try {
    const j = await call('data' + (force ? '?force=1' : ''));
    state.car = j.car || null; state.dataAt = j.at || 0; state.err = j.error || ''; state.at = Date.now(); return true;
  } catch (e) { state.err = e.message; state.at = Date.now() - 60000; return true; } finally { state.busy = false; }
}

export async function cmd(c, extra = {}) {
  state.cmdBusy = c;
  try { await call('cmd', { cmd: c, ...extra }); state.at = 0; await load(true); } finally { state.cmdBusy = ''; }
}

// Kørende opladning: kWh fordelt på timer (til pris)
export const session = () => (state.car && state.car.sess && state.car.sess.cur) || null;
export const sessions = () => (state.car && state.car.sess && state.car.sess.done) || [];
