// gemini.js – Gemini (Google) via Firebase AI Logic i easyHomes eget, gratis Firebase-projekt.
// Opsætningen (firebaseConfig + reCAPTCHA Enterprise-nøgle fra Google Clouds Fraud Defense) indsættes under Indstillinger → Server og skærme (settings.gemini).
// Begge dele er offentlige værdier; secret key ligger kun i Firebase. App Check beskytter mod misbrug af kvoten.
// Firebase-bibliotekerne hentes først, når Gemini bruges første gang (intet ekstra ved opstart på vægskærmen).

const V = '13.5.1';
const CDN = `https://www.gstatic.com/firebasejs/${V}/`;
export const MODELS = [['gemini-3.5-flash-lite', 'Hurtig'], ['gemini-3.8-flash', 'Klogere']];
let cache = { key: '', ai: null, mods: null };

// Læser firebaseConfig – som JavaScript-kode eller JSON, som den kopieres fra Firebase
export function parseCfg(txt) {
  const o = {};
  for (const k of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId']) {
    const m = String(txt || '').match(new RegExp(`["']?${k}["']?\\s*:\\s*["']([^"']+)["']`));
    if (m) o[k] = m[1];
  }
  return o.apiKey && o.projectId && o.appId ? o : null;
}

export const configured = (settings) => !!(parseCfg((settings.gemini || {}).cfg) && (settings.gemini || {}).site);

async function init(settings) {
  const g = settings.gemini || {};
  const cfg = parseCfg(g.cfg);
  if (!cfg) throw new Error('Gemini er ikke sat op (Indstillinger → Server og skærme)');
  if (!g.site) throw new Error('Mangler reCAPTCHA-nøglen (site key)');
  const key = JSON.stringify(cfg) + '|' + g.site;
  if (cache.ai && cache.key === key) return cache;
  const [fa, fc, fai] = await Promise.all([import(CDN + 'firebase-app.js'), import(CDN + 'firebase-app-check.js'), import(CDN + 'firebase-ai.js')]);
  const name = 'easyhome-ai-' + cfg.projectId;
  const app = fa.getApps().find((a) => a.name === name) || fa.initializeApp(cfg, name);
  try { fc.initializeAppCheck(app, { provider: new fc.ReCaptchaEnterpriseProvider(g.site), isTokenAutoRefreshEnabled: true }); } catch (e) { /* allerede sat op */ }
  cache = { key, ai: fai.getAI(app, { backend: new fai.GoogleAIBackend() }), mods: fai };
  return cache;
}

function friendly(e) {
  const m = String((e && e.message) || e);
  if (/app.?check|attestation|recaptcha/i.test(m)) return 'App Check afviste skærmen – tjek reCAPTCHA-nøglen og domænet';
  if (/quota|429|exhausted|rate/i.test(m)) return 'Geminis gratis kvote er brugt op lige nu – prøv igen senere';
  if (/not found|404|model/i.test(m)) return 'Modellen findes ikke længere – vælg en anden under Indstillinger';
  if (/api.?key|permission|403/i.test(m)) return 'Firebase afviste opsætningen – tjek firebaseConfig';
  return m;
}

// Spørg Gemini. json: true giver et JavaScript-objekt tilbage (Gemini svarer i JSON).
export async function ask(settings, prompt, { json = false, system = '', image = '', temp = null } = {}) {
  try {
    const { ai, mods } = await init(settings);
    const model = mods.getGenerativeModel(ai, {
      model: (settings.gemini || {}).model || MODELS[0][0],
      ...(system ? { systemInstruction: system } : {}),
      ...(json || temp !== null ? { generationConfig: { ...(json ? { responseMimeType: 'application/json' } : {}), ...(temp !== null ? { temperature: temp } : {}) } } : {}), /* temp 0 = hold dig til teksten (opskrift fra link) */
    });
    const r = await model.generateContent(image ? [prompt, { inlineData: { mimeType: 'image/jpeg', data: image } }] : prompt);
    const txt = r.response.text();
    return json ? JSON.parse(txt.replace(/^```json\s*|```\s*$/g, '')) : txt;
  } catch (e) { throw new Error(friendly(e)); }
}
