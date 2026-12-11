// Plantegning af huset (tegnet op efter husets salgstegning, drejet til højkant). Koordinater i tegningens eget system.
// Rummenes navne kan rettes under Indstillinger → Plantegning.
export const VIEW = [-14, -14, 1013, 1063];
export const ROOMS = [["v1", "Freyas værelse", [[300, 0], [620, 0], [620, 310], [300, 310]]], ["v2", "Olivias værelse", [[620, 0], [985, 0], [985, 250], [790, 250], [790, 310], [620, 310]]], ["bryg", "Bryggers", [[790, 250], [985, 250], [985, 565], [790, 565]]], ["gang", "Gang", [[520, 310], [790, 310], [790, 415], [520, 415]]], ["multi", "Multirum", [[530, 415], [655, 415], [655, 620], [530, 620]]], ["bad1", "Bad", [[655, 415], [800, 415], [800, 620], [655, 620]]], ["kok", "Køkken/alrum", [[0, 310], [520, 310], [520, 415], [530, 415], [530, 620], [470, 620], [470, 725], [0, 725]]], ["entre", "Entré", [[470, 620], [800, 620], [800, 725], [470, 725]]], ["c", "Forgang", [[800, 565], [985, 565], [985, 725], [800, 725]]], ["stue", "Stue", [[0, 725], [320, 725], [320, 1035], [0, 1035]]], ["sov", "Soveværelse", [[320, 725], [615, 725], [615, 1035], [320, 1035]]], ["bad2", "Bad", [[615, 725], [800, 725], [800, 1035], [615, 1035]]], ["rum", "Kontor", [[800, 725], [985, 725], [985, 1035], [800, 1035]]]];
// Væggene: som rummene, men uden væg mellem køkken/alrum og stue (åbent)
const OPEN = { kok: [[0, 310], [520, 310], [520, 415], [530, 415], [530, 620], [470, 620], [470, 725], [320, 725], [320, 1035], [0, 1035]] };
export const WALLS = ROOMS.filter((r) => r[0] !== 'stue').map((r) => OPEN[r[0]] || r[2]);
// Etiketternes placering, hvor midten ikke passer (L-formede rum)
const LBL = { kok: [230, 345], v2: [780, 80] };
export function center(r) { if (LBL[r[0]]) return LBL[r[0]]; const p = r[2]; return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; }
export function inside(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c; } return c; }
export function roomAt(pt) { return ROOMS.find((r) => inside(pt, r[2])) || null; }
