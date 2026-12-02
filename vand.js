// Vand (Forsyning Online, fx Morud Vandværk) via workeren. Login ligger kun i workeren.
import { workerFetch, hasProxy } from './util.js';

export const state = { connected: null, data: null, at: 0, err: '', busy: false };

async function call(path, body) {
  const r = await workerFetch('/vand/' + path, body ? { method: 'POST', body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => ({}));
  if (!r.ok && j.error) throw new Error(j.error);
  return j;
}
const take = (j) => {
  state.connected = j.connected !== false; state.err = j.error || '';
  if (j.at || j.hourly || j.daily || j.periods || j.probe) { const m = (a) => (a || []).map((x) => ({ t: new Date(x.t), l: x.v * 1000 })); state.data = { ...j, hourly: m(j.hourly), daily: m(j.daily), periods: m(j.periods), years: (j.years || []).map((x) => ({ y: x.y, l: x.v * 1000 })) }; }
};
export async function connect(username, password) { const j = await call('connect', { username, password }); take(j); state.at = Date.now(); return j; }
export async function disconnect() { await call('disconnect', {}); state.connected = false; state.data = null; }
// Skærmen spørger højst hvert 10. minut (workeren gemmer selv svaret i 15 minutter)
export async function load(force = false) {
  if (!hasProxy() || state.busy) return false;
  if (!force && state.at && Date.now() - state.at < 10 * 60000) return false;
  state.busy = true;
  try { take(await call('data' + (force ? '?force=1' : ''))); state.at = Date.now(); return true; }
  catch (e) { state.err = e.message; state.at = Date.now() - 8 * 60000; return true; } finally { state.busy = false; }
}
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
// Liter pr. dag ud fra dagsdata (fallback: summer timerne)
export function dayLiters(d) {
  const D = state.data; if (!D) return null;
  const x = (D.daily || []).find((y) => sameDay(y.t, d)); if (x) return x.l;
  const hs = (D.hourly || []).filter((y) => sameDay(y.t, d)); return hs.length ? hs.reduce((a, y) => a + y.l, 0) : null;
}
// Løber vandet hele natten? (alle timer kl. 1–5 i nat har forbrug) – tegn på et løbende toilet eller en utæt hane
export function nightLeak() {
  const D = state.data; if (!D || !D.hourly) return null;
  const n = new Date(); n.setHours(0, 0, 0, 0);
  const hs = D.hourly.filter((y) => y.t >= new Date(+n + 3600000) && y.t < new Date(+n + 6 * 3600000));
  if (hs.length < 4) return null;
  return hs.every((y) => y.l > 0.5) ? Math.min(...hs.map((y) => y.l)) : null;
}
