/* drinkart.js – illustrationer af drinks (egne tegninger i SVG, ingen filtre – vægskærmen tåler ikke slør).
   Hver drink tegnes ud fra opskriften: glastype (også kobberkrus til mules, sølvbæger til julep, hurricane-glas til tiki),
   væskens farve og lag (sunrise, fløde-top, skum, crema), is (stor terning, terninger eller knust is) og pynt
   (skiver, både, twist, kirsebær, oliven, paraply, ananas, mynte, bær, bønner, selleri, kanel, flødeskum, damp). */
const hex = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); const n = m ? parseInt(m[1], 16) : 0xe58ad9; return [n >> 16, (n >> 8) & 255, n & 255]; };
const rgb = (a) => `rgb(${a.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(',')})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lit = (c, t) => mix(c, [255, 255, 255], t);
const drk = (c, t) => c.map((v) => v * t);
const sat = (c, k) => { const m = (c[0] + c[1] + c[2]) / 3; return c.map((v) => Math.max(0, Math.min(255, m + (v - m) * k))); };
const f = (n) => +(+n).toFixed(1);
function rng(seed) { let s = 7; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const GL = {
  hb: { o: 'M30 14L33.5 87Q34 92 39 92H61Q66 92 66.5 87L70 14', i: 'M32.4 14L35.6 84.5Q35.9 87.5 39 87.5H61Q64.1 87.5 64.4 84.5L67.6 14Z', rim: [50, 14, 20, 3.2], top: 24, bot: 87.5, hw: (y) => 17.6 - (y - 14) * 0.045, sh: [50, 93, 20] },
  hu: { o: 'M35 12C28 32 30 48 41 60C45 65 46 70 47.5 74V85H52.5V74C54 70 55 65 59 60C70 48 72 32 65 12', i: 'M37 12C31 32 33 47 43 58.5C46 62 47.5 66 48.5 70H51.5C52.5 66 54 62 57 58.5C67 47 69 32 63 12Z', rim: [50, 12, 15, 2.6], top: 21, bot: 70, hw: (y) => (y < 26 ? 13 + (y - 12) * 0.21 : y < 39 ? 16 : Math.max(1.5, 16 - (y - 39) * 0.46)), foot: [50, 88, 15], sh: [50, 91, 17] },
  rk: { o: 'M22 40L26 85Q26.5 91 32 91H68Q73.5 91 74 85L78 40', i: 'M24.4 40L28 81.5Q28.3 84.5 31.5 84.5H68.5Q71.7 84.5 72 81.5L75.6 40Z', rim: [50, 40, 28, 4.2], top: 53, bot: 84.5, hw: (y) => 25.6 - (y - 40) * 0.087, sh: [50, 92, 27], base: 1 },
  mt: { o: 'M14 20L50 58L86 20', i: 'M18.6 20L50 53.6L81.4 20Z', rim: [50, 20, 36, 4.4], top: 27, bot: 53.6, hw: (y) => Math.max(0, (53.6 - y) * 0.934), stem: [58, 87], foot: [50, 89, 17], sh: [50, 92, 19] },
  cp: { o: 'M16 30C16 50 32 60 50 60C68 60 84 50 84 30', i: 'M18.4 30C19 48.5 33.5 57.6 50 57.6C66.5 57.6 81 48.5 81.6 30Z', rim: [50, 30, 34, 4.4], top: 37, bot: 57.6, hw: (y) => 31.6 * Math.sqrt(Math.max(0, 1 - ((y - 30) / 27.6) ** 2)), stem: [60, 87], foot: [50, 89, 17], sh: [50, 92, 19] },
  fl: { o: 'M40 8C37 32 39 52 47 64H53C61 52 63 32 60 8', i: 'M41.8 8C39.4 32 41 50.5 48 62H52C59 50.5 60.6 32 58.2 8Z', rim: [50, 8, 10, 2], top: 18, bot: 62, hw: (y) => (y < 40 ? 8.2 + (y - 8) * 0.03 : Math.max(1.5, 9.2 - (y - 40) * 0.33)), stem: [64, 88], foot: [50, 90, 13], sh: [50, 93, 15] },
  wn: { o: 'M27 14C22 40 34 58 50 58C66 58 78 40 73 14', i: 'M29.3 14C25.5 39 36 55.6 50 55.6C64 55.6 74.5 39 70.7 14Z', rim: [50, 14, 23, 3.4], top: 27, bot: 55.6, hw: (y) => (y < 34 ? 20.7 + (y - 14) * 0.1 : 22.7 * Math.sqrt(Math.max(0, 1 - ((y - 34) / 21.6) ** 2))), stem: [58, 87], foot: [50, 89, 16], sh: [50, 92, 18] },
  mg: { o: 'M26 26V82Q26 90 34 90H62Q70 90 70 82V26', i: 'M28.5 26V81Q28.5 86.5 34 86.5H62Q67.5 86.5 67.5 81V26Z', rim: [48, 26, 22, 3.4], cx: 48, top: 36, bot: 86.5, hw: () => 19.5, handle: 'M70 38H76Q86 38 86 49V59Q86 70 76 70H70', sh: [50, 92, 26] },
  sh: { o: 'M34 44L38 87Q38.4 91 42 91H58Q61.6 91 62 87L66 44', i: 'M36.2 44L39.6 84.5H60.4L63.8 44Z', rim: [50, 44, 16, 2.6], top: 52, bot: 84.5, hw: (y) => 13.8 - (y - 44) * 0.084, sh: [50, 92, 15], base: 1 },
  cu: { metal: ['#ffd2ad', '#d9824a', '#8a3d1a', '#f0a070'], o: 'M27 32L30.5 84Q31 90 37 90H59Q65 90 65.5 84L69 32Z', rim: [48, 32, 21, 3.4], cx: 48, top: 32, handle: 'M68 42H75Q84 42 84 52V60Q84 70 75 70H67', sh: [50, 92, 25] },
  ju: { metal: ['#ffffff', '#c9d2d9', '#7d8892', '#e6edf2'], o: 'M30 34L34 86Q34.4 90 38 90H62Q65.6 90 66 86L70 34Z', rim: [50, 34, 20, 3.2], top: 34, sh: [50, 92, 22] },
};
export const GLASS_KEYS = ['hb', 'rk', 'mt', 'cp', 'fl', 'wn', 'mg', 'sh'];

/* ---------- pynt ---------- */
const CIT = { lime: ['#9ad94f', '#4f9a22', '#e9f7c8'], citron: ['#ffe34d', '#d9a514', '#fff9d6'], appelsin: ['#ffa42e', '#e2701a', '#ffe9c4'], grape: ['#ff8a72', '#e0603a', '#ffe3d6'], agurk: ['#cfe9a6', '#2f6a2a', '#eef8dc'] };
function wheel(x, y, r, [c1, c2, c3], rot = -18, cut = true) {
  const seg = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = k * Math.PI / 4; return `<path d="M0 0L${f((r - 2.3) * Math.cos(a))} ${f((r - 2.3) * Math.sin(a))}" stroke="${c3}" stroke-width=".9"/>`; }).join('');
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><circle r="${r}" fill="${c2}"/><circle r="${f(r - 1.3)}" fill="${c3}"/><circle r="${f(r - 2.3)}" fill="${c1}"/>${seg}<circle r="1.2" fill="${c3}"/><path d="M${f(-r * 0.62)} ${f(-r * 0.2)}A${f(r * 0.66)} ${f(r * 0.66)} 0 0 1 ${f(-r * 0.2)} ${f(-r * 0.62)}" stroke="#fff" stroke-width="1.1" stroke-linecap="round" fill="none" opacity=".6"/>${cut ? `<path d="M0 0V${f(r + 0.6)}" stroke="#140a05" stroke-width="1.7" opacity=".7"/>` : ''}</g>`;
}
function wedge(x, y, r, [c1, c2, c3], rot = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><path d="M${-r} 0A${r} ${r} 0 0 0 ${r} 0Z" fill="${c2}"/><path d="M${f(-r + 1.4)} 0A${f(r - 1.4)} ${f(r - 1.4)} 0 0 0 ${f(r - 1.4)} 0Z" fill="${c3}"/><path d="M${f(-r + 2.4)} 0A${f(r - 2.4)} ${f(r - 2.4)} 0 0 0 ${f(r - 2.4)} 0Z" fill="${c1}"/>${[30, 60, 90, 120, 150].map((d) => { const a = d * Math.PI / 180; return `<path d="M0 0L${f((r - 2.4) * Math.cos(a))} ${f((r - 2.4) * Math.sin(a))}" stroke="${c3}" stroke-width=".8"/>`; }).join('')}<path d="M${-r} 0H${r}" stroke="${c3}" stroke-width="1"/></g>`;
}
const twist = (x, y, [c1, c2], s = 1, rot = 0) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${s})" fill="none" stroke-linecap="round"><path d="M-11 13Q-6 -7 11 -9" stroke="${c2}" stroke-width="6"/><path d="M-11 13Q-6 -7 11 -9" stroke="${c1}" stroke-width="4.2"/><path d="M-9.6 9Q-5 -5 8 -7.6" stroke="#fff" stroke-width="1" opacity=".55"/><path d="M-8 11.5l1.2-.6M-5.6 4l1.3-.4M-1.6 -2.6l1.1-.7M4 -6.6l1.2-.3" stroke="${c2}" stroke-width=".7"/></g>`;
const cherry = (x, y, s = 1) => `<g transform="translate(${f(x)} ${f(y)}) scale(${s})"><path d="M0 -4C1 -13 5 -17 10 -19" stroke="#4d7a2a" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle r="5.6" fill="#b10f24"/><circle r="5.6" fill="none" stroke="#7a0714" stroke-width=".8"/><ellipse cx="-2" cy="-2.2" rx="1.9" ry="1.3" fill="#fff" opacity=".7" transform="rotate(-30 -2 -2.2)"/></g>`;
const olive = (x, y) => `<g transform="translate(${f(x)} ${f(y)})"><ellipse rx="5" ry="4" fill="#8a9a2e"/><ellipse rx="5" ry="4" fill="none" stroke="#5a6420" stroke-width=".8"/><circle cx="2.4" cy="-.3" r="1.5" fill="#d2301d"/><ellipse cx="-1.6" cy="-1.6" rx="1.6" ry=".9" fill="#fff" opacity=".45"/></g>`;
const pick = (x0, y0, x1, y1, items) => `<path d="M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}" stroke="#e9c67a" stroke-width="1.5" stroke-linecap="round"/><circle cx="${f(x0)}" cy="${f(y0)}" r="1.6" fill="#e9c67a"/>${items.map((fn, i) => fn(x0 + (x1 - x0) * (0.45 + i * 0.26), y0 + (y1 - y0) * (0.45 + i * 0.26))).join('')}`;
function umbrella(x, y, tilt = 18) {
  const cols = ['#ff4f7b', '#ffd23f', '#ff4f7b', '#ffd23f', '#ff4f7b', '#ffd23f'];
  const fan = cols.map((c, k) => { const a0 = Math.PI * (1 + k / 6), a1 = Math.PI * (1 + (k + 1) / 6); return `<path d="M0 0L${f(15 * Math.cos(a0))} ${f(9 * Math.sin(a0))}Q${f(15.6 * Math.cos((a0 + a1) / 2))} ${f(11.5 * Math.sin((a0 + a1) / 2))} ${f(15 * Math.cos(a1))} ${f(9 * Math.sin(a1))}Z" fill="${c}"/>`; }).join('');
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${tilt})"><path d="M0 0V30" stroke="#e8d3a0" stroke-width="1.4" stroke-linecap="round"/>${fan}<path d="M-15 0Q0 3.5 15 0" fill="#c22a55" opacity=".5"/><circle cy="-9.5" r="1.3" fill="#e8d3a0"/></g>`;
}
const pineapple = (x, y, rot = 18) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><path d="M-2 -8L-8 -20L-1 -12L0 -23L2 -12L9 -19L3 -8Z" fill="#3f9a3a"/><path d="M-1 -9L0 -19L1.5 -9Z" fill="#6fcf5a"/><path d="M-9 6L0 -9L9 6Q0 10 -9 6Z" fill="#ffd23f"/><path d="M-9 6Q0 10 9 6L8 8.4Q0 12 -8 8.4Z" fill="#c98a1e"/><path d="M-5 2L1 -5M-1.5 5.6L5 -1.5M-3 -1.5L3.5 5.5" stroke="#e0a520" stroke-width=".8"/></g>`;
function mint(x, y, s = 1, rot = 0) {
  const lv = [[-6, -3, -38], [6.5, -5, 36], [-5, -11, -18], [5.5, -12.5, 22], [0, -18, 0], [0, -8, 4]];
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${s})"><path d="M0 10V-8" stroke="#2f7a3a" stroke-width="1.5" stroke-linecap="round"/>${lv.map(([dx, dy, a], k) => `<g transform="translate(${dx} ${dy}) rotate(${a})"><path d="M0 -7C4.4 -4 4.4 3 0 7C-4.4 3 -4.4 -4 0 -7Z" fill="${k % 2 ? '#3aa653' : '#58c869'}"/><path d="M0 -6V6M0 -2L2.4 -3.6M0 1L-2.4 -.6M0 3.2L2.2 1.8" stroke="#1f7a36" stroke-width=".55" fill="none"/></g>`).join('')}</g>`;
}
const strawberry = (x, y, s = 1, rot = -12) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${s})"><path d="M0 -6.5c6.4 0 8.6 4.2 7.4 8.4S3.4 9 0 11c-3.4-2-6.2-5-7.4-9.1S-6.4 -6.5 0 -6.5z" fill="#e8243c"/><path d="M-3.5 -3.5c-2 1.6-2.4 4-1.4 6" stroke="#fff" stroke-width="1.1" stroke-linecap="round" fill="none" opacity=".55"/>${[[-2, -1], [2.6, -2.4], [.4, 2.6], [3.6, 1.6], [-2.6, 4], [1.2, 6.4]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx=".6" ry=".9" fill="#ffe08a"/>`).join('')}<path d="M-5.4 -6.4L-1.6 -5L0 -9.4L1.6 -5L5.4 -6.4L3 -3.4H-3Z" fill="#3f9a3a"/></g>`;
const berry = (x, y, c1, c2) => `<g transform="translate(${f(x)} ${f(y)})">${[[0, 0], [-2.6, -1.6], [2.6, -1.6], [-1.4, 2.4], [1.4, 2.4], [0, -3.2], [-3, 1], [3, 1]].map(([a, b], k) => `<circle cx="${a}" cy="${b}" r="1.9" fill="${k % 2 ? c1 : c2}"/>`).join('')}<circle cx="-1" cy="-1.4" r=".7" fill="#fff" opacity=".6"/></g>`;
const beans = (x, y) => [[-5.5, 0.6, -35], [0, -1, 0], [5.5, 0.6, 35]].map(([dx, dy, a]) => `<g transform="translate(${f(x + dx)} ${f(y + dy)}) rotate(${a})"><ellipse rx="2.9" ry="2" fill="#2e1a0e"/><path d="M-2.2 0Q0 .9 2.2 0" stroke="#8a5a2e" stroke-width=".6" fill="none"/></g>`).join('');
const passion = (x, y) => `<g transform="translate(${f(x)} ${f(y)})"><ellipse rx="9.4" ry="4.4" fill="#4a1f3c"/><ellipse rx="8" ry="3.4" fill="#f7c229"/><ellipse rx="8" ry="3.4" fill="none" stroke="#fff3b0" stroke-width=".6"/>${[[-4.4, -.4], [-1.6, 1], [1.4, -.8], [4.2, .6], [0, 0]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="1" ry=".8" fill="#24140c"/>`).join('')}</g>`;
const celery = (x, y) => `<g transform="translate(${f(x)} ${f(y)}) rotate(9)"><path d="M-2 0V-38" stroke="#7fbf4f" stroke-width="4.4" stroke-linecap="round"/><path d="M-3 -2V-37" stroke="#b9e38a" stroke-width="1" opacity=".8"/><path d="M-2 -38C-9 -40 -12 -46 -9 -52C-4 -50 -1 -45 -2 -38ZM-2 -38C4 -41 8 -47 6 -54C1 -52 -3 -46 -2 -38Z" fill="#4fa33a"/></g>`;
const cinnamon = (x, y, rot = 20) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><rect x="-2.3" y="-34" width="4.6" height="40" rx="2" fill="#9a5a2a"/><path d="M-.8 -33V5M1 -33V5" stroke="#6a3a18" stroke-width=".7"/><rect x="-2.3" y="-34" width="1.4" height="40" rx=".7" fill="#c98a4e" opacity=".6"/></g>`;
const steam = (cx, y) => `<g fill="none" stroke="#fff" stroke-linecap="round" opacity=".5"><path d="M${cx - 8} ${y}c-4-5 4-7 0-13s3-7 1-11" stroke-width="1.6"/><path d="M${cx + 2} ${y - 2}c-4-5 4-8 0-14s2-6 1-9" stroke-width="1.3"/><path d="M${cx + 11} ${y}c-3-4 3-6 0-11s2-6 1-9" stroke-width="1.1"/></g>`;
const sparkle = (x, y, s = 1) => `<path transform="translate(${f(x)} ${f(y)}) scale(${s})" d="M0 -4Q.5 -.5 4 0Q.5 .5 0 4Q-.5 .5 -4 0Q-.5 -.5 0 -4Z" fill="#fff" opacity=".9"/>`;
const cream = (cx, y, w) => `<g>${[[-0.62, 1.5, 0.34], [-0.2, -1.5, 0.42], [0.28, -1, 0.4], [0.64, 1.8, 0.32], [0, -5.5, 0.34], [-0.38, -4, 0.26], [0.36, -4.4, 0.26]].map(([dx, dy, r]) => `<circle cx="${f(cx + dx * w)}" cy="${f(y + dy)}" r="${f(r * w)}" fill="#fffaf0"/>`).join('')}<path d="M${f(cx - w * 0.55)} ${f(y - 2)}Q${f(cx - w * 0.2)} ${f(y - 9)} ${f(cx + w * 0.2)} ${f(y - 7)}" stroke="#e8dcc4" stroke-width="1" fill="none"/></g>`;

/* ---------- farver ---------- */
const CLEAR = new Set(['gin0', 'gin', 'vodka', 'rom_lys', 'tequila', 'cachaca', 'mezcal', 'sambuca']);
const SODA = new Set(['tonic', 'danskvand', 'sprite']);
const OVR = { lime: '#dbe89c', citron: '#f5eba0', passionsfrugt: '#f6b21e', appelsin: '#ffa62b', mynte: '#dfeec0', agurk: '#dcefc0', ingefaer: '#ecd9a0', aeg: '#f6ecd0', jordbaer: '#ee3b52', hindbaer: '#e22c63', kokos: '#fff8e8', honning: '#f0b030' };
const NAMED = [[/blue lagoon/, '#1b86ee'], [/long island/, '#b8651c'], [/espresso martini/, '#24110a'], [/old fashioned/, '#c8701c'], [/pi[ñn]a colada/, '#fff2c0'], [/painkiller/, '#ffd98a'], [/mojito|nojito/, '#e4f1c6'], [/cosmopolitan/, '#ee3d63'], [/aperol spritz/, '#ff7a1a'], [/manhattan|rob roy/, '#9a2412'], [/mai tai/, '#e0801c'], [/gløgg/, '#6a0f22'], [/hugo/, '#eef3c4'], [/sangria/, '#8a1230'], [/^kir$/, '#d2425c'], [/kir royal/, '#d0304e'], [/hvid portvin/, '#f2da8c'], [/mudslide/, '#b8895a'], [/singapore/, '#ea4a5c'], [/french martini/, '#cc4a7a'], [/negroni|boulevardier/, '#c9142c'], [/whisky highball|whisky ginger|rom & ginger|presbyterian|mamie/, '#e2b04a'], [/sazerac|rusty nail|bobby burns|tequila old fashioned|oaxaca/, '#c8701c'], [/ranch water/, '#eaf4e0']];
function baseCol(req, ING, name) {
  const nm = NAMED.find(([re]) => re.test(name)); if (nm) return hex(nm[1]);
  let W = 0; const s = [0, 0, 0];
  req.forEach((k) => { const d = ING[k]; if (!d) return; const cat = d[1]; let w = cat === 'mixer' || cat === 'soda' ? 3 : cat === 'likor' ? 2.4 : cat === 'bobler' ? 1.5 : cat === 'frugt' ? 1.6 : cat === 'spirit' ? 0.8 : 0.5;
    if (CLEAR.has(k)) w = 0.2; if (SODA.has(k)) w = 0.9; if (['lime', 'citron'].includes(k)) w = 0.9; if (['mynte', 'oliven', 'agurk', 'ingefaer', 'aeg', 'appelsin'].includes(k)) w = 0.25; if (k === 'rodvin') w = 3; if (k === 'angostura') w = 0.3; if (k === 'grenadine') w = 1.2; if (k === 'kirsebaer') w = 0;
    const c = hex(CLEAR.has(k) ? '#f2f7f5' : OVR[k] || d[2]); s[0] += c[0] * w; s[1] += c[1] * w; s[2] += c[2] * w; W += w; });
  const c = W ? s.map((v) => v / W) : hex('#e9a23a'); return Math.min(...c) > 215 ? mix(c, [196, 232, 242], 0.4) : Math.min(...c) > 200 ? c : sat(c, 1.3);
}

let N = 0;
export function drinkArt(rc, sz, ING) {
  const id = 'da' + (++N); const name = String(rc.n || '').toLowerCase(); const R = rng(rc.n || rc.id || 'x');
  const req = (rc.r || []).map((x) => (Array.isArray(x) ? x[0] : x)); const ks = new Set([...req, ...(rc.o || [])]);
  const has = (...k) => k.some((x) => ks.has(x)); const need = (...k) => k.some((x) => req.includes(x));
  let t = GL[rc.g] ? rc.g : 'rk'; if (/mule/.test(name)) t = 'cu'; else if (/julep/.test(name)) t = 'ju'; else if (rc.k === 'Tiki' && t === 'hb') t = 'hu';
  const g = GL[t]; const cx = g.cx || 50; const [rx0, ry0, rrx, rry] = g.rim; const metal = !!g.metal; const hot = rc.k === 'Varm' || /^varm /.test(name);
  const c = baseCol(req, ING, name);
  const creamy = need('kokos', 'irish_cream', 'kakao', 'maelk', 'tomatjuice') || (need('flode') && !need('kaffe', 'kaffelikor'));
  const fizz = !hot && (t === 'fl' || has('danskvand', 'tonic', 'sprite', 'cola', 'prosecco', 'bobler0', 'ginger_beer', 'ginger_ale', 'energidrik'));
  const crushed = !hot && (metal || need('mynte') || t === 'hu' || /caipir|bramble|smash|mai tai|nojito/.test(name));
  const noIce = /sazerac/.test(name);
  const big = !noIce && !crushed && t === 'rk' && (rc.k === 'Klassiker' || /godfather|connection|penicillin|gold rush|baileys/.test(name));
  const cubes = !noIce && !crushed && !big && !hot && ['hb', 'rk', 'wn'].includes(t);
  const top = g.top; const bot = g.bot || 86; const hwT = g.hw ? g.hw(top) : rrx - 2;
  /* væskens lag */
  let stops = [[0, lit(c, 0.3)], [0.5, c], [1, drk(c, 0.66)]]; let foam = null; let surf = lit(c, 0.45);
  if (need('cola') && !/long island/.test(name)) stops = [[0, hex('#9a441c')], [0.35, hex('#4a1a0c')], [1, hex('#1c0804')]], surf = hex('#b8602c');
  if (need('grenadine') && need('appelsinjuice', 'ananas')) { const j = hex('#ffab1f'); stops = [[0, lit(j, 0.2)], [0.5, j], [0.8, hex('#f0462c')], [1, hex('#b80f2c')]]; surf = lit(j, 0.4); }
  else if (has('grenadine') && need('appelsinjuice', 'ananas', 'passionsfrugt', 'ginger_ale')) stops = [[0, lit(c, 0.25)], [0.6, c], [1, hex('#c4122e')]];
  if (/dark .n. stormy/.test(name)) stops = [[0, hex('#4a2410')], [0.28, hex('#8a4a1f')], [0.5, hex('#e2c27a')], [1, hex('#b89a55')]], surf = hex('#7a4420');
  if (/el diablo|bramble/.test(name)) stops = /bramble/.test(name) ? [[0, hex('#7a1648')], [0.4, hex('#e9d9b0')], [1, hex('#c9b98a')]] : [[0, lit(c, 0.3)], [0.6, c], [1, hex('#5a1438')]];
  if (/new york sour/.test(name)) stops = [[0, hex('#7a1030')], [0.3, hex('#8a1436')], [0.42, hex('#e8a93a')], [1, hex('#b8791c')]];
  if (/espresso tonic/.test(name)) stops = [[0, hex('#2a140a')], [0.3, hex('#5a3018')], [0.5, hex('#d9c9a8')], [1, hex('#eaf2f0')]], surf = hex('#c49a6a');
  if (/white russian/.test(name)) stops = [[0, hex('#fbf4e4')], [0.28, hex('#ead9bd')], [0.6, hex('#6b4127')], [1, hex('#2a160c')]], surf = hex('#fffaf0');
  if (hot && need('flode') && need('kaffe')) stops = [[0, hex('#fffaf0')], [0.2, hex('#f1e6d0')], [0.23, hex('#3b2416')], [1, hex('#170c06')]], surf = hex('#fffdf6');
  if (need('aeg') || (has('aeg') && /sour|fizz|lady|clover/.test(name)) || /pisco/.test(name)) foam = ['#fff8ea', '#efe3c8'];
  if (need('kaffe') && (t === 'mt' || t === 'cp')) foam = ['#dcae7c', '#b9844e'];
  if (/colada|painkiller|kokos|sky$|vaniljemælk/.test(name)) foam = ['#fffdf2', '#f2e7c0'];
  if (foam) surf = hex(foam[0]);
  const gs = (arr) => arr.map(([o, col]) => `<stop offset="${o}" stop-color="${rgb(col)}"/>`).join('');
  let liq = '';
  if (!metal) {
    if (t === 'sh' && req.length > 1 && req.every((k) => ING[k] && ING[k][1] === 'likor')) { const ls = req.slice(0, 3).reverse(); const h = (bot - top) / ls.length; liq = ls.map((k, i) => `<rect x="20" y="${f(top + i * h)}" width="60" height="${f(h + 0.6)}" fill="${ING[k][2]}"/>`).join('') + ls.slice(1).map((k, i) => `<rect x="20" y="${f(top + (i + 1) * h - 0.5)}" width="60" height="1" fill="#fff" opacity=".25"/>`).join(''); surf = lit(hex(ING[ls[0]][2]), 0.35); }
    else liq = `<rect x="10" y="${top}" width="80" height="${f(bot - top + 4)}" fill="url(#${id}l)"/>`;
    if (/brain/.test(name)) liq += `<ellipse cx="50" cy="${top + 13}" rx="8" ry="6" fill="#ead9bd"/><path d="M47 ${top + 8}q-3 8 1 16M52 ${top + 9}q3 7-1 17" stroke="#c4122e" stroke-width="1.4" fill="none"/>`;
    liq += `<rect x="10" y="${top}" width="80" height="${f(bot - top + 4)}" fill="url(#${id}sd)"/>`;
  }
  /* is */
  let ice = ''; let mound = '';
  const cube = (x, y, s, a) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><rect x="${f(-s / 2)}" y="${f(-s / 2)}" width="${f(s)}" height="${f(s * 0.92)}" rx="${f(s * 0.18)}" fill="url(#${id}ic)" stroke="#fff" stroke-opacity=".8" stroke-width=".7"/><path d="M${f(-s * 0.3)} ${f(-s * 0.28)}H${f(s * 0.12)}M${f(-s * 0.3)} ${f(-s * 0.28)}V${f(s * 0.05)}" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".9"/><path d="M${f(s * 0.3)} ${f(s * 0.02)}V${f(s * 0.28)}" stroke="#fff" stroke-width=".7" stroke-linecap="round" opacity=".5"/></g>`;
  const shard = (x, y, s) => { const a = R() * 6.28; const p = [0, 1, 2, 3, 4].map((k) => { const q = a + k * 1.257; const rr = s * (0.7 + R() * 0.5); return `${f(x + rr * Math.cos(q))} ${f(y + rr * 0.8 * Math.sin(q))}`; }); return `<path d="M${p.join('L')}Z" fill="#fff" fill-opacity="${f(0.3 + R() * 0.35)}" stroke="#fff" stroke-opacity=".75" stroke-width=".5"/>`; };
  if (big) ice = cube(cx + 1, top + 13, Math.min(24, hwT * 1.05), -10 + R() * 20);
  else if (cubes) { const w = g.hw((top + bot) / 2); const n = t === 'hb' ? 4 : 3; for (let k = 0; k < n; k++) ice += cube(cx + (k % 2 ? 0.42 : -0.4) * w + (R() - 0.5) * 3, top + 5 + k * (t === 'hb' ? 12.5 : 8.5), Math.min(15, w * 0.82), -22 + R() * 44); }
  else if (crushed && !metal) { const depth = Math.min(bot - top - 4, t === 'rk' ? 26 : 44); for (let k = 0; k < 16; k++) { const y = top - 3 + R() * depth; const w = Math.max(3, g.hw(Math.max(y, top)) - 3); ice += shard(cx + (R() * 2 - 1) * w, y, 3.4 + R() * 2); } }
  if (metal || (crushed && t !== 'cp')) { const w = (metal ? rrx : hwT) - 2; const y0 = metal ? ry0 : top; for (let k = 0; k < 11; k++) { const q = (k / 10) * 2 - 1; mound += shard(cx + q * w * 0.92, y0 - 1 - (1 - q * q) * (metal ? 6.5 : 3) + R() * 2, 3.6 + R() * 1.6); } }
  const bub = fizz && !metal ? Array.from({ length: t === 'fl' ? 9 : 12 }, (_, k) => { const y = top + 4 + R() * (bot - top - 8); const w = Math.max(1, g.hw(y) - 2.5); return `<circle cx="${f(cx + (R() * 2 - 1) * w)}" cy="${f(y)}" r="${f(0.6 + R() * 0.9)}" fill="#fff" fill-opacity=".3" stroke="#fff" stroke-opacity=".9" stroke-width=".45"/>`; }).join('') : '';
  /* ting nede i glasset */
  let inside = '';
  if (need('mynte') && !metal) inside += [[-0.5, 10, -30], [0.45, 22, 40], [-0.2, 34, 15]].map(([q, dy, a]) => `<path transform="translate(${f(cx + q * hwT)} ${f(top + dy)}) rotate(${a})" d="M0 -6C4 -3.4 4 2.6 0 6C-4 2.6 -4 -3.4 0 -6Z" fill="#46b35c" stroke="#1f7a36" stroke-width=".5"/>`).join('');
  if (need('lime') && crushed && !metal && t !== 'cp') inside += wedge(cx + hwT * 0.35, top + 15, 6.5, CIT.lime, 150) + wedge(cx - hwT * 0.4, top + 28, 6, CIT.lime, 20);
  if (need('agurk')) inside += [[-0.35, 14], [0.4, 30], [-0.2, 46]].map(([q, dy]) => wheel(cx + q * hwT, top + dy, 6.5, CIT.agurk, 0, false)).join('');
  if (t === 'wn' && has('appelsin')) inside += wedge(cx + 6, top + 10, 11, CIT.appelsin, 200);
  if (/sangria/.test(name)) inside += wedge(cx - 8, top + 16, 7, CIT.citron, 160) + `<circle cx="${cx + 9}" cy="${top + 20}" r="3" fill="#e8243c"/><circle cx="${cx - 2}" cy="${top + 24}" r="2.6" fill="#7cc243"/>`;
  if (/horse/.test(name)) inside += `<path d="M${cx - 9} ${top + 4}c16 6 16 12 0 18s-16 12 0 18s16 10 2 16" stroke="#d9a514" stroke-width="4.6" fill="none" stroke-linecap="round"/><path d="M${cx - 9} ${top + 4}c16 6 16 12 0 18s-16 12 0 18s16 10 2 16" stroke="#ffe34d" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
  if (need('tomatjuice')) inside += Array.from({ length: 9 }, () => `<circle cx="${f(cx + (R() * 2 - 1) * 12)}" cy="${f(top + 6 + R() * 50)}" r=".6" fill="#3a0f08"/>`).join('');
  if (/gløgg/.test(name)) inside += `<ellipse cx="${cx - 6}" cy="${top + 9}" rx="2.6" ry="1.5" fill="#f3e2bd"/><ellipse cx="${cx + 7}" cy="${top + 13}" rx="2.6" ry="1.5" fill="#f3e2bd" transform="rotate(30 ${cx + 7} ${top + 13})"/><circle cx="${cx + 1}" cy="${top + 17}" r="1.6" fill="#2a0a14"/>`;
  /* overflade og skum */
  let surface = '';
  if (!metal) {
    surface = `<ellipse cx="${cx}" cy="${top}" rx="${f(hwT)}" ry="${f(Math.max(1.2, hwT * rry / rrx))}" fill="${rgb(surf)}"/>`;
    if (foam) surface = `<path d="M${f(cx - hwT - 1)} ${top}V${top + 5}Q${f(cx - hwT * 0.5)} ${top + 8} ${cx} ${top + 6}T${f(cx + hwT + 1)} ${top + 5}V${top}Z" fill="${foam[1]}" clip-path="url(#${id}c)"/><ellipse cx="${cx}" cy="${top}" rx="${f(hwT)}" ry="${f(Math.max(1.4, hwT * rry / rrx))}" fill="${foam[0]}"/>${[[-0.5, 0.4], [0.2, -0.5], [0.55, 0.5], [-0.1, 0.8]].map(([q, w]) => `<circle cx="${f(cx + q * hwT)}" cy="${f(top + w)}" r=".7" fill="${foam[1]}"/>`).join('')}`;
    else surface += `<ellipse cx="${f(cx - hwT * 0.28)}" cy="${f(top - 0.3)}" rx="${f(hwT * 0.42)}" ry="${f(Math.max(0.5, hwT * 0.05))}" fill="#fff" opacity=".55"/>`;
  }
  /* pynt */
  const edgeX = rx0 + rrx - 2; const edgeY = ry0; let back = ''; let front = '';
  const tiki = rc.k === 'Tiki'; const stemmed = ['mt', 'cp', 'fl'].includes(t);
  const cit = ['lime', 'citron', 'appelsin'].find((k) => ks.has(k)) || (need('grapefrugt') ? 'grape' : null);
  const cherryOn = has('kirsebaer') || /manhattan|rob roy|whiskey sour|amaretto sour|collins|colada|shirley|sunrise|singapore|old fashioned|bahama|woo woo|sex on/.test(name);
  if ((crushed && !metal && t !== 'rk') || tiki || (t === 'hb' && need('appelsinjuice', 'tranebaer', 'ananas', 'mangojuice', 'grapefrugt', 'cola', 'energidrik', 'blue_curacao'))) { const sx = cx - hwT * 0.35; back += `<path d="M${f(sx)} ${f(top + 30)}L${f(sx - 8)} ${f(ry0 - 12)}" stroke="#f4f4f4" stroke-width="3.4" stroke-linecap="round"/><path d="M${f(sx)} ${f(top + 30)}L${f(sx - 8)} ${f(ry0 - 12)}" stroke="${tiki ? '#19b5a5' : '#e0203c'}" stroke-width="3.4" stroke-dasharray="3 3.2"/>`; }
  if (tiki) back += umbrella(cx + 3, ry0 - 13, 16);
  if (need('tomatjuice')) back += celery(cx - 6, top + 26);
  if (/gløgg|toddy/.test(name)) back += cinnamon(cx - 9, top + 14, -16);
  if (need('mynte') || (has('mynte') && !cit)) front += mint(cx - (metal ? 6 : hwT * 0.45), (metal ? ry0 - 4 : top - 3), metal ? 1.15 : 1, -10);
  if (has('oliven') && stemmed) front += pick(edgeX + 1, ry0 - 9, cx - 4, top + 8, [olive, olive]);
  else if (need('ananas') && (tiki || t === 'hb')) front += pineapple(edgeX - 1, edgeY - 2);
  else if (/tequila-shot/.test(name)) front += wedge(edgeX, edgeY - 1, 7.5, CIT.lime, -60);
  else if (cit && (t === 'rk' || stemmed) && (cit === 'appelsin' || (cit === 'citron' && stemmed)) && !foam) front += twist(edgeX - 6, edgeY - 1, cit === 'appelsin' ? ['#ffa42e', '#d9661a'] : ['#ffe34d', '#d9a514'], 0.95, -8);
  else if (cit && t !== 'sh' && !(t === 'wn' && cit === 'appelsin')) front += (t === 'hb' || metal) && cit === 'lime' ? wedge(edgeX - 1, edgeY, 9, CIT.lime, -58) : wheel(edgeX, edgeY + (stemmed ? 0 : 1), stemmed || t === 'fl' ? 7.5 : 9.5, CIT[cit]);
  if (cherryOn) front += stemmed || t === 'rk' ? pick(rx0 - rrx * 0.25, ry0 - 10, cx + hwT * 0.3, top + 5, [(x, y) => cherry(x, y, 0.9).replace(/<path[^>]*stroke="#4d7a2a"[^>]*>/, '')]) : cherry(cx - hwT * 0.2, top - 4);
  if (need('jordbaer')) front += strawberry(rx0 - rrx + 5, ry0 - 1, t === 'fl' ? 0.8 : 1);
  if (need('hindbaer')) front += pick(rx0 - rrx * 0.2, ry0 - 9, cx + hwT * 0.35, top + 4, [(x, y) => berry(x, y, '#e22c63', '#b81a4a'), (x, y) => berry(x, y, '#e22c63', '#b81a4a')]);
  if (need('blaabaer')) front += pick(rx0 - rrx * 0.2, ry0 - 9, cx + hwT * 0.35, top + 4, [(x, y) => berry(x, y, '#3a2a7a', '#5a4aa8'), (x, y) => berry(x, y, '#3a2a7a', '#5a4aa8')]);
  if (/bramble/.test(name)) front += berry(cx - 4, top - 5, '#3a1040', '#5a1a5e') + berry(cx + 5, top - 4, '#3a1040', '#5a1a5e');
  if (need('passionsfrugt') && stemmed) front += passion(cx + 2, top + 0.5);
  if (need('kaffe', 'kaffelikor') && (t === 'mt' || t === 'cp')) front += beans(cx, top);
  if (/mosca/.test(name)) front += beans(cx, top + 1);
  if (hot && need('kakao')) front += cream(cx, top - 2, hwT) + [[-5, -6], [2, -8], [6, -4], [-1, -3]].map(([a, b]) => `<circle cx="${cx + a}" cy="${top + b}" r=".7" fill="#6a3a1e"/>`).join('');
  if (/toddy/.test(name)) front += wheel(cx + 6, top + 1, 7, CIT.citron, 0, false);
  if (/gløgg/.test(name)) front += wedge(edgeX - 3, edgeY, 8.5, CIT.appelsin, -60);
  if (hot) front += steam(cx, ry0 - 6);
  if (/margarita|paloma|tequila-shot|batanga|cantarito/.test(name) || /salt ?kant|sukkerkant/i.test(rc.how || '') || /lemon drop/.test(name)) front += `<ellipse cx="${rx0}" cy="${ry0}" rx="${rrx}" ry="${rry}" fill="none" stroke="#fff" stroke-width="2.8" stroke-dasharray=".7 1.2" stroke-linecap="round"/>`;
  if (t === 'fl' || (need('prosecco', 'bobler0') && stemmed)) front += sparkle(rx0 + rrx + 5, ry0 + 6, 0.9) + sparkle(rx0 - rrx - 6, ry0 + 20, 0.6);
  /* glasset */
  const glow = `<circle cx="${cx}" cy="${f((top + Math.min(bot, 80)) / 2)}" r="46" fill="url(#${id}g)"/>`;
  const shadow = `<ellipse cx="${g.sh[0]}" cy="${g.sh[1]}" rx="${g.sh[2]}" ry="3.2" fill="#000" opacity=".4"/><ellipse cx="${g.sh[0]}" cy="${g.sh[1] + 0.6}" rx="${f(g.sh[2] * 0.6)}" ry="1.6" fill="${rgb(c)}" opacity=".3"/>`;
  let body;
  if (metal) {
    const [m0, m1, m2, m3] = g.metal;
    body = `${g.handle ? `<path d="${g.handle}" fill="none" stroke="${m2}" stroke-width="5.4" stroke-linecap="round"/><path d="${g.handle}" fill="none" stroke="${m3}" stroke-width="2.2" stroke-linecap="round"/>` : ''}
      <path d="${g.o}" fill="url(#${id}m)"/><path d="${g.o}" fill="none" stroke="${m2}" stroke-width="1"/>
      ${t === 'cu' ? Array.from({ length: 16 }, (_, k) => `<ellipse cx="${f(33 + (k % 4) * 8.6 + ((k >> 2) % 2) * 4)}" cy="${f(42 + (k >> 2) * 11)}" rx="2.6" ry="2" fill="#fff" opacity=".12"/>`).join('') : Array.from({ length: 14 }, () => `<circle cx="${f(36 + R() * 28)}" cy="${f(42 + R() * 40)}" r="${f(0.5 + R() * 0.7)}" fill="#fff" opacity=".7"/>`).join('')}
      <path d="M${rx0 - rrx + 5} ${ry0 + 6}L${rx0 - rrx + 8.4} ${ry0 + 46}" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>
      <ellipse cx="${rx0}" cy="${ry0}" rx="${rrx}" ry="${rry}" fill="${m2}"/><ellipse cx="${rx0}" cy="${ry0}" rx="${rrx}" ry="${rry}" fill="none" stroke="${m0}" stroke-width="1.3"/>${mound}`;
  } else {
    body = `<ellipse cx="${rx0}" cy="${ry0}" rx="${rrx}" ry="${rry}" fill="#fff" fill-opacity=".05" stroke="#fff" stroke-opacity=".4" stroke-width="1"/>
      <path d="${g.o}${g.o.endsWith('Z') ? '' : 'Z'}" fill="url(#${id}gl)"/>
      <g clip-path="url(#${id}c)">${liq}${inside}${ice}${bub}</g>${surface}<g clip-path="url(#${id}c)">${crushed ? '' : ''}</g>${mound}
      ${g.stem ? `<path d="M${cx} ${g.stem[0]}V${g.stem[1]}" stroke="url(#${id}st)" stroke-width="2.6" stroke-linecap="round"/><path d="M${cx - 0.2} ${g.stem[0] + 2}V${g.stem[1] - 2}" stroke="#fff" stroke-width=".7" opacity=".8"/>` : ''}
      ${g.foot ? `<ellipse cx="${g.foot[0]}" cy="${g.foot[1]}" rx="${g.foot[2]}" ry="2.8" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".85" stroke-width="1.2"/><ellipse cx="${g.foot[0] - g.foot[2] * 0.35}" cy="${g.foot[1] - 0.4}" rx="${f(g.foot[2] * 0.3)}" ry=".7" fill="#fff" opacity=".7"/>` : ''}
      ${g.handle ? `<path d="${g.handle}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="4.6" stroke-linecap="round"/><path d="${g.handle}" fill="none" stroke="#1a0f0a" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>` : ''}
      ${g.base ? `<path d="M${f(cx - g.hw(bot))} ${bot}H${f(cx + g.hw(bot))}L${f(cx + g.hw(bot) - 0.6)} ${f(bot + 4)}H${f(cx - g.hw(bot) + 0.6)}Z" fill="#fff" opacity=".22"/><path d="M${f(cx - g.hw(bot) + 3)} ${f(bot + 1.6)}H${f(cx + g.hw(bot) - 3)}" stroke="#fff" stroke-width=".8" opacity=".6"/>` : ''}
      <path d="${g.o}" fill="none" stroke="#fff" stroke-opacity=".92" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M${f(rx0 - rrx + 4.5)} ${f(ry0 + 5)}Q${f(rx0 - rrx + 4)} ${f(ry0 + 22)} ${f(cx - (g.hw ? g.hw(Math.min(bot - 6, ry0 + 44)) : 10) + 2.5)} ${f(Math.min(bot - 6, ry0 + 44))}" stroke="url(#${id}hl)" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M${f(rx0 + rrx - 5)} ${f(ry0 + 6)}L${f(rx0 + rrx - 6.2)} ${f(ry0 + 15)}" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>
      <path d="M${f(rx0 - rrx)} ${ry0}A${rrx} ${rry} 0 0 0 ${f(rx0 + rrx)} ${ry0}" fill="none" stroke="#fff" stroke-opacity=".95" stroke-width="1.4"/>`;
  }
  const dew = !hot && !metal && (cubes || big || crushed) ? [[-0.82, 0.3], [0.78, 0.45], [-0.7, 0.62], [0.72, 0.2], [0.6, 0.72]].map(([q, p], k) => { const y = top + (bot - top) * p; return `<ellipse cx="${f(cx + q * g.hw(y))}" cy="${f(y)}" rx="${f(0.8 + (k % 2) * 0.3)}" ry="${f(1.3 + (k % 3) * 0.3)}" fill="#fff" opacity=".6"/>`; }).join('') : '';
  const lg = t === 'sh' && liq.startsWith('<rect x="20"') ? '' : `<linearGradient id="${id}l" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${bot}">${gs(stops)}</linearGradient>`;
  return `<svg class="bx-gls" viewBox="0 0 100 100" width="${sz}" height="${sz}" aria-hidden="true"><defs>${metal ? `<linearGradient id="${id}m" x1="0" x2="1"><stop offset="0" stop-color="${g.metal[2]}"/><stop offset=".22" stop-color="${g.metal[0]}"/><stop offset=".5" stop-color="${g.metal[1]}"/><stop offset=".8" stop-color="${g.metal[3]}"/><stop offset="1" stop-color="${g.metal[2]}"/></linearGradient>` : `<clipPath id="${id}c"><path d="${g.i}"/></clipPath>${lg}
    <linearGradient id="${id}sd" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".2" stop-color="#000" stop-opacity="0"/><stop offset=".66" stop-color="#fff" stop-opacity=".16"/><stop offset=".8" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>
    <linearGradient id="${id}gl" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".16" stop-color="#fff" stop-opacity=".04"/><stop offset=".86" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity=".18"/></linearGradient>
    <linearGradient id="${id}hl" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="${id}ic" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#eaf6ff" stop-opacity=".12"/><stop offset="1" stop-color="#cfe8ff" stop-opacity=".32"/></linearGradient>
    <linearGradient id="${id}st" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".4"/></linearGradient>`}
    <radialGradient id="${id}g"><stop offset="0" stop-color="${rgb(sat(c, 1.2))}" stop-opacity=".42"/><stop offset=".55" stop-color="${rgb(c)}" stop-opacity=".14"/><stop offset="1" stop-color="${rgb(c)}" stop-opacity="0"/></radialGradient></defs>
    ${glow}${shadow}${back}${body}${dew}${front}</svg>`;
}
