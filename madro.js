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
    unsubs.push(fs.doc('families/' + fid + '/meta/settings').onSnapshot((d) => { const s = d.exists ? d.data() : {}; state.kids = Array.isArray(s.kids) ? s.kids : []; state.stores = Array.isArray(s.stores) ? s.stores : ['Netto', 'Rema 1000', 'Lidl']; state.primary = s.primary || state.stores[0] || 'Butik'; onChange(); }, () => {}));
    unsubs.push(fs.doc('families/' + fid + '/meta/freq').onSnapshot((d) => { state.freq = (d.exists && d.data().c) || {}; onChange(); }, () => {}));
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
  bumpFreq(name);
}
// Hvor ofte en vare tilføjes (samme tæller som Madro-appen: meta/freq) – bruges til forslag
function bumpFreq(name) { const k = normN(name); if (!k || !fs || !state.fid) return; state.freq = { ...(state.freq || {}), [k]: ((state.freq || {})[k] || 0) + 1 };
  fs.doc('families/' + state.fid + '/meta/freq').set({ c: state.freq }, { merge: true }).catch(() => {}); }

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

/* ---------- Kategorier og forslag (samme regler som Madro-appen) ---------- */
export const CATS=["Frugt & grønt","Brød & bager","Kød & fisk","Pålæg","Mejeri","Ost","Frost","Kolonial","Morgenmad","Snacks & slik","Drikkevarer","Vin & øl","Baby & børn","Husholdning","Personlig pleje","Apotek","Kæledyr","Andet"];
export const CAT_EMO={"Frugt & grønt":"🥕","Brød & bager":"🥖","Kød & fisk":"🥩","Pålæg":"🥪","Mejeri":"🥛","Ost":"🧀","Frost":"❄️","Kolonial":"🫙","Morgenmad":"🥣","Snacks & slik":"🍫","Drikkevarer":"🥤","Vin & øl":"🍷","Baby & børn":"🍼","Husholdning":"🧻","Personlig pleje":"🧴","Apotek":"💊","Kæledyr":"🐾","Andet":"🛒","Øvrige":"🛒","Øvrige indkøb":"🛒","Fundet":"✓"};
const CAT_OLD={"Brød":"Brød & bager","Mejeri & æg":"Mejeri","Krydderier & bagning":"Kolonial"};
const CAT_RULES=[
 ["Drikkevarer",["æblemost","=most"]],
 ["Snacks & slik",["pebernødder","chokoladekiks"]],
 ["Kolonial",["i tomat","hakkede tomater","flåede tomater","passata","tomatpuré","tomatpure","kokosmælk","tun i","makrel","sardiner","bouillon","dåse","kikærter","kidneybønner","sorte bønner","hvide bønner","linser","bønner i","majs på dåse","kartoffelmel","majsstivelse","maizena","chiliflager","chilipulver","chilisauce","sweet chili","sriracha","stødt","peberkorn","hvidløgspulver","løgpulver","sovsekulør","kulør","jævner"]],
 ["Baby & børn",["bleer","=ble","vådservietter","babygrød","grødpulver","modermælk","babymos","sutter","sut","sutteflaske","bleposer"]],
 ["Apotek",["plaster","hovedpine","panodil","pamol","ipren","treo","halstablet","halspastil","vitamin","multivitamin","næsespray","termometer","håndkøb","smertestillende","allergi","fiskeolie","omega"]],
 ["Kæledyr",["hundefoder","kattefoder","kattegrus","godbid","hundesnack","kattemad","hundemad","tyggeben"]],
 ["Husholdning",["toiletpapir","køkkenrulle","opvask","vaskemiddel","skyllemiddel","affaldsposer","frysepose","fryseposer","folie","husholdningsfilm","bagepapir","stearinlys","fyrfadslys","=lys","rengøring","klude","svamp","grydesvamp","pålægsposer","wc","toiletrens","kalkfjerner","tørretumbler","sølvpapir"]],
 ["Personlig pleje",["tandpasta","tandbørste","tandtråd","shampoo","balsam","sæbe","håndsæbe","bodylotion","deodorant","=deo","bind","tamponer","trusseindlæg","barberblade","barberskum","vatrondeller","vatpinde","hudcreme","solcreme","læbepomade"]],
 ["Frost",["frost","frosne","frossen","=is","flødeis","isvafler","pommes frites","pizza","fiskefileter frost"]],
 ["Pålæg",["leverpostej","postej","spegepølse","rullepølse","hamburgerryg","skinke","salami","pålæg","remoulade","sylte","kyllingepålæg","hønsesalat","italiensk salat","tunsalat","rejesalat","pålægssalat","hummus"]],
 ["Ost",["=ost","feta","mozzarella","parmesan","cheddar","brie","camembert","gouda","danbo","havarti","mascarpone","ricotta","halloumi","burrata","rygeost","hytteost","smøreost"]],
 ["Morgenmad",["havregryn","müsli","musli","granola","cornflakes","havrefras","=fras","morgenmad","ota","weetabix","cheerios","rice krispies","guldkorn"]],
 ["Mejeri",["mælk","fløde","creme fraiche","crème fraîche","yoghurt","skyr","ymer","kærnemælk","smør","=æg","æg","kvark","margarine","piskefløde","madlavningsfløde","kefir"]],
 ["Frugt & grønt",["løg","porre","gulerod","gulerødder","kartoffel","kartofler","kål","broccoli","salat","agurk","tomat","peberfrugt","squash","courgette","aubergine","champignon","svampe","spinat","rucola","persille","koriander","basilikum","dild","purløg","mynte","ingefær","chili","citron","=lime","æble","pære","banan","appelsin","mandarin","klementin","druer","avocado","selleri","rødbede","pastinak","græskar","bær","frugt","grønt","krydderurter","majs","ærter","bønner","asparges","fennikel","radiser","kiwi","melon","ananas","mango"]],
 ["Brød & bager",["brød","pita","tortilla","wraps","boller","baguette","knækbrød","burgerboller","rundstykker","croissant","wienerbrød","kanelsnegl","flutes","flûtes","sandwich"]],
 ["Kød & fisk",["hakket","kød","kylling","flæsk","steg","kotelet","kalkun","bacon","pølse","pølser","medister","laks","torsk","fisk","rejer","frikadelle","mørbrad","nakke","filet","bryst","=lam","culotte","bøf","ribben","andebryst","andelår","=and","kyllingelår","rødspætte","sild","muslinger"]],
 ["Kolonial",["ris","pasta","spaghetti","penne","nudler","lasagneplader","couscous","bulgur","quinoa","olie","eddike","sennep","ketchup","mayonnaise","soja","honning","peanutbutter","syltetøj","marmelade","nødder","mandler","tahin","pesto","oliven","kapers","sirup","salt","peber","karry","spidskommen","paprika","kanel","laurbær","timian","oregano","rosmarin","krydderi","bagepulver","natron","gær","sukker","flormelis","hvedemel","rugmel","=mel","mel","vanilje","kakao","muskat","kardemomme","gurkemeje","rasp","rosiner","dressing","sauce","bouillon","fond","konserves","chokoladeknapper","marcipan","nutella"]],
 ["Snacks & slik",["chips","slik","chokolade","kiks","småkager","popcorn","lakrids","vingummi","peanuts","saltstænger","dip","nachos","snacks","bolsjer","pebernødder"]],
 ["Vin & øl",["=øl","=vin","rødvin","hvidvin","rosé","rosevin","champagne","cava","prosecco","snaps","spiritus","gin","whisky","vodka","=rom","cider","porter","pilsner","julebryg","hvidtøl","portvin"]],
 ["Drikkevarer",["iste","cola","juice","saft","sodavand","danskvand","kaffe","=te","mineralvand","=vand","kildevand","energidrik","smoothie","kakao drik","cacao"]]
];
const COMMON=["mælk","minimælk","letmælk","sødmælk","kærnemælk","havredrik","fløde","piskefløde","madlavningsfløde","creme fraiche","yoghurt","skyr","smør","smørbar","ost","revet ost","mozzarella","feta","parmesan","flødeost","hytteost","æg","rugbrød","toastbrød","franskbrød","boller","pitabrød","tortillas","knækbrød","havregryn","müsli","cornflakes","havrefras","kaffe","te","juice","appelsinjuice","sodavand","danskvand","øl","vin","vand",
"agurk","tomater","cherrytomater","salat","peberfrugt","løg","rødløg","hvidløg","porrer","gulerødder","kartofler","bagekartofler","søde kartofler","broccoli","blomkål","spidskål","hvidkål","squash","champignon","spinat","avocado","citron","lime","bananer","æbler","pærer","appelsiner","klementiner","vindruer","jordbær","blåbær","ingefær","persille","purløg","dild","basilikum","koriander","forårsløg",
"hakket oksekød","hakket svinekød","hakket kylling","kyllingebryst","kyllingelår","hel kylling","bacon","pølser","medisterpølse","skinke","leverpostej","rullepølse","spegepølse","pålæg","laks","torsk","rejer","tun i vand","makrel i tomat","fiskefrikadeller","frikadeller","flæskesteg","koteletter",
"pasta","spaghetti","penne","lasagneplader","ris","basmatiris","jasminris","couscous","nudler","hvedemel","sukker","flormelis","bagepulver","gær","salt","peber","karry","paprika","oregano","kanel","olivenolie","rapsolie","eddike","sennep","ketchup","mayonnaise","remoulade","soja","hakkede tomater","flåede tomater","tomatpuré","kokosmælk","kikærter","kidneybønner","linser","bouillon","honning","syltetøj","nutella","peanutbutter","rosiner","nødder","mandler",
"frosne ærter","frosne grøntsager","pommes frites","is","pizza","chips","popcorn","slik","chokolade","kiks","peanuts",
"toiletpapir","køkkenrulle","opvaskemiddel","opvasketabs","vaskemiddel","skyllemiddel","affaldsposer","fryseposer","husholdningsfilm","sølvpapir","bagepapir","tandpasta","shampoo","håndsæbe","bleer","servietter","stearinlys","batterier"];
function guessCat(name) { const n = normN(name), words = n.split(' ');
  for (const [cat, keys] of CAT_RULES) { for (const k0 of keys) { if (k0[0] === '=') { const k = k0.slice(1); if (words.includes(k) || (k.length > 1 && words.some((w) => w.endsWith(k) && w.length > k.length + 2 && k !== 'is' && k !== 'and' && k !== 'te' && k !== 'lys'))) return cat; } else if (n.includes(normN(k0))) return cat; } }
  return 'Andet'; }
export const catOf = (it) => { let c = it.category; if (c === 'Mejeri & æg') { const g = guessCat(it.name); return g === 'Ost' ? 'Ost' : 'Mejeri'; } c = CAT_OLD[c] || c; return CATS.includes(c) ? c : guessCat(it.name); };
export const storeOf = (it) => it.store || state.primary || 'Butik';
// Forslag: det, I ofte køber (uden noget skrevet), ellers varer der passer til det skrevne – ikke det, der allerede står på listen
export function suggestions(q) {
  const c = state.freq || {}; const nq = normN(q); const names = new Map(); const put = (n) => { const k = normN(n); if (k && !names.has(k)) names.set(k, n); };
  Object.keys(c).forEach(put); COMMON.forEach(put);
  const open = new Set(state.shopping.filter((x) => !x.checked).map((x) => normN(x.name)));
  let list = [...names.entries()].map(([k, n]) => ({ k, n, f: c[k] || 0 })).filter((x) => !open.has(x.k));
  if (!nq) return list.filter((x) => x.f > 0).sort((a, b) => b.f - a.f || a.n.localeCompare(b.n, 'da')).slice(0, 15);
  const score = (x) => { const w = x.k.split(' '); if (x.k.startsWith(nq)) return 3; if (w.some((p) => p.startsWith(nq))) return 2; if (x.k.includes(nq)) return 1; return 0; };
  const sc = list.map((x) => ({ ...x, s: score(x) })).filter((x) => x.s > 0); const strong = sc.filter((x) => x.s >= 2).length;
  return sc.filter((x) => x.s >= 2 || strong < 5).sort((a, b) => b.s - a.s || b.f - a.f || a.k.length - b.k.length || a.n.localeCompare(b.n, 'da')).slice(0, 12);
}

/* ---------- Foreslå ugens madplan: retterne vælges, så indkøb kan bruges igen (rester fra én ret bruges i en anden) ---------- */
const STOP = ['hakket', 'hakkede', 'frisk', 'friske', 'revet', 'revne', 'dåse', 'fintsnittet', 'finthakket', 'stor', 'store', 'lille', 'små', 'skiver', 'i', 'og', 'til', 'eller', 'groft', 'tørret', 'tørrede', 'kogte', 'kogt', 'evt'];
const COMMONW = new Set(['løg', 'hvidløg', 'smør', 'mel', 'hvedemel', 'mælk', 'æg', 'vand']); // findes i næsten alt – tæller lidt
const ingKeys = (name) => { const w = normN(name).split(' ').filter((x) => x && !STOP.includes(x)); return w.length ? [w.join(' '), w[w.length - 1]] : []; };
function keysOf(rid) { const r = state.recipes[rid] || {}; const out = new Map();
  (r.ingredients || []).forEach((i) => { if (PANTRY.includes(normN(i.name)) || isSpice(i.name, i.unit)) return; const ks = ingKeys(i.name); if (!ks.length) return; out.set(ks[1], i.name); });
  return out; }
export function suggestWeek(dates, opts = {}) {
  const planned = new Set(); const baseKeys = new Map();
  Object.values(state.plans).forEach((l) => (l || []).forEach((e) => { if (e.recipeId) planned.add(e.recipeId); }));
  (opts.keepIds || []).forEach((rid) => keysOf(rid).forEach((v, k) => baseKeys.set(k, v)));
  const pool = (state.all || []).filter((r) => mealMatch(r, 'Aftensmad') && (state.recipes[r.id] || {}).ingredients && !planned.has(r.id) && !(opts.skip || []).includes(r.id));
  const chosen = []; const used = new Map(baseKeys); let lastType = '';
  const score = (r) => { const K = keysOf(r.id); let shared = []; K.forEach((v, k) => { if (used.has(k)) shared.push(v); });
    const s = shared.reduce((a, n) => a + (COMMONW.has(ingKeys(n)[1]) ? 0.3 : 2), 0) + likers(r.id).length * 0.8 - (recipeTypes(r.id)[0] && recipeTypes(r.id)[0] === lastType ? 1.5 : 0) + Math.random() * 0.6;
    return { r, s, shared: shared.filter((n) => !COMMONW.has(ingKeys(n)[1])) }; };
  const out = [];
  dates.forEach((d, i) => { const ranked = pool.filter((r) => !chosen.includes(r.id)).map(score).sort((a, b) => b.s - a.s);
    const fixed = opts.fixed && opts.fixed[i]; const pick = fixed ? ranked.find((x) => x.r.id === fixed) || score(pool.find((r) => r.id === fixed) || ranked[0].r) : ranked[0];
    if (!pick) return; chosen.push(pick.r.id); keysOf(pick.r.id).forEach((v, k) => used.set(k, v)); lastType = recipeTypes(pick.r.id)[0] || '';
    out.push({ date: d, rid: pick.r.id, title: pick.r.title, shared: pick.shared, alts: ranked.slice(0, 8).map((x) => x.r.id) }); });
  return out;
}

// Afslut indkøb (som i Madro-appen): de fundne varer gemmes som en tur i arkivet og fjernes fra listen – retterne står så som "Handlet"
export async function finishTrip() {
  if (!fs || !state.fid) throw new Error('Madro er ikke forbundet');
  const found = state.shopping.filter((x) => x.checked); if (!found.length) return 0;
  const trip = { date: new Date().toISOString(), count: found.length, items: found.map((it) => ({ from: it.from || [], pack: it.pack || null, name: it.name, amount: it.amount == null ? null : it.amount, unit: it.unit || '', store: it.foundStore || storeOf(it), category: catOf(it) })) };
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  await fs.doc('families/' + state.fid + '/archive/' + id).set(trip);
  const ref = fs.doc('families/' + state.fid + '/lists/shopping');
  const ids = new Set(found.map((x) => x.id));
  await fs.runTransaction(async (tx) => { const d = await tx.get(ref); const items = ((d.exists && d.data().items) || []).filter((x) => !(x.checked && ids.has(x.id))); tx.set(ref, { items, updatedAt: Date.now() }, { merge: true }); });
  return found.length;
}

// Ret eller slet en vare på indkøbslisten
export async function updateItem(id, patch) {
  if (!fs || !state.fid) throw new Error('Madro er ikke forbundet');
  const ref = fs.doc('families/' + state.fid + '/lists/shopping');
  state.shopping = state.shopping.map((x) => (x.id === id ? { ...x, ...patch } : x)); onChange();
  await fs.runTransaction(async (tx) => { const d = await tx.get(ref); const items = ((d.exists && d.data().items) || []).map((x) => (x.id === id ? { ...x, ...patch } : x)); tx.set(ref, { items, updatedAt: Date.now() }, { merge: true }); });
}
export async function deleteItem(id) {
  if (!fs || !state.fid) throw new Error('Madro er ikke forbundet');
  const ref = fs.doc('families/' + state.fid + '/lists/shopping');
  state.shopping = state.shopping.filter((x) => x.id !== id); onChange();
  await fs.runTransaction(async (tx) => { const d = await tx.get(ref); const items = ((d.exists && d.data().items) || []).filter((x) => x.id !== id); tx.set(ref, { items, updatedAt: Date.now() }, { merge: true }); });
}
export const UNITS = ['', 'stk', 'g', 'kg', 'ml', 'cl', 'dl', 'l', 'pk', 'ds', 'bdt', 'fed', 'tsk', 'spsk', 'ps', 'fl', 'rl'];

// Varer på listen, der stammer fra en ret (lagt på fra madplanen og ikke fundet endnu)
export function dishItems(title, added) { const A = (added || []).map(normN); return state.shopping.filter((x) => !x.checked && (x.from || []).includes(title) && (!A.length || A.includes(normN(x.name)))); }
// Fjern rettens varer: står varen også til andre retter, trækkes kun rettens del fra
export async function removeDishItems(title, added) {
  if (!fs || !state.fid) throw new Error('Madro er ikke forbundet');
  const A = (added || []).map(normN); const ref = fs.doc('families/' + state.fid + '/lists/shopping');
  await fs.runTransaction(async (tx) => { const d = await tx.get(ref); const items = [];
    ((d.exists && d.data().items) || []).forEach((x) => { if (x.checked || !(x.from || []).includes(title) || (A.length && !A.includes(normN(x.name)))) { items.push(x); return; }
      const from = (x.from || []).filter((t) => t !== title); if (!from.length) return;
      const parts = { ...(x.parts || {}) }; const part = parts[title]; delete parts[title];
      const amount = x.amount != null && part != null ? Math.max(0, Math.round((x.amount - part) * 100) / 100) : x.amount;
      items.push({ ...x, from, parts, amount }); });
    tx.set(ref, { items, updatedAt: Date.now() }, { merge: true }); });
}
// Er ordet en kendt vare? (bruges til at dele en indtalt sætning op i varer: "2 liter mælk toastbrød og remoulade")
export const isProduct = (w) => { const n = normN(w); if (n.length < 2) return false; return COMMON.includes(n) || guessCat(n) !== 'Andet'; };
