// Husets kalender: vedligehold af hus og have. Bruttoliste med anbefalet frekvens og årstid.
// Valg gemmes i settings.house = { [id]: { on, every, who, last } } (delt mellem skærmene).
// every: 'w1','w2' (uger) eller 'm1','m3','m6','m12','m24','m36' (måneder). win: måneder (1–12), hvor opgaven hører hjemme.
import { settings, save } from './util.js';
import { forWho } from './todo.js';

export const CATS = { inde: ['🏠', 'Indendørs'], ude: ['🧱', 'Udendørs'], have: ['🌳', 'Have'], teknik: ['🔧', 'Teknik og sikkerhed'] };
export const CATALOG = [
  // Indendørs
  { id: 'roegalarm', cat: 'teknik', icon: '🚨', title: 'Test røgalarmer', every: 'm3' },
  { id: 'hfi', cat: 'teknik', icon: '⚡', title: 'Test HPFI-relæ (testknappen)', every: 'm6' },
  { id: 'brandsluk', cat: 'teknik', icon: '🧯', title: 'Tjek brandslukker og brandtæppe', every: 'm12' },
  { id: 'vandmaaler', cat: 'teknik', icon: '💧', title: 'Tjek for vandspild (se vandmåleren, når alt er slukket)', every: 'm6' },
  { id: 'radiator', cat: 'teknik', icon: '🌡️', title: 'Udluft radiatorer', every: 'm12', win: [9, 10] },
  { id: 'varmetryk', cat: 'teknik', icon: '🔥', title: 'Tjek tryk på varmeanlæg/fyr', every: 'm3', win: [10, 11, 12, 1, 2, 3] },
  { id: 'varmeservice', cat: 'teknik', icon: '🛠️', title: 'Service på fyr/varmepumpe', every: 'm12', win: [8, 9] },
  { id: 'vpfilter', cat: 'teknik', icon: '🌀', title: 'Rens filter i varmepumpe', every: 'm3' },
  { id: 'ventfilter', cat: 'teknik', icon: '🌬️', title: 'Skift filter i ventilationsanlæg', every: 'm6', win: [3, 9] },
  { id: 'emhaette', cat: 'inde', icon: '🍳', title: 'Rens emhættefilter', every: 'm3' },
  { id: 'kaffe', cat: 'inde', icon: '☕', title: 'Afkalk kaffemaskine og elkedel', every: 'm1' },
  { id: 'opvask', cat: 'inde', icon: '🍽️', title: 'Rens filter i opvaskemaskinen', every: 'm1' },
  { id: 'vaske', cat: 'inde', icon: '🧺', title: 'Rens vaskemaskinens filter og sæbeskuffe (kør 90°)', every: 'm3' },
  { id: 'toerre', cat: 'inde', icon: '♨️', title: 'Rens kondensator i tørretumbleren', every: 'm3' },
  { id: 'afloeb', cat: 'inde', icon: '🚿', title: 'Rens afløb i bad og køkken', every: 'm3' },
  { id: 'fuger', cat: 'inde', icon: '🛁', title: 'Tjek silikonefuger i bad og køkken', every: 'm12' },
  { id: 'koeleskab', cat: 'inde', icon: '🧊', title: 'Støvsug bag køleskab og rens kølerist', every: 'm12' },
  { id: 'fryser', cat: 'inde', icon: '❄️', title: 'Afrim fryseren', every: 'm12', win: [1, 2, 3] },
  { id: 'udsugning', cat: 'inde', icon: '💨', title: 'Rengør udsugning og ventilationsriste', every: 'm6' },
  { id: 'vinduerinde', cat: 'inde', icon: '🪟', title: 'Pudse vinduer indvendigt', every: 'm3' },
  { id: 'haengsler', cat: 'inde', icon: '🚪', title: 'Smør dørhængsler og låse', every: 'm12', win: [9, 10] },
  { id: 'braendeovn', cat: 'inde', icon: '🪵', title: 'Rens brændeovn, glas og pakninger', every: 'm12', win: [8, 9] },
  // Udendørs
  { id: 'tagrender', cat: 'ude', icon: '🍂', title: 'Rens tagrender og nedløb', every: 'm12', win: [11] },
  { id: 'tag', cat: 'ude', icon: '🏚️', title: 'Tjek tag for løse/knækkede tagsten', every: 'm12', win: [3, 4] },
  { id: 'hanerluk', cat: 'ude', icon: '🚰', title: 'Luk udendørs vandhaner (frostsikring)', every: 'm12', win: [10, 11] },
  { id: 'haneraab', cat: 'ude', icon: '🚿', title: 'Åbn udendørs vandhaner', every: 'm12', win: [4] },
  { id: 'brond', cat: 'ude', icon: '🕳️', title: 'Rens brønde og riste', every: 'm12', win: [10, 11] },
  { id: 'terrasse', cat: 'ude', icon: '🪚', title: 'Rens og olier træterrasse', every: 'm12', win: [5, 6] },
  { id: 'trae', cat: 'ude', icon: '🎨', title: 'Mal/træbeskyt udvendigt træværk', every: 'm36', win: [5, 6, 7, 8] },
  { id: 'vinduerude', cat: 'ude', icon: '🪟', title: 'Pudse vinduer udvendigt', every: 'm3', win: [3, 4, 5, 6, 7, 8, 9, 10] },
  { id: 'fugerude', cat: 'ude', icon: '🧱', title: 'Tjek fuger om vinduer og døre', every: 'm12', win: [9] },
  { id: 'alger', cat: 'ude', icon: '🧽', title: 'Fjern alger på fliser og belægning', every: 'm12', win: [4, 5] },
  { id: 'moebler', cat: 'ude', icon: '🪑', title: 'Sæt havemøbler i vinterhi', every: 'm12', win: [10] },
  // Have
  { id: 'graes', cat: 'have', icon: '🌱', title: 'Slå græs', every: 'w1', win: [4, 5, 6, 7, 8, 9, 10] },
  { id: 'goed', cat: 'have', icon: '🧪', title: 'Gød græsplænen', every: 'm4', win: [4, 5, 8] },
  { id: 'mos', cat: 'have', icon: '🧹', title: 'Riv mos/vertikalskær plænen', every: 'm12', win: [4] },
  { id: 'haek', cat: 'have', icon: '✂️', title: 'Klip hæk', every: 'm2', win: [6, 7, 8, 9] },
  { id: 'ukrudt', cat: 'have', icon: '🌿', title: 'Luge ukrudt i bede og fliser', every: 'w2', win: [5, 6, 7, 8, 9] },
  { id: 'blade', cat: 'have', icon: '🍁', title: 'Riv blade', every: 'w2', win: [10, 11] },
  { id: 'frugt', cat: 'have', icon: '🍎', title: 'Beskær frugttræer', every: 'm12', win: [2, 3] },
  { id: 'roser', cat: 'have', icon: '🌹', title: 'Beskær roser', every: 'm12', win: [3, 4] },
  { id: 'loeg', cat: 'have', icon: '🌷', title: 'Plant forårsløg', every: 'm12', win: [9, 10] },
  { id: 'plaene', cat: 'have', icon: '🚜', title: 'Klargør plæneklipper (olie, kniv, filter)', every: 'm12', win: [3] }
];
export const FREQ = [['w1', 'Hver uge'], ['w2', 'Hver 2. uge'], ['m1', 'Hver måned'], ['m2', 'Hver 2. måned'], ['m3', 'Hver 3. måned'], ['m4', 'Hver 4. måned'], ['m6', 'Hvert halve år'], ['m12', 'Hvert år'], ['m24', 'Hvert 2. år'], ['m36', 'Hvert 3. år']];
export const freqLabel = (f) => (FREQ.find((x) => x[0] === f) || [f, f])[1];

const day0 = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const add = (d, f) => { const n = +f.slice(1); const x = new Date(d); if (f[0] === 'w') x.setDate(x.getDate() + 7 * n); else x.setMonth(x.getMonth() + n); return x; };
// Flyt en dato ind i opgavens årstid (første dag i næste måned, der hører til)
function intoWindow(d, win) {
  if (!win || !win.length || win.includes(d.getMonth() + 1)) return d;
  for (let i = 1; i <= 12; i++) { const x = new Date(d.getFullYear(), d.getMonth() + i, 1); if (win.includes(x.getMonth() + 1)) return x; }
  return d;
}
// Hvornår perioden slutter (derefter er opgaven forsinket): ugentlige har deres uge(r), alle andre er "månedens opgave" og skal klares i den måned, de falder i
function periodEnd(due, task, every) {
  if (every[0] === 'w') return new Date(due.getFullYear(), due.getMonth(), due.getDate() + 7 * +every.slice(1) - 1);
  return new Date(due.getFullYear(), due.getMonth() + 1, 0);
}
// Hvornår opgaven dukker op: ugentlige fra deres dag, andre fra den 1. i måneden
const showFrom = (due, every) => every[0] === 'w' ? due : new Date(due.getFullYear(), due.getMonth(), 1);
const all = () => settings.house || {};
// Egne opgaver (oprettet under Indstillinger) ligger i settings.houseCustom og behandles som bruttolistens
export const custom = () => settings.houseCustom || [];
export const catalog = () => [...CATALOG, ...custom()];
const CAT_ICON = { inde: '🏠', ude: '🧱', have: '🌳', teknik: '🔧' };
export function addCustom(title, cat, every) {
  const id = 'c' + Date.now().toString(36);
  settings.houseCustom = [...custom(), { id, cat, icon: CAT_ICON[cat] || '📌', title, every, own: true }];
  set(id, { on: true });
  return id;
}
export function removeCustom(id) {
  settings.houseCustom = custom().filter((t) => t.id !== id);
  const h = { ...all() }; delete h[id]; settings.house = h; save();
}
export const chosen = () => catalog().filter((t) => (all()[t.id] || {}).on).map((t) => ({ ...t, ...all()[t.id], every: (all()[t.id] || {}).every || t.every }));
function baseState(t) {
  const today = day0(new Date());
  // Aldrig lavet: start nu – men i sidste uge af måneden først fra næste måned, så der er tid til den
  const first = t.every[0] !== 'w' && today.getDate() > 23 ? new Date(today.getFullYear(), today.getMonth() + 1, 1) : today;
  let due = intoWindow(t.last ? add(fromIso(t.last), t.every) : first, t.win);
  // Selv valgt dato for næste gang (rettet i listen) – gælder, til opgaven er klaret
  if (t.nextAt) { due = fromIso(t.nextAt); const end0 = t.every[0] === 'w' ? new Date(due.getFullYear(), due.getMonth(), due.getDate() + 6) : periodEnd(due, t, t.every); return { due, end: end0, now: showFrom(due, t.every) <= today, late: end0 < today, daysLate: Math.round((today - end0) / 86400000) }; }
  // Ugentlige opgaver i en sæson (græs, ukrudt, blade): er sæsonen slut, venter de til næste sæson i stedet for at hænge som forsinkede
  if (t.every[0] === 'w' && t.win && t.win.length && !t.win.includes(today.getMonth() + 1) && due <= today) due = intoWindow(today, t.win);
  const end = periodEnd(due, t, t.every);
  return { due, end, now: showFrom(due, t.every) <= today, late: end < today, daysLate: Math.round((today - end) / 86400000) };
}
// Synlige nu: perioden er begyndt (forsinkede bliver hængende, til de er klaret)
// Månedens opgaver spredes ud over måneden (ikke alle den 1.): opgave nr. k af n i samme måned dukker op på sin egen dag
// mellem den 1. og en uge før månedens slutning – så der stadig er mindst en uge til hver. Ugentlige og selvvalgte datoer røres ikke.
const spreadable = (t) => t.every[0] !== 'w' && !t.nextAt;
export function state(t) {
  const s = baseState(t); if (!spreadable(t)) return { ...s, show: showFrom(s.due, t.every) };
  const y = s.due.getFullYear(); const m = s.due.getMonth();
  const same = chosen().filter(spreadable).map((x) => ({ id: x.id, d: baseState(x).due })).filter((x) => x.d.getFullYear() === y && x.d.getMonth() === m)
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const n = same.length; const k = Math.max(0, same.findIndex((x) => x.id === t.id));
  const dim = new Date(y, m + 1, 0).getDate(); const span = Math.max(0, dim - 8);
  const show = new Date(y, m, 1 + (n > 1 ? Math.round((k * span) / (n - 1)) : 0));
  const today = day0(new Date());
  return { ...s, show, now: s.late || show <= today };
}
export const current = (who) => chosen().filter((t) => forWho(t.who, who)).map((t) => ({ t, s: state(t) })).filter((x) => x.s.now).sort((a, b) => (b.s.late - a.s.late) || a.s.end - b.s.end);
export const upcoming = (days = 60, who) => { const lim = new Date(Date.now() + days * 86400000); return chosen().filter((t) => forWho(t.who, who)).map((t) => ({ t, s: state(t) })).filter((x) => !x.s.now && (x.s.show || x.s.due) <= lim).sort((a, b) => (a.s.show || a.s.due) - (b.s.show || b.s.due)); };
export function set(id, patch) { settings.house = { ...all(), [id]: { ...(all()[id] || {}), ...patch } }; save(); }
// Klaret: gemmes også i loggen (arkivet), med hvem der gjorde det
export const done = (id, by = '') => { const c = all()[id] || {}; const d = iso(day0(new Date())); set(id, { last: d, prev: c.last || '', prevNext: c.nextAt || '', nextAt: '', log: [...(c.log || []), { d, by, at: Date.now() }].slice(-50) }); };
export const undo = (id) => { const c = all()[id] || {}; set(id, { last: c.prev || '', nextAt: c.prevNext || '', log: (c.log || []).slice(0, -1) }); };
// Kommende gange de næste måneder (til listen pr. måned): første er den aktuelle; ugentlige og månedlige vises kun næste gang
export function occurrences(t, months = 12) {
  const s = state(t); const out = [{ due: s.due, end: s.end, late: s.late, now: s.now, first: true }];
  if (t.every[0] === 'w' || t.every === 'm1') return out;
  const lim = new Date(); lim.setMonth(lim.getMonth() + months); let d = s.due;
  for (let i = 0; i < 12; i++) { d = intoWindow(add(d, t.every), t.win); if (d > lim) break; out.push({ due: d, first: false }); }
  return out;
}
export const nameOf = (t) => t.title || (catalog().find((x) => x.id === t.id) || {}).title || '';
// Arkiv: alle gange en opgave er klaret (ældre markeringer uden log tæller med via "last")
export function history() {
  const out = [];
  catalog().forEach((t) => { const c = all()[t.id]; if (!c) return; const log = c.log || [];
    log.forEach((e, n) => out.push({ t: { ...t, ...c }, d: fromIso(e.d), by: e.by || '', at: e.at || 0, n }));
    if (c.last && !log.some((e) => e.d === c.last)) out.push({ t: { ...t, ...c }, d: fromIso(c.last), by: '', at: 0, n: -1 }); });
  return out;
}
// Ret hvem der gjorde det (n = -1: en ældre markering uden log – den skrives ind i loggen)
export function setDoneBy(id, n, by) {
  const c = all()[id] || {}; const log = [...(c.log || [])];
  if (n < 0) { if (!c.last) return; log.unshift({ d: c.last, by, at: 0 }); } else if (log[n]) log[n] = { ...log[n], by }; else return;
  set(id, { log });
}
export const lastDone = (t) => t.last ? fromIso(t.last) : null;
