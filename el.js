// Strøm: elpriser (Energi Data Service) og eget forbrug + nettariffer (Eloverblik) – alt hentes gennem workeren
import { settings, workerFetch } from './util.js';

export const state = { prices: [], area: '', pricesAt: 0, charges: null, chargesAt: 0, usage: [], usageAt: 0, status: null, error: '', usageError: '' };

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const day0 = (d) => { const t = new Date(d); t.setHours(0, 0, 0, 0); return t; };
const addD = (d, n) => { const t = new Date(d); t.setDate(t.getDate() + n); return t; };

// Prisområde: Vestdanmark (DK1) eller Østdanmark (DK2). Automatisk ud fra jeres hjem (Storebælt ≈ 11° Ø).
export function area() {
  const a = (settings.el || {}).area;
  if (a === 'DK1' || a === 'DK2') return a;
  const home = (settings.places || [])[0];
  return home && home.lon > 10.95 ? 'DK2' : 'DK1';
}

// Priser gemmes på skærmen: gamle dage ændrer sig aldrig, så kun de nyeste dage hentes igen.
// Det holder antallet af kald nede – Energi Data Service afviser for mange kald (429).
const PKEY = (ar) => 'easyhome.elprices.' + ar;
function cached(ar) { try { return JSON.parse(localStorage.getItem(PKEY(ar)) || '[]'); } catch (e) { return []; } }
function store(ar, recs) { try { localStorage.setItem(PKEY(ar), JSON.stringify(recs)); } catch (e) { /* fuld eller blokeret */ } }
let backoffUntil = 0;
// Energi Data Service tillader kun 1 kald i minuttet pr. adresse. Skærmen henter derfor først fra jeres server
// (som deler priserne mellem skærmene). Har serveren ingen priser, henter skærmen selv – højst én gang i minuttet,
// også på tværs af genindlæsninger – og deler resultatet med serveren.
async function direct(ar) {
  // Reserve uden server: elprisenligenu.dk – én fil pr. dag (i går, i dag og i morgen)
  const dayFile = (d) => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const res = await Promise.all([-1, 0, 1].map((k) => fetch(`https://www.elprisenligenu.dk/api/v1/prices/${dayFile(addD(new Date(), k))}_${ar}.json`).then((r) => (r.ok ? r.json() : [])).catch(() => [])));
  const recs = res.flat().filter((x) => x && typeof x.DKK_per_kWh === 'number').map((x) => ({ t: new Date(x.time_start).toISOString(), p: x.DKK_per_kWh * 1000 }));
  if (!recs.length) throw new Error('Kunne ikke hente elpriser lige nu');
  workerFetch(`/el/prices?area=${ar}`, { method: 'POST', body: JSON.stringify({ records: recs }) }).catch(() => {});
  return recs;
}
async function fetchRange(ar) {
  let fromServer = null; let err = null;
  try { const j = await (await workerFetch(`/el/prices?area=${ar}`)).json(); if (!j.error) fromServer = j.records || []; else err = j.error; } catch (e) { err = e.message; }
  if (fromServer && fromServer.length) return fromServer;
  try { return await direct(ar); } catch (e) { throw new Error(err && err !== 'NO_PROXY' ? err : e.message); }
}
let inflight = null;
export async function loadPrices(force = false) {
  if (inflight) return inflight; // kun én hentning ad gangen
  inflight = loadPricesNow(force).finally(() => { inflight = null; });
  return inflight;
}
async function loadPricesNow(force) {
  const ar = area();
  if (Date.now() < backoffUntil) return;
  if (ar === state.area && Date.now() - state.pricesAt < (force ? 60000 : 20 * 60000)) return; // også ved "opdater": højst én gang i minuttet
  let have = cached(ar).filter((r) => Date.parse(r.t) > Date.now() - 36 * 86400000); // 35 dage tilbage til at regne forbrugets pris ud
  if (!state.prices.length && have.length) { state.prices = have.map((r) => ({ t: new Date(r.t), spot: r.p / 1000 })); state.area = ar; }
  // Hent fra i går (eller fra hullet i det gemte) til og med i morgen
  const lastDay = have.length ? new Date(have[have.length - 1].t) : null;
  try {
    const fresh = await fetchRange(ar);
    const m = new Map(have.map((r) => [r.t, r])); fresh.filter((r) => r.p !== null && r.p !== undefined).forEach((r) => m.set(new Date(r.t).toISOString(), { t: new Date(r.t).toISOString(), p: r.p }));
    have = [...m.values()].sort((a, b) => Date.parse(a.t) - Date.parse(b.t)); store(ar, have);
    state.prices = have.map((r) => ({ t: new Date(r.t), spot: r.p / 1000 })); // kr/kWh uden moms
    state.area = ar; state.pricesAt = Date.now(); state.error = '';
  } catch (e) {
    if (/429|travlt/.test(e.message)) { backoffUntil = Date.now() + 70000; state.error = 'Energi Data Service har travlt – prøver igen om et minut'; }
    else state.error = e.message;
    if (!state.prices.length) throw new Error(state.error);
  }
}

export async function loadEloverblik(force = false) {
  // Tjek igen hver gang, indtil Eloverblik er forbundet (så en ny token i Cloudflare opdages uden genstart)
  if (!state.status || force || !state.status.configured) { try { state.status = await (await workerFetch('/el/status')).json(); } catch (e) { state.status = { configured: false, error: e.message }; } }
  if (!state.status.configured) return;
  try {
    if (!state.charges || Date.now() - state.chargesAt > 12 * 3600000) { const c = await (await workerFetch('/el/charges')).json(); if (!c.error) { state.charges = c; state.chargesAt = Date.now(); } else state.usageError = c.error; }
    if (force || Date.now() - state.usageAt > 3 * 3600000) {
      // Eloverblik har data til og med i går (nogle gange i forgårs)
      const u = await (await workerFetch(`/el/usage?from=${ymd(addD(new Date(), -32))}&to=${ymd(new Date())}`)).json();
      if (u.error) throw new Error(u.error);
      state.usage = (u.points || []).map((p) => ({ t: new Date(p.t), kwh: p.kwh })); state.usageAt = Date.now(); state.usageError = '';
    }
  } catch (e) { state.usageError = e.message; state.usageAt = Date.now(); }
}

// Nettarif m.m. for et tidspunkt (kr/kWh uden moms) – summen af alle tariffer fra Eloverblik (net, Energinet, elafgift)
function tariffAt(t) {
  const c = state.charges; if (!c || !c.tariffs) return null;
  const h = t.getHours(); const q = h * 4 + Math.floor(t.getMinutes() / 15);
  return c.tariffs.reduce((sum, x) => {
    const p = x.prices || []; if (!p.length) return sum;
    const v = p.length >= 96 ? p[q] : p.length >= 24 ? p[h] : p[0];
    return sum + (+v || 0);
  }, 0);
}
// Hvad en kWh koster alt i alt (kr inkl. moms). Elselskabets tillæg angives inkl. moms, som selskaberne oplyser det.
export const hasTariffs = () => !!(state.charges && state.charges.tariffs && state.charges.tariffs.length);
const num = (v) => +String(v ?? '').replace(',', '.') || 0;
// Aftalen kan skifte pris på en bestemt dato (fx 1. marts 2027): så gælder det nye tillæg og abonnement fra den dag
function terms(t) {
  const e = settings.el || {}; const ch = e.change;
  if (ch && ch.from && t >= new Date(ch.from + 'T00:00:00')) return { markup: num(ch.markup), sub: num(ch.sub) };
  return { markup: num(e.markup), sub: num(e.sub) };
}
export const subscriptionNow = () => terms(new Date()).sub;
export function total(p) {
  const markup = terms(p.t).markup / 100; // øre inkl. moms → kr
  const tar = tariffAt(p.t);
  return (p.spot + (tar || 0)) * 1.25 + markup;
}

// Timepriser for en dag (gennemsnit af kvarterene)
export function hours(day) {
  const a = day0(day).getTime(); const b = a + 86400000;
  const by = new Map();
  state.prices.filter((p) => p.t >= a && p.t < b).forEach((p) => { const h = new Date(p.t); h.setMinutes(0, 0, 0); const k = +h; if (!by.has(k)) by.set(k, []); by.get(k).push(total(p)); });
  return [...by].sort((x, y) => x[0] - y[0]).map(([k, v]) => ({ t: new Date(k), price: v.reduce((s, x) => s + x, 0) / v.length }));
}
// Prisen nu = timens pris, beregnet på samme måde som søjlerne (så tallene altid passer sammen)
export function now() {
  const h0 = new Date(); h0.setMinutes(0, 0, 0);
  const h = hours(new Date()).find((x) => +x.t === +h0);
  return h ? h.price : null;
}
export function nextHour() { const h1 = new Date(); h1.setMinutes(0, 0, 0); h1.setHours(h1.getHours() + 1); const h = hours(h1).find((x) => +x.t === +h1); return h ? h.price : null; }
// Billigste sammenhængende vindue på n timer fra nu og frem
export function cheapest(n = 3) {
  const t0 = new Date(); t0.setMinutes(0, 0, 0);
  const hs = hours(new Date()).concat(hours(addD(new Date(), 1))).filter((h) => h.t >= t0);
  let best = null;
  for (let i = 0; i + n <= hs.length; i++) { const avg = hs.slice(i, i + n).reduce((s, h) => s + h.price, 0) / n; if (!best || avg < best.avg) best = { from: hs[i].t, to: new Date(+hs[i + n - 1].t + 3600000), avg }; }
  return best;
}

// Forbrug pr. dag med pris (prisen for hver time ganget med timens forbrug)
const priceAtHour = (t) => { const a = +t; const ps = state.prices.filter((p) => p.t >= a && p.t < a + 3600000); return ps.length ? ps.reduce((s, p) => s + total(p), 0) / ps.length : null; };
export function days(n = 30) {
  const by = new Map();
  state.usage.forEach((u) => { const k = +day0(u.t); if (!by.has(k)) by.set(k, { t: new Date(k), kwh: 0, cost: 0, priced: 0, hours: 0 }); const d = by.get(k); d.kwh += u.kwh; d.hours++; const pr = priceAtHour(u.t); if (pr !== null) { d.cost += pr * u.kwh; d.priced++; } });
  return [...by.values()].filter((d) => d.hours >= 20).sort((a, b) => a.t - b.t).slice(-n).map((d) => ({ ...d, cost: d.priced >= d.hours * 0.9 ? d.cost : null }));
}
export function monthSoFar() {
  const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  const ds = days(40).filter((d) => d.t >= m0);
  // Abonnementet lægges til med den andel af måneden, der er gået
  const dim = new Date(m0.getFullYear(), m0.getMonth() + 1, 0).getDate(); const sub = terms(m0).sub * (ds.length / dim);
  return { kwh: ds.reduce((s, d) => s + d.kwh, 0), cost: ds.every((d) => d.cost !== null) ? ds.reduce((s, d) => s + d.cost, 0) + sub : null, days: ds.length };
}
export function yesterdayHours() {
  const y = day0(addD(new Date(), -1)); const ds = days(40); const last = ds[ds.length - 1];
  const d = last ? last.t : y;
  return { day: d, hours: state.usage.filter((u) => +day0(u.t) === +d) };
}

// ---------- Historik: forbrug dag for dag for de seneste år (til måned, kvartal, år og sammenligning) ----------
state.daily = []; state.dailyAt = 0; state.histError = '';
let histBusy = null;
export function loadHistory(force = false) {
  if (histBusy) return histBusy; // kun én hentning ad gangen
  histBusy = loadHistoryNow(force).finally(() => { histBusy = null; });
  return histBusy;
}
// Dagstal gemmes på skærmen, så graferne er klar med det samme næste gang (de hentes stadig friske i baggrunden)
const DKEY = () => 'easyhome.eldaily.' + area();
function dailyRestore() { if (state.daily.length) return; try { const o = JSON.parse(localStorage.getItem(DKEY()) || 'null'); if (o && o.d) { state.daily = o.d.map(([t, kwh]) => ({ t: new Date(t), kwh })); state.dailyAt = 0; } } catch (e) { /* ignorer */ } }
export function restoreCached() { dailyRestore(); ycRestore(); }
async function loadHistoryNow(force) {
  dailyRestore();
  if (!state.status || !state.status.configured) return;
  if (!force && state.daily.length && Date.now() - state.dailyAt < 6 * 3600000) return;
  if (!force && !state.daily.length && Date.now() - state.dailyAt < 2 * 60000) return; // fejlede for nylig: prøv igen om lidt
  const y = new Date().getFullYear(); const errs = [];
  // Alle år hentes samtidig (Eloverblik kan være langsom); ældre år findes måske ikke (nyt hus, ny måler)
  const res = await Promise.all([y - 4, y - 3, y - 2, y - 1, y].map(async (yr) => {
    const to = yr === y ? ymd(new Date()) : `${yr + 1}-01-01`;
    try { const j = await (await workerFetch(`/el/usage?agg=Day&from=${yr}-01-01&to=${to}`)).json(); if (j.error) throw new Error(j.error); return j.points || []; }
    catch (e) { if (yr >= y - 1) errs.push(e.message); return []; }
  }));
  const seen = new Map(); res.flat().forEach((p) => { const d = { t: day0(new Date(p.t)), kwh: p.kwh }; seen.set(+d.t, d); });
  // Reserve: mangler dagstal, bruges de seneste ca. 30 dage time for time lagt sammen pr. dag
  days(40).forEach((d) => { if (!seen.has(+d.t)) seen.set(+d.t, { t: d.t, kwh: d.kwh }); });
  state.daily = [...seen.values()].sort((a, b) => a.t - b.t); state.dailyAt = Date.now();
  if (res.flat().length) { try { localStorage.setItem(DKEY(), JSON.stringify({ d: state.daily.map((x) => [+x.t, Math.round(x.kwh * 1000) / 1000]) })); } catch (e) { /* fuld */ } }
  state.histError = res.flat().length ? '' : errs[0] || 'Eloverblik sendte ingen dagstal';
}
export const years = () => [...new Set(state.daily.map((d) => d.t.getFullYear()))].sort();
const sum = (l) => l.reduce((s, d) => s + d.kwh, 0);
export const dayKwh = (y, m, d) => { const x = state.daily.find((v) => v.t.getFullYear() === y && v.t.getMonth() === m && v.t.getDate() === d); return x ? x.kwh : null; };
export function monthKwh(y, m) { const l = state.daily.filter((d) => d.t.getFullYear() === y && d.t.getMonth() === m); return l.length ? sum(l) : null; }
export function quarterKwh(y, q) { const l = state.daily.filter((d) => d.t.getFullYear() === y && Math.floor(d.t.getMonth() / 3) === q); return l.length ? sum(l) : null; }
export function yearKwh(y) { const l = state.daily.filter((d) => d.t.getFullYear() === y); return l.length ? sum(l) : null; }
// Akkumuleret forbrug fra 1. januar, dag for dag (til at sammenligne år)
export function cumulative(y) {
  let acc = 0; return state.daily.filter((d) => d.t.getFullYear() === y).map((d) => { acc += d.kwh; return { doy: Math.floor((d.t - new Date(y, 0, 1)) / 86400000), kwh: acc }; });
}
// Samme periode sidste år til sammenligning: forbrug fra 1. januar til samme dato
export function ytd(y, upto = new Date()) {
  const lim = new Date(y, upto.getMonth(), upto.getDate()); return sum(state.daily.filter((d) => d.t.getFullYear() === y && d.t <= lim));
}
export const hourly = (day) => state.usage.filter((u) => +day0(u.t) === +day0(day));

// ---------- Vasketid: billigste sammenhængende timer ----------
// Tidsrum som [fra, til]; nat (fx 22–7) går hen over midnat
const inWin = (h, w) => (w[0] % 24 === w[1] % 24 ? true : w[0] <= w[1] ? h >= w[0] && h < w[1] : h >= w[0] || h < w[1]);
// Billigste vindue på n timer mellem to tidspunkter (kun hele timer, der ikke er gået)
export function priciestBetween(a, b, n = 2, win = [0, 24]) { return cheapestBetween(a, b, n, win, true); }
// Første mulige start i tidsrummet – det man typisk gør uden at tænke over prisen (fx sætte bilen til, når man kommer hjem)
export function firstBetween(a, b, n = 2, win = [0, 24]) { return cheapestBetween(a, b, n, win, 'first'); }
export function cheapestBetween(a, b, n = 2, win = [0, 24], worst = false) {
  const t0 = new Date(); t0.setMinutes(0, 0, 0);
  let hs = []; for (let d = day0(a); d < b; d = addD(d, 1)) hs = hs.concat(hours(d));
  // Kun timer i det valgte tidsrum (fx dagtimer 7–22), så vasken både starter og slutter i tidsrummet
  hs = hs.filter((h) => h.t >= t0 && h.t >= a && +h.t + 3600000 <= +b && inWin(h.t.getHours(), win));
  let best = null;
  for (let i = 0; i + n <= hs.length; i++) {
    if (+hs[i + n - 1].t - +hs[i].t !== (n - 1) * 3600000) continue; // skal være sammenhængende
    const avg = hs.slice(i, i + n).reduce((s, h) => s + h.price, 0) / n;
    if (worst === 'first' && best) break;
    if (!best || (worst === true ? avg > best.avg : avg < best.avg)) best = { from: hs[i].t, to: new Date(+hs[i + n - 1].t + 3600000), avg };
  }
  return best;
}
// Ugens mønster: gennemsnitspris pr. ugedag og time de seneste 4 uger → typisk billigste tid på hver ugedag
export function weekPattern(n = 2, win = [0, 24]) {
  const cut = Date.now() - 28 * 86400000; const acc = {}; // "dag-time" → [sum, antal]
  state.prices.filter((p) => +p.t > cut && +p.t < Date.now()).forEach((p) => { const k = p.t.getDay() + '-' + p.t.getHours(); const v = total(p); acc[k] = acc[k] || [0, 0]; acc[k][0] += v; acc[k][1]++; });
  const avg = (d, h) => { const x = acc[((d + Math.floor(h / 24)) % 7) + '-' + (h % 24)]; return x ? x[0] / x[1] : null; };
  const span = win[0] <= win[1] ? win[1] - win[0] : win[1] + 24 - win[0]; // timer i tidsrummet
  return [1, 2, 3, 4, 5, 6, 0].map((d) => {
    let best = null;
    for (let s = win[0]; s + n <= win[0] + span; s++) { const vs = Array.from({ length: n }, (_, k) => avg(d, s + k)); if (vs.some((v) => v === null)) continue; const a = vs.reduce((t, v) => t + v, 0) / n; if (!best || a < best.avg) best = { day: d, h: s % 24, avg: a }; }
    return best;
  }).filter(Boolean);
}

// ---------- Kroner for perioder uden kendte timepriser ----------
// Gennemsnitlig pris pr. kWh (alt inkl.) for de dage, hvor både forbrug og timepriser kendes
export function avgPrice() {
  const ds = days(40).filter((d) => d.cost !== null && d.kwh > 0);
  const k = ds.reduce((s, d) => s + d.kwh, 0); return k ? ds.reduce((s, d) => s + d.cost, 0) / k : null;
}
// Præcis pris for en dag hvis kendt, ellers et skøn (kWh × gennemsnitspris)
export function dayCost(t) { const d = days(40).find((x) => +x.t === +day0(t)); return d && d.cost !== null ? { kr: d.cost, est: false } : null; }
// Billig / normal / dyr ud fra dagens gennemsnitspris: billig = mindst 10 % under snittet, dyr = mindst 10 % over.
// Er priserne næsten ens hele dagen, bliver alle timer "normal". Svar: { cheap, mid, dear (kWh), days }
export const BAND = 0.10;
export function dayBands(day) {
  const hs = state.usage.filter((u) => +day0(u.t) === +day0(day)).map((u) => ({ h: u.t.getHours(), t: u.t, kwh: u.kwh, p: priceAtHour(u.t) })).filter((x) => x.p !== null);
  if (hs.length < 20) return null;
  const avg = hs.reduce((a, x) => a + x.p, 0) / hs.length; const lo = avg * (1 - BAND), hi = avg * (1 + BAND);
  hs.forEach((x) => { x.cls = x.p <= lo ? 'c' : x.p >= hi ? 'd' : 'm'; });
  return { hours: hs, avg, lo, hi, min: Math.min(...hs.map((x) => x.p)), max: Math.max(...hs.map((x) => x.p)) };
}
export function priceBands(fromDay, toDay) {
  const out = { cheap: 0, mid: 0, dear: 0, days: 0, hc: 0, hm: 0, hd: 0 };
  for (let d = day0(fromDay); +d <= +day0(toDay); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const b = dayBands(d); if (!b) continue; out.days++;
    b.hours.forEach((x) => { if (x.cls === 'c') { out.cheap += x.kwh; out.hc++; } else if (x.cls === 'd') { out.dear += x.kwh; out.hd++; } else { out.mid += x.kwh; out.hm++; } });
  }
  return out;
}
// Forbruget fordelt på døgnets billigste, mellemste og dyreste tredjedel af timerne (efter prisen den dag).
// Kun dage med pris for næsten alle timer tæller med. Svar: { cheap, mid, dear (kWh), days }
export function priceThirds(fromDay, toDay) {
  const out = { cheap: 0, mid: 0, dear: 0, days: 0 }; const by = new Map();
  state.usage.forEach((u) => { const k = +day0(u.t); if (k < +day0(fromDay) || k > +day0(toDay)) return; if (!by.has(k)) by.set(k, []); const p = priceAtHour(u.t); if (p !== null) by.get(k).push({ p, kwh: u.kwh }); });
  by.forEach((hs) => { if (hs.length < 20) return; const s2 = hs.slice().sort((a, b) => a.p - b.p); const n = s2.length; out.days++;
    s2.forEach((x, i) => { if (i < n / 3) out.cheap += x.kwh; else if (i < (2 * n) / 3) out.mid += x.kwh; else out.dear += x.kwh; }); });
  return out;
}
// Strømprisen (alt inkl., kr/kWh) i en given time – til grafen over forbrug og pris
export const priceAt = (t) => priceAtHour(t);
export const hourCost = (u) => { const p = priceAtHour(u.t); return p === null ? null : p * u.kwh; };

// Elprisens udvikling: gennemsnitlig spotpris pr. dag op til 3 år tilbage (Energi Data Service via workeren).
// Gamle år (til 30/9-2025) ændrer sig aldrig og hentes kun én gang; de nyeste hentes højst hver 6. time. Dagsgennemsnittene gemmes på skærmen.
export const hist = { days: null, err: '', busy: false };
const HKEY = (ar) => 'easyhome.elhist2.' + ar;
export async function loadPriceHistory(force = false) {
  const ar = area(); if (hist.busy) return false;
  let saved = null; try { saved = JSON.parse(localStorage.getItem(HKEY(ar)) || 'null'); } catch (e) { /* ignorer */ }
  saved = saved || { old: [], oldAt: 0, neu: [], neuAt: 0 };
  const merge = () => { hist.days = saved.old.concat(saved.neu).sort((a, b) => (a.d < b.d ? -1 : 1)); };
  if (!hist.days && (saved.old.length || saved.neu.length)) merge();
  const needOld = !saved.old.length && Date.now() - saved.oldAt > 10 * 60000; const needNew = force || Date.now() - saved.neuAt > 6 * 3600000;
  if (!needOld && !needNew) return false;
  hist.busy = true; let err = '';
  try {
    if (needNew) { try { const j = await (await workerFetch(`/el/history?area=${ar}&part=new`)).json(); if (j.days && j.days.length) saved.neu = j.days; err = j.error || ''; } catch (e) { err = e.message; } saved.neuAt = Date.now(); }
    if (needOld) { try { const j = await (await workerFetch(`/el/history?area=${ar}&part=old`)).json(); if (j.days && j.days.length) saved.old = j.days; else err = err || j.error || ''; } catch (e) { err = err || e.message; } saved.oldAt = Date.now(); }
    try { localStorage.setItem(HKEY(ar), JSON.stringify(saved)); } catch (e) { /* fuld */ }
    merge(); hist.err = err;
  } finally { hist.busy = false; }
  return true;
}

// ---------- Årets faktiske strømudgift: forbrug time for time × timens pris (spot + nettarif, moms, tillæg) + abonnement ----------
// Kun indeværende år. Forbruget hentes som afsluttede måneder (gemmes længe på serveren) + den igangværende måned.
export const yc = { y: 0, days: new Map(), at: 0, err: '', busy: false };
const hkey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}`;
// Gemmes på skærmen, så alt det, der allerede er hentet, er klar med det samme næste gang – derefter hentes kun de seneste dage
const YKEY = () => 'easyhome.elyc2.' + area();
function ycSave() { try { localStorage.setItem(YKEY(), JSON.stringify({ y: yc.y, at: yc.at, days: [...yc.days] })); } catch (e) { /* fuld */ } }
function ycRestore() {
  if (yc.days.size) return false;
  try { const o = JSON.parse(localStorage.getItem(YKEY()) || 'null'); if (!o || o.y !== new Date().getFullYear()) return false; yc.y = o.y; yc.days = new Map(o.days); yc.at = o.at || 0; return true; } catch (e) { return false; }
}
export async function loadYearCost(force = false) {
  const restored = ycRestore();
  if (yc.busy || !state.status || !state.status.configured) return restored;
  if (!force && yc.at && Date.now() - yc.at < 3 * 3600000) return restored;
  yc.busy = true;
  try {
    const now = new Date(); const y = now.getFullYear();
    // Fra hvor skal der hentes? Hele året første gang – ellers kun fra et par dage før den seneste hele dag
    let fromD = new Date(y, 0, 1);
    if (yc.y === y && yc.days.size) { const full = [...yc.days].filter(([, d]) => d.hours >= 23 && d.priced >= 22).map(([k]) => k); if (full.length) { const last = new Date(Math.max(...full)); fromD = addD(last, -2); if (fromD.getFullYear() < y) fromD = new Date(y, 0, 1); } }
    else { yc.days = new Map(); }
    const parts = []; for (let a = new Date(fromD); a <= now; ) { const b = new Date(a.getFullYear(), a.getMonth() + 1, 1); parts.push([ymd(a), ymd(b > now ? now : b)]); a = b; }
    const [pr, ...us] = await Promise.all([workerFetch(`/el/yearhours?area=${area()}&year=${y}`).then((r) => r.json()),
      ...parts.map(([a, b]) => workerFetch(`/el/usage?agg=Hour&from=${a}&to=${b}`).then((r) => r.json()))]);
    if (pr.error && !(pr.h || []).length) throw new Error(pr.error);
    const bad = us.find((u) => u.error); if (bad) throw new Error(bad.error);
    const P = new Map(pr.h || []); const days = new Map();
    us.flatMap((u) => u.points || []).forEach((p) => {
      const t = new Date(p.t); if (t.getFullYear() !== y || t < day0(fromD)) return;
      const k = +day0(t); const d = days.get(k) || { kwh: 0, kr: 0, hours: 0, priced: 0, hs: [] }; days.set(k, d);
      d.kwh += p.kwh; d.hours++;
      const spot = P.get(hkey(t)); if (spot === undefined) return;
      const pr2 = (spot + (tariffAt(t) || 0)) * 1.25 + terms(t).markup / 100;
      d.kr += pr2 * p.kwh; d.priced++; d.hs.push([pr2, p.kwh]);
    });
    // Billige / mellem / dyre timer pr. dag (samme regel som ellers: ±10 % af dagens gennemsnitspris)
    days.forEach((d, k) => { const b = { c: 0, m: 0, d: 0, kc: 0, km: 0, kd: 0 };
      if (d.hs.length >= 20) { const avg = d.hs.reduce((a, h) => a + h[0], 0) / d.hs.length; const lo = avg * (1 - BAND), hi = avg * (1 + BAND);
        d.hs.forEach(([p2, kwh]) => { const c = p2 <= lo ? 'c' : p2 >= hi ? 'd' : 'm'; b[c] += kwh; b['k' + c] += p2 * kwh; }); }
      d.band = b; delete d.hs; yc.days.set(k, d); });
    yc.y = y; yc.at = Date.now(); yc.err = ''; ycSave();
  } catch (e) { yc.err = e.message; yc.at = Date.now() - 2.5 * 3600000; }
  finally { yc.busy = false; }
  return true;
}
const ycDay = (t) => { const d = yc.days.get(+day0(t)); return d && d.hours >= 20 && d.priced >= d.hours * 0.9 ? d : null; };
const ycOk = (y) => y === yc.y && yc.days.size > 0;
// Pris for én dag (uden abonnement)
export function costDay(y, m, dd) { if (!ycOk(y)) return null; const d = ycDay(new Date(y, m, dd)); return d ? d.kr : null; }
// Pris for en periode: dagene med kendt pris + abonnement for de dage, der er gået i hver måned
function costRange(a, b) {
  let kr = 0, n = 0; const subDays = new Map();
  for (let t = new Date(a); t < b; t = addD(t, 1)) { const d = ycDay(t); if (!d) continue; kr += d.kr; n++; const mk = t.getFullYear() * 12 + t.getMonth(); subDays.set(mk, (subDays.get(mk) || 0) + 1); }
  subDays.forEach((c, mk) => { const yy = Math.floor(mk / 12), mm = mk % 12; const dim = new Date(yy, mm + 1, 0).getDate(); kr += terms(new Date(yy, mm, 1)).sub * Math.min(1, c / dim); });
  return n ? kr : null;
}
// Forbrug (kWh) og pris (kr) i billige, mellem og dyre timer for en periode (kun i år – hvor timepriserne kendes)
export function bandsRange(a, b) {
  if (!yc.days.size) return null; const o = { c: 0, m: 0, d: 0, kc: 0, km: 0, kd: 0, n: 0 };
  for (let t = new Date(a); t < b; t = addD(t, 1)) { const d = ycDay(t); if (!d || !d.band) continue; o.n++; Object.keys(d.band).forEach((k) => { o[k] += d.band[k]; }); }
  return o.n ? o : null;
}
export const bandsYear = () => yc.y;
export function costMonth(y, m) { return ycOk(y) ? costRange(new Date(y, m, 1), new Date(y, m + 1, 1)) : null; }
export function costQuarter(y, q) { return ycOk(y) ? costRange(new Date(y, q * 3, 1), new Date(y, q * 3 + 3, 1)) : null; }
export function costYear(y) { return ycOk(y) ? costRange(new Date(y, 0, 1), new Date(y + 1, 0, 1)) : null; }
// Akkumuleret pris fra 1. januar, dag for dag (abonnement lagt på den 1. i hver måned)
export function costCumulative(y) {
  if (!ycOk(y)) return []; let acc = 0; const out = [];
  for (let t = new Date(y, 0, 1); t.getFullYear() === y && t <= new Date(); t = addD(t, 1)) {
    if (t.getDate() === 1) acc += terms(t).sub;
    const d = ycDay(t); if (!d) continue; acc += d.kr; out.push({ doy: Math.floor((t - new Date(y, 0, 1)) / 86400000), kr: acc });
  }
  return out;
}
// Faktisk pris fra 1. januar til og med en dag (indeværende år)
export function costUpto(y, end) { return ycOk(y) ? costRange(new Date(y, 0, 1), addD(day0(end), 1)) : null; }
