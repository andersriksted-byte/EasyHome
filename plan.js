// Plantegning af huset (tegnet op efter husets salgstegning, drejet til højkant og vendt 180°). Koordinater i tegningens eget system.
// Rummenes navne kan rettes under Indstillinger → Plantegning.
export const VIEW = [-14, -14, 1013, 1063];
export const ROOMS = [["v1", "Freyas værelse", [[685, 1035], [365, 1035], [365, 725], [685, 725]]], ["v2", "Olivias værelse", [[365, 1035], [0, 1035], [0, 785], [195, 785], [195, 725], [365, 725]]], ["bryg", "Bryggers", [[195, 785], [0, 785], [0, 470], [195, 470]]], ["gang", "Gang", [[465, 725], [195, 725], [195, 620], [465, 620]]], ["multi", "Multirum", [[455, 620], [330, 620], [330, 415], [455, 415]]], ["bad1", "Bad", [[330, 620], [185, 620], [185, 415], [330, 415]]], ["kok", "Køkken/alrum", [[985, 725], [465, 725], [465, 620], [455, 620], [455, 415], [515, 415], [515, 310], [985, 310]]], ["entre", "Entré", [[515, 415], [185, 415], [185, 310], [515, 310]]], ["c", "Forgang", [[185, 470], [0, 470], [0, 310], [185, 310]]], ["stue", "Stue", [[985, 310], [665, 310], [665, 0], [985, 0]]], ["sov", "Soveværelse", [[665, 310], [370, 310], [370, 0], [665, 0]]], ["bad2", "Bad", [[370, 310], [185, 310], [185, 0], [370, 0]]], ["rum", "Kontor", [[185, 310], [0, 310], [0, 0], [185, 0]]]];
// Væggene: som rummene, men uden væg mellem køkken/alrum og stue (åbent)
const OPEN = { kok: [[985, 725], [465, 725], [465, 620], [455, 620], [455, 415], [515, 415], [515, 310], [665, 310], [665, 0], [985, 0]] };
export const WALLS = ROOMS.filter((r) => r[0] !== 'stue').map((r) => OPEN[r[0]] || r[2]);
// Etiketternes placering, hvor midten ikke passer (L-formede rum)
const LBL = { kok: [770, 560], v2: [180, 870] };
export function center(r) { if (LBL[r[0]]) return LBL[r[0]]; const p = r[2]; return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; }
export function inside(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c; } return c; }
export function roomAt(pt) { return ROOMS.find((r) => inside(pt, r[2])) || null; }
