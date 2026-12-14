// easyHome – Madro (familiens madplan, indkøbsliste og opskrifter).
// Madro ligger på samme adresse (andersriksted-byte.github.io/Madro/), så easyHome kan bruge samme
// Firebase-login som Madro: er man logget ind i Madro på skærmen, er man også logget ind her.
// Forsidekortene læser madplanen og indkøbslisten direkte fra Madros database; hele Madro vises på Madro-siden.

export const BASE = new URL('../Madro/', location.href).href;

export const state = { status: 'idle', error: '', fid: null, plans: {}, shopping: [], recipes: {}, all: [] };
let onChange = () => {};
export function onMadroChange(fn) { onChange = fn; }

let fs = null; let started = false; const unsubs = [];

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Kunne ikke hente ' + src)); document.head.appendChild(s);
  });
}

export async function start() {
  if (started) return; started = true;
  state.status = 'loading'; onChange();
  try {
    if (!window.firebase) {
      await loadScript(BASE + 'config.js');
      await loadScript(BASE + 'lib/firebase-app-compat.js');
      await loadScript(BASE + 'lib/firebase-auth-compat.js');
      await loadScript(BASE + 'lib/firebase-firestore-compat.js');
    }
    const fb = window.firebase;
    if (!fb.apps.length) fb.initializeApp(window.FIREBASE_CONFIG);
    fs = fb.firestore();
    fb.auth().onAuthStateChanged((u) => connect(u));
  } catch (e) { state.status = 'error'; state.error = e.message; onChange(); }
}

async function connect(user) {
  unsubs.splice(0).forEach((f) => { try { f(); } catch (e) { /* ignorer */ } });
  if (!user) { state.status = 'nologin'; state.fid = null; onChange(); return; }
  try {
    const u = await fs.doc('users/' + user.uid).get();
    const fid = u.exists ? u.data().familyId : null;
    if (!fid) { state.status = 'nofamily'; onChange(); return; }
    state.fid = fid; state.status = 'ok';
    const col = (c) => fs.collection('families/' + fid + '/' + c);
    unsubs.push(fs.doc('families/' + fid + '/meta/settings').onSnapshot((d) => { state.kids = (d.exists && Array.isArray(d.data().kids)) ? d.data().kids : []; onChange(); }, () => {}));
    unsubs.push(col('lists').doc('shopping').onSnapshot((d) => { state.shopping = (d.exists && Array.isArray(d.data().items)) ? d.data().items : []; onChange(); }, fail));
    const mon = mondayOf(new Date());
    [mon, addDays(mon, 7)].forEach((m) => {
      const key = weekKey(m);
      unsubs.push(col('plans').doc(key).onSnapshot((d) => { state.plans[key] = d.exists ? (d.data().entries || []) : []; loadRecipes(); onChange(); }, fail));
    });
    loadAll(); setInterval(loadAll, 30 * 60000);
    onChange();
  } catch (e) { fail(e); }
}
function fail(e) { state.status = 'error'; state.error = e && e.code === 'permission-denied' ? 'Ingen adgang til familiens data' : (e && e.message) || 'Fejl'; onChange(); }

async function loadRecipes() {
  const ids = new Set();
  Object.values(state.plans).forEach((list) => list.forEach((e) => { if (e.recipeId && !state.recipes[e.recipeId]) ids.add(e.recipeId); }));
  await Promise.all([...ids].map(async (id) => {
    state.recipes[id] = { title: '…', loading: true };
    const get = (path) => Promise.race([fs.doc(path).get(), new Promise((_, rej) => setTimeout(() => rej(new Error('tid')), 8000))]);
    try {
      let d = await get('families/' + state.fid + '/recipes/' + id);
      if (!d.exists && /^c_/.test(id)) d = await get('library/' + id.slice(2)); // opskrift fra opskriftsfællesskabet
      state.recipes[id] = d.exists ? d.data() : { title: 'Ukendt ret' };
    } catch (e) { delete state.recipes[id]; setTimeout(loadRecipes, 15000); } // prøv igen lidt senere
  }));
  if (ids.size) onChange();
}

/* ---------- Datoer (samme ugenøgle som Madro: 2026-W48, mandag = 0) ---------- */
export function mondayOf(d) { const t = new Date(d); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return t; }
export function addDays(d, n) { const t = new Date(d); t.setDate(t.getDate() + n); return t; }
export function weekKey(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const dn = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - dn + 3); const fy = t.getUTCFullYear(); const ft = new Date(Date.UTC(fy, 0, 4));
  const w = 1 + Math.round(((t - ft) / 864e5 - 3 + ((ft.getUTCDay() + 6) % 7)) / 7);
  return fy + '-W' + String(w).padStart(2, '0');
}

// Retterne for en dag: [{ title, image, note }]
export function mealsOn(date) {
  const list = state.plans[weekKey(mondayOf(date))] || [];
  const day = (date.getDay() + 6) % 7;
  return list.filter((e) => e.day === day).map((e) => {
    if (e.note != null) return { eid: e.id, wk: weekKey(mondayOf(date)), title: e.note, sub: e.sub || '', image: imgUrl(e.image) || (/ude|restaurant/i.test(e.note) ? BASE + 'img/spiser-ude.jpg' : ''), art: artColors(e.note), note: true };
    if (e.pendingUrl) return { title: 'Opskrift hentes …', image: '', note: true };
    const r = state.recipes[e.recipeId] || { title: e.title || '…' };
    return { eid: e.id, wk: weekKey(mondayOf(date)), id: e.recipeId, title: r.title || 'Ret', image: imgUrl(r.image), art: artColors(r.title), note: false, status: shopStatus(e, r), time: r.time || '', theme: (r.themes || [])[0] || '', intro: intro(r), servings: e.servings || null };
  });
}
// Samme status som i Madro: er der handlet ind til retten?
const nrm = (x) => String(x || '').trim().toLowerCase();
function shopStatus(e, r) {
  if (!e.shopped) return { cls: 'none', text: 'Ikke handlet' };
  const added = (e.shopped.added || []).map(nrm);
  const open = state.shopping.filter((it) => !it.checked && (it.from || []).includes(r.title) && added.includes(nrm(it.name)));
  if (open.length) return { cls: 'wait', n: open.length, text: open.length + (open.length === 1 ? ' vare mangler' : ' varer mangler') };
  return { cls: 'done', text: added.length ? 'Handlet' : 'Har alt' };
}
// Retter uden foto får samme farver som Madros standardbillede
const ART_COLS = [['#7a3b2a', '#9a4f36'], ['#4a5634', '#5f6d42'], ['#6b2f45', '#86405a'], ['#2f4a5a', '#3d5f72'], ['#83582a', '#a06d36'], ['#3e3a5a', '#544e75'], ['#5a3a2e', '#74503f']];
export function artColors(title) { let h = 7; for (const ch of String(title || '')) h = (h * 31 + ch.charCodeAt(0)) | 0; return ART_COLS[Math.abs(h) % ART_COLS.length]; }
export function imgUrl(src) {
  if (!src || typeof src !== 'string') return '';
  if (/^(https?:|data:image\/)/.test(src)) return src;
  if (/^\/_blob\//.test(src)) return ''; // billeder fra Claude-appen findes ikke på nettet – brug Madros farvebillede
  try { return new URL(src.replace(/^\//, ''), BASE).href; } catch (e) { return ''; }
}

export const openItems = () => state.shopping.filter((x) => !x.checked);

// Sæt kryds ved en vare (gemmes i Madro, så alle telefoner ser det med det samme)
export async function toggleItem(id) {
  if (!fs || !state.fid) return;
  const ref = fs.doc('families/' + state.fid + '/lists/shopping');
  state.shopping = state.shopping.map((x) => (x.id === id ? { ...x, checked: !x.checked } : x)); onChange();
  try {
    await fs.runTransaction(async (tx) => {
      const d = await tx.get(ref); const items = (d.exists && d.data().items) || [];
      tx.set(ref, { items: items.map((x) => (x.id === id ? { ...x, checked: !x.checked } : x)), updatedAt: Date.now() }, { merge: true });
    });
  } catch (e) { /* onSnapshot retter visningen igen */ }
}

// Tilføj en vare fra skærmen. "2 l mælk" bliver til 2 l + mælk. Samme vare lægges sammen med den, der står på listen.
export async function addItem(text) {
  if (!fs || !state.fid) throw new Error('Madro er ikke forbundet');
  const t = String(text || '').trim(); if (!t) return;
  const m = /^(\d+(?:[.,]\d+)?)\s*(g|kg|l|dl|cl|ml|stk\.?|pk\.?|ds\.?|bdt\.?)?\s+(.+)$/i.exec(t);
  const amount = m ? parseFloat(m[1].replace(',', '.')) : null;
  const unit = m && m[2] ? m[2].toLowerCase().replace(/\.$/, '') : '';
  const name = (m ? m[3] : t).replace(/^./, (c) => c.toUpperCase());
  const norm = (x) => String(x || '').trim().toLowerCase();
  const ref = fs.doc('families/' + state.fid + '/lists/shopping');
  await fs.runTransaction(async (tx) => {
    const d = await tx.get(ref); const items = ((d.exists && d.data().items) || []).map((x) => ({ ...x }));
    const ex = items.find((x) => !x.checked && norm(x.name) === norm(name) && (x.unit || '') === unit);
    if (ex) { if (ex.amount != null && amount != null) ex.amount = Math.round((ex.amount + amount) * 100) / 100; else ex.amount = ex.amount ?? amount; }
    else items.push({ id: Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5), name, unit, amount, from: [], parts: {}, checked: false, createdAt: Date.now() });
    tx.set(ref, { items, updatedAt: Date.now() }, { merge: true });
  });
}

// Hele kogebogen (til inspirationskortet). Rækkefølgen blandes én gang, så kortet viser noget nyt hver gang.
async function loadAll() {
  if (!fs || !state.fid) return;
  try {
    const snap = await fs.collection('families/' + state.fid + '/recipes').get();
    snap.docs.forEach((d) => { const r = d.data() || {}; state.recipes[d.id] = { title: r.title, image: r.image, time: r.time, themes: r.themes, description: r.description, ingredients: r.ingredients || [], steps: r.steps || [], servings: r.servings || null, createdAt: r.createdAt || 0, tags: r.tags || [], kids: r.kids || null }; }); // fylder også madplanens retter ud
    const list = snap.docs.map((d) => { const r = d.data() || {}; return { id: d.id, title: r.title || '', image: imgUrl(r.image), art: artColors(r.title), time: r.time || '', theme: (r.themes || [])[0] || '', intro: intro(r), meals: recipeMeals(r) }; }).filter((r) => r.title);
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    list.sort((a, b) => (b.image ? 1 : 0) - (a.image ? 1 : 0)); // retter med foto først
    state.all = list; onChange();
  } catch (e) { /* prøv igen senere */ }
}
// Måltidstyper som i Madro: et eget felt, ellers udledt af tags. Retter uden type tæller som aftensmad.
export const MEALS = ['Morgenmad', 'Brunch', 'Frokost', 'Aftensmad', 'Dessert', 'Snacks', 'Drinks'];
const MEAL_TAG = { morgenmad: 'Morgenmad', brunch: 'Brunch', frokost: 'Frokost', aftensmad: 'Aftensmad', middag: 'Aftensmad', dessert: 'Dessert', kage: 'Snacks', bagværk: 'Snacks', snack: 'Snacks', snacks: 'Snacks', drikke: 'Drinks', drink: 'Drinks', drinks: 'Drinks', cocktail: 'Drinks' };
function recipeMeals(r) { if (Array.isArray(r.meals)) return r.meals; return [...new Set((r.tags || []).map((t) => MEAL_TAG[String(t).toLowerCase()]).filter(Boolean))]; }
export const mealMatch = (r, meal) => !meal || (r.meals || []).includes(meal) || (meal === 'Aftensmad' && !(r.meals || []).length);
function intro(r) {
  let d = String(r.description || '').replace(/\s+/g, ' ').trim();
  if (!d) return '';
  const m = d.match(/^.{20,140}?[.!?](\s|$)/); d = m ? m[0].trim() : d;
  return d.length > 140 ? d.slice(0, 137).replace(/\s+\S*$/, '') + '…' : d;
}

// Hele opskriften (ingredienser og trin) til visning på vægskærmen – hentes, hvis kogebogen ikke har den endnu
export async function fullRecipe(id) {
  const r = state.recipes[id]; if (r && r.steps && r.ingredients) return r;
  if (!fs || !state.fid) return r || null;
  try { let d = await fs.doc('families/' + state.fid + '/recipes/' + id).get(); if (!d.exists && /^c_/.test(id)) d = await fs.doc('library/' + id.slice(2)).get();
    if (d.exists) { const x = d.data(); state.recipes[id] = { ...(state.recipes[id] || {}), title: x.title, image: x.image, time: x.time, themes: x.themes, description: x.description, ingredients: x.ingredients || [], steps: x.steps || [], servings: x.servings || null, kids: x.kids || null, tags: x.tags || [] }; } } catch (e) { /* ignorer */ }
  return state.recipes[id] || null;
}

// Sæt en ret eller et punkt uden opskrift på madplanen – samme format som Madro-appen ({ id, day, recipeId, servings } eller { id, day, note, sub })
export async function addToPlan(date, entry) {
  if (!fs || !state.fid) throw new Error('Madro er ikke forbundet');
  const key = weekKey(mondayOf(date)); const day = (date.getDay() + 6) % 7;
  const ref = fs.doc('families/' + state.fid + '/plans/' + key);
  const e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), day, ...entry };
  await fs.runTransaction(async (tx) => { const d = await tx.get(ref); const entries = ((d.exists && d.data().entries) || []).slice(); entries.push(e); tx.set(ref, { entries }, { merge: true }); });
  return e;
}
export const NOTE_PRESETS = ['Spiser ude', 'Rester', 'Buffet'];

// Filtre som i Madro-appen: type (protein ud fra ingredienserne), køkken og tid
export const THEMES = ['Dansk', 'Italiensk', 'Mexicansk', 'Asiatisk', 'Thai', 'Indisk', 'Kinesisk', 'Japansk', 'Mellemøstlig', 'Græsk', 'Fransk', 'Spansk', 'Amerikansk', 'Nordisk'];
export const TYPES = ['Kylling', 'Oksekød', 'Svinekød', 'Lam', 'Fisk', 'Vegetar', 'Vegansk'];
const PROT = [['Kylling', ['kylling', 'høns', 'høne', 'kalkun', '=and', 'andebryst', 'andelår', 'fjerkræ']], ['Fisk', ['fisk', 'laks', 'torsk', 'rejer', 'reje', 'tun', 'makrel', 'sild', 'rødspætte', 'sej', 'kuller', 'muslinger', 'krabbe', 'skaldyr', 'ansjos', 'hummer', 'blæksprutte', 'rogn', 'ørred', 'pighvar']],
  ['Oksekød', ['okse', 'kalv', 'bøf', 'entrecote', 'roastbeef', 'culotte', 'tyksteg', 'cuvette', 'flanksteak', 'ribeye']], ['Svinekød', ['gris', 'svin', 'flæsk', 'bacon', 'skinke', 'medister', 'pølse', 'pølser', 'pancetta', 'chorizo', 'salsiccia', 'kotelet', 'koteletter', 'leverpostej', 'serrano', 'prosciutto', 'spegepølse', 'rullepølse']], ['Lam', ['=lam', 'lamme', 'lammekød', 'lammekølle', 'lammekrone']]];
const ANIMAL = ['æg', 'mælk', 'fløde', 'smør', 'ost', 'yoghurt', 'skyr', 'fraiche', 'honning', 'mascarpone', 'ricotta', 'parmesan', 'feta', 'mozzarella', 'kærnemælk', 'ymer', 'gelatine', 'kvark', 'burrata', 'halloumi'];
const PLANT = ['plante', 'vegansk', 'havre', 'soja', 'mandel', 'kokos', 'ris', 'vegetabilsk', 'oliven'];
const hitWord = (w, k) => (k[0] === '=' ? w === k.slice(1) : w === k || w.startsWith(k) || (k.length >= 3 && w.endsWith(k) && w.length > k.length + 1));
const nrmW = (s) => String(s || '').toLowerCase().replace(/[^a-zæøå0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const TC = new Map();
export function recipeTypes(id) {
  const r = state.recipes[id]; if (!r) return []; if (TC.has(r)) return TC.get(r);
  const found = new Set(); let animal = false;
  (r.ingredients || []).forEach((i) => { const n = nrmW(i.name); if (/bouillon|fond\b|terning/.test(n)) return; const words = n.split(' ');
    words.forEach((w) => { if (/sauce|pasta$|essens|smag$/.test(w)) return; for (const [t, keys] of PROT) { if (keys.some((k) => hitWord(w, k))) { found.add(t); break; } } });
    if (!words.some((w) => PLANT.some((p) => w.startsWith(p))) && ANIMAL.some((k) => words.some((w) => w === k || (k.length >= 3 && w.endsWith(k) && !w.endsWith('postej')) || (k !== 'ost' && w.startsWith(k) && !w.startsWith('æggefri'))))) animal = true; });
  let out = TYPES.filter((t) => found.has(t)); if (!out.length && (r.ingredients || []).length) out = animal ? ['Vegetar'] : ['Vegansk'];
  TC.set(r, out); return out;
}
export function recipeMins(id) { const r = state.recipes[id] || {}; const t = String(r.time || '').toLowerCase().split('+')[0]; if (!t.trim()) return null; let m = 0, hit = false;
  const h = t.match(/(\d+(?:[.,]\d+)?)(?:\s*-\s*\d+(?:[.,]\d+)?)?\s*(?:time|t\b)/); if (h) { m += parseFloat(h[1].replace(',', '.')) * 60; hit = true; }
  const mi = t.match(/(\d+)(?:\s*-\s*\d+)?\s*min/); if (mi) { m += +mi[1]; hit = true; } return hit ? m : null; }

/* ---------- Læg ingredienser på indkøbslisten (som Madro-appens "Vælg ingredienser") ---------- */
const PANTRY = ['salt', 'peber', 'vand', 'olie', 'olivenolie', 'rapsolie', 'neutral olie', 'sukker', 'flagesalt', 'havsalt'];
const SPICES = ["peber","peberkorn","hvid peber","karry","spidskommen","paprika","kanel","laurbær","timian","oregano","rosmarin","krydderi","muskat","kardemomme","gurkemeje","chiliflager","chilipulver","cayenne","stødt","hvidløgspulver","løgpulver","nellike","stjerneanis","fennikelfrø","korianderfrø","sennepsfrø","allehånde","garam masala","sumak","safran","basilikum tørret","tørret","herbes de provence","italiensk krydderi","taco krydderi","tacokrydderi","grillkrydderi","provence","ingefær stødt","chili flakes","enebær","dild tørret","estragon","merian","salvie tørret","fem krydderi","ras el hanout","za'atar","zaatar","vaniljepulver"];

export const normN = (s) => String(s || '').toLowerCase().replace(/[éèêë]/g, 'e').replace(/[îïí]/g, 'i').replace(/[àáâ]/g, 'a').replace(/[ôóö]/g, 'o').replace(/[üúû]/g, 'u').replace(/[^a-zæøå0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
function isSpice(name, unit) { const n = normN(name), u = normN(unit || ''); if (/frisk|bundt|kvist|potte/.test(n + ' ' + u)) return false;
  if (/peberfrugt|peberrod|chili(?!flager|pulver| flakes)/.test(n) && !/stødt|tørret|pulver|flager/.test(n)) return false; return SPICES.some((w) => n === w || n.includes(w)); }
// Rækkerne til én ret: mængde efter antal personer; det, man sikkert har, eller som allerede står på listen, er fravalgt
export function shopRows(rid, servings) {
  const r = state.recipes[rid] || {}; const f = (Number(servings) || r.servings || 4) / (r.servings || 4);
  return (r.ingredients || []).map((i) => { const pantry = PANTRY.includes(normN(i.name)) || isSpice(i.name, i.unit); const a = i.amount != null ? Math.round(i.amount * f * 100) / 100 : null;
    const onList = state.shopping.find((x) => normN(x.name) === normN(i.name) && (x.from || []).includes(r.title));
    return { name: i.name, unit: i.unit || '', amount: a, on: !(pantry || onList), note: pantry ? 'har du sikkert' : onList ? (onList.checked ? 'købt' : 'står på listen') : '' }; });
}
// blocks: [{ eid, wk, title, rows }] – varerne lægges sammen med listen, og retterne markeres som handlet (samme felter som i appen)
export async function shopAdd(blocks) {
  if (!fs || !state.fid) throw new Error('Madro er ikke forbundet');
  const items = blocks.flatMap((b) => b.rows.filter((x) => x.on).map((x) => ({ name: x.name, unit: x.unit, amount: x.amount, from: b.title })));
  const merged = []; const addPart = (parts, from, a) => { if (from && a != null && isFinite(a)) parts[from] = Math.round(((parts[from] || 0) + a) * 100) / 100; };
  items.forEach((it) => { const m = merged.find((x) => normN(x.name) === normN(it.name) && x.unit === it.unit);
    if (m) { m.amount = (m.amount != null && it.amount != null) ? m.amount + it.amount : (m.amount ?? it.amount); if (it.from && !m.from.includes(it.from)) m.from.push(it.from); addPart(m.parts, it.from, it.amount); }
    else { const parts = {}; addPart(parts, it.from, it.amount); merged.push({ name: it.name, unit: it.unit || '', amount: it.amount, from: it.from ? [it.from] : [], parts }); } });
  const ref = fs.doc('families/' + state.fid + '/lists/shopping');
  await fs.runTransaction(async (tx) => { const d = await tx.get(ref); const list = ((d.exists && d.data().items) || []).map((x) => ({ ...x }));
    merged.forEach((it) => { if (it.amount != null && !isFinite(it.amount)) it.amount = null;
      const ex = list.find((x) => !x.checked && normN(x.name) === normN(it.name) && (x.unit || '') === it.unit);
      if (ex) { ex.amount = (ex.amount != null && it.amount != null) ? Math.round((ex.amount + it.amount) * 100) / 100 : (ex.amount ?? it.amount); ex.from = [...new Set([...(ex.from || []), ...it.from])]; const pp = { ...(ex.parts || {}) }; Object.entries(it.parts).forEach(([k, v]) => { pp[k] = Math.round(((pp[k] || 0) + v) * 100) / 100; }); ex.parts = pp; }
      else list.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: it.name, unit: it.unit, amount: it.amount == null ? null : Math.round(it.amount * 100) / 100, from: it.from, parts: it.parts, checked: false, createdAt: Date.now() }); });
    tx.set(ref, { items: list, updatedAt: Date.now() }, { merge: true }); });
  const byWk = {}; blocks.forEach((b) => { if (b.eid && b.wk) (byWk[b.wk] = byWk[b.wk] || []).push(b); });
  for (const [wk, bs] of Object.entries(byWk)) {
    const pref = fs.doc('families/' + state.fid + '/plans/' + wk);
    await fs.runTransaction(async (tx) => { const d = await tx.get(pref); const entries = ((d.exists && d.data().entries) || []).map((x) => { const b = bs.find((y) => y.eid === x.id); if (!b) return x;
      const old = x.shopped || { added: [], skipped: [] }; const added = [...new Set([...(old.added || []), ...b.rows.filter((r) => r.on).map((r) => r.name)])];
      return { ...x, shopped: { at: Date.now(), added, skipped: b.rows.filter((r) => !r.on).map((r) => r.name).filter((n) => !added.includes(n)) } }; });
      tx.set(pref, { entries }, { merge: true }); });
  }
  return items.length;
}

// Fjern et punkt fra madplanen (samme dokument som Madro-appen)
export async function removeFromPlan(wk, eid) {
  if (!fs || !state.fid) throw new Error('Madro er ikke forbundet');
  const ref = fs.doc('families/' + state.fid + '/plans/' + wk);
  await fs.runTransaction(async (tx) => { const d = await tx.get(ref); const entries = ((d.exists && d.data().entries) || []).filter((x) => x.id !== eid); tx.set(ref, { entries }, { merge: true }); });
}

// Hvem i familien kan lide retten (samme som Madro: r.kids[id] = true/false; gamle "børn"-mærker tæller for de to første)
export const kidsList = () => (Array.isArray(state.kids) && state.kids.length ? state.kids : []);
export function kidLikes(rid, kid) { const r = state.recipes[rid] || {}; const m = r.kids || {}; if (m[kid] === true || m[kid] === false) return m[kid]; if (kid in m) return null;
  return (kid === 'c1' || kid === 'c2') && (r.tags || []).some((t) => /b(ø|o)rn/i.test(t)) ? true : null; }
export const likers = (rid) => kidsList().filter((k) => kidLikes(rid, k.id) === true);
