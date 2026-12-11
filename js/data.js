'use strict';
/* Orbe — données simulées (aucun serveur). Tout est généré localement et gardé dans le navigateur. */

const KEY = 'orbe.v2', DAY = 864e5;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, Math.round(x)));
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const nf = x => Math.round(x).toLocaleString('fr-BE');
const dec = (x, n = 1) => x.toFixed(n).replace('.', ',');
const eur = x => dec(x, 2) + ' €';
const hm = h => { let H = Math.floor(h), m = Math.round((h - H) * 60); if (m == 60) { H++; m = 0; } return { H, m: String(m).padStart(2, '0') }; };
const fh = h => { const t = hm(h); return t.H + ' h ' + t.m; };
const fhB = h => { const t = hm(h); return `${t.H}<small>h</small>${t.m}`; };
const clk = h => { h = ((h % 24) + 24) % 24; const t = hm(h); return String(t.H % 24).padStart(2, '0') + ':' + t.m; };
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const dayDate = i => new Date(today0().getTime() - (29 - i) * DAY);
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const dShort = i => i == 29 ? 'Aujourd’hui' : i == 28 ? 'Hier' : cap1(dayDate(i).toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'short' }));
const isoDay = i => { const d = dayDate(i); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

const SHELLS = [['Noir onyx', '#1f1d24'], ['Blanc nacre', '#efebe4'], ['Sable', '#d8bf9c'], ['Rose poudré', '#eab9b6'], ['Argent', '#c4c8d0'], ['Or champagne', '#d8ae63'], ['Lavande', '#9076c4'], ['Bleu nuit', '#34539a'], ['Vert sauge', '#94ad93'], ['Rouge carmin', '#a62f3c']];
const SHELL_PRICE = 14.9;
const PRODUCTS = [
  { id: 'box', n: 'Boîtier de recharge', p: 24.9, tag: 'Essentiel', pc: '#857B88', d: 'Un second boîtier compact : trois recharges complètes en déplacement.', f: ['3 recharges complètes', 'USB-C, charge rapide', 'Témoin lumineux'] },
  { id: 'case', n: 'Étui de voyage', p: 14.9, tag: 'Nouveau', pc: '#A8706A', d: 'Étui rigide façon cuir pour la bague et trois coques.', f: ['Coque rigide', '3 emplacements', 'Fermeture aimantée'] },
  { id: 'kit', n: 'Kit de nettoyage', p: 9.9, tag: null, pc: '#6F7E6A', d: 'Spray doux et microfibre pour une coque impeccable.', f: ['Spray 30 ml sans alcool', 'Microfibre lavable', 'Toutes coques'] },
  { id: 'chm', n: 'Pack charms', p: 7.9, tag: null, pc: '#C9B2AE', d: 'Étoile, lune et cœur à clipser sur ton boîtier.', f: ['3 charms', 'Acier inoxydable', 'Clip universel'] }
];
const SPORTS = [['Course à pied', 'run', 11, 170], ['Vélo', 'bike', 8, 0], ['Natation', 'swim', 9, 0], ['Marche', 'walk', 4, 105], ['Randonnée', 'mount', 6, 95], ['Musculation', 'weight', 6, 10], ['HIIT', 'hiit', 12, 60], ['Yoga', 'yoga', 3, 0], ['Football', 'foot', 9, 110], ['Basket', 'basket', 8, 90], ['Volley', 'volley', 6, 60], ['Rugby', 'rugby', 10, 100], ['Tennis', 'tennis', 7, 70], ['Padel', 'padel', 7, 70], ['Badminton', 'bad', 6, 60], ['Danse', 'dance', 6, 70], ['Boxe', 'box', 11, 40], ['Escalade', 'climb', 8, 10], ['Roller', 'skate', 7, 0], ['Ski', 'snow', 7, 0], ['Aviron', 'row', 9, 0], ['Surf', 'surf', 6, 0], ['Hockey', 'hockey', 8, 100], ['Équitation', 'horse', 5, 0]];
const GOALS = [['sleep', 'Mieux dormir', 'moon', 'd-sleep'], ['move', 'Plus bouger', 'steps', 'd-act'], ['stress', 'Moins de stress', 'wind', 'd-calm'], ['energy', 'Plus d’énergie', 'bolt', 'd-temp'], ['recover', 'Mieux récupérer', 'lotus', 'd-rec'], ['heart', 'Cœur en forme', 'heart', 'd-heart']];
const CHALLENGES = [
  { id: 'steps', n: '10 000 pas par jour', k: 'st', g: 1e4, i: 'steps', d: 'd-act', f: [['Inès', 10450], ['Lina', 9120], ['Max', 7800]] },
  { id: 'sleep', n: 'Nuits de 7 h 30', k: 'sl', g: 7.5, i: 'moon', d: 'd-sleep', f: [['Lina', 7.2], ['Théo', 7.9], ['Max', 6.4]] },
  { id: 'week', n: '70 000 pas cette semaine', k: 'w', g: 7e4, i: 'trophy', d: 'd-gold', f: [['Max', 61e3], ['Lina', 58e3], ['Théo', 52e3]] }
];
const LB = { w: ['Fine', 'Standard', 'Large'], f: ['Mate', 'Brillante', 'Métal brossé', 'Nacrée'], t: ['Lisse', 'Rainurée', 'Facettes', 'Perlée'], a: ['Aucun', 'Pierre', 'Filet doré', 'Double filet'], m: ['Minimal', 'Luxe discret', 'Sport', 'Streetwear', 'Romantique', 'Futuriste'], u: ['Tous les jours', 'Soirée', 'Sport', 'Études', 'Cadeau'] };

/* ---------- génération des 30 jours ---------- */
function calc(d) {
  d.ss = clamp(d.sl / 8.2 * 72 + (d.hrv - 40) * .45 + 4);
  d.rec = clamp(35 + (d.hrv - 40) * 1.1 + (d.sl - 6) * 7 - (d.hr - 55) * 1.3);
}
function gen() {
  const R = rng(7), a = [];
  for (let i = 0; i < 30; i++) {
    const d = { sl: +(6.2 + R() * 2.1).toFixed(2), hr: Math.round(55 + R() * 8), hrv: Math.round(48 + R() * 30), st: Math.round(5200 + R() * 7300), t: +(36.3 + R() * .55).toFixed(2), sc: Math.round(22 + R() * 42), bed: 22.7 + R() * .9 };
    calc(d); a.push(d);
  }
  Object.assign(a[29], { sl: 7.75, hr: 58, hrv: 68, st: 8450, t: 36.62, sc: 34, bed: 23.08 });
  Object.assign(a[28], { sl: 7.2, hr: 60, hrv: 61, st: 10240, sc: 41 });
  calc(a[28]); calc(a[29]);
  return a;
}
function seedActs() {
  return [[1, 'Course à pied', 'run', 32, 352, 148], [2, 'Yoga', 'yoga', 25, 75, 92], [4, 'Vélo', 'bike', 48, 384, 131], [5, 'Padel', 'padel', 60, 420, 139], [8, 'Natation', 'swim', 40, 360, 128]]
    .map(([b, sport, ic, min, kc, hr]) => ({ sport, ic, min, kc, hr, st: 0, day: isoDay(29 - b) }));
}
const def = () => ({
  v: 2, done: 0, ob: 0, name: '', age: 21, goals: ['sleep', 'move'], cycle: 0, cs: isoDay(20), shell: 0, own: [0], cart: {}, bat: 76, con: 1,
  sync: Date.now() - 72e5, d: gen(), di: 29, tab: 'home', bs: 'shells', pv: 0, rng: 7, n: { sleep: 1, move: 1, coach: 1 }, join: { steps: 1, week: 1 }, chat: [],
  acts: seedActs(), lab: { c: 5, w: 1, f: 1, t: 0, a: 0, led: 1, m: 1, u: [], ins: '', no: '', nt: '' }, fw: '1.4.2', size: 9, hand: 'G', xp: 1240
});
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  const d = def();
  if (!s || s.v !== 2 || !Array.isArray(s.d) || s.d.length !== 30) return d;
  const o = Object.assign(d, s);
  o.lab = Object.assign(def().lab, s.lab || {});
  o.n = Object.assign({ sleep: 1, move: 1, coach: 1 }, s.n || {});
  return o;
}
let S = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
const T = () => S.d[S.di], TD = () => S.d[29];

/* ---------- scores ---------- */
function scores(d) {
  const s = { sleep: d.ss, rec: d.rec, act: clamp(d.st / 100), calm: clamp(100 - d.sc) };
  s.well = clamp(s.sleep * .3 + s.rec * .3 + s.act * .2 + s.calm * .2);
  return s;
}
const status = v => v >= 85 ? { t: 'Excellente forme', s: 'Optimal', k: 'ok' } : v >= 72 ? { t: 'Bonne forme', s: 'Bon', k: 'ok' } : v >= 58 ? { t: 'Forme moyenne', s: 'Correct', k: 'warn' } : { t: 'Journée douce conseillée', s: 'Bas', k: 'bad' };
const stressLvl = v => v < 35 ? 'Faible' : v < 55 ? 'Modéré' : 'Élevé';
function mood(d) {
  const w = scores(d).well, sp = .6 + d.sc / 90;
  if (w >= 80) return { c: ['#F2DED9', '#C08B83', '#8E5A55'], sp, amp: .08 };
  if (w >= 68) return { c: ['#E6EBE2', '#A3B09D', '#6F7E6A'], sp, amp: .065 };
  return { c: ['#E6DCE2', '#A39AA5', '#5A5260'], sp: sp * .7, amp: .05 };
}
const avgK = (k, end = S.di, n = 7) => { const a = S.d.slice(Math.max(0, end - n + 1), end + 1); return a.reduce((x, d) => x + d[k], 0) / a.length; };

/* ---------- détails d'une journée ---------- */
function hypno(i) {
  const d = S.d[i], R = rng(1000 + i), total = Math.round(d.sl * 60), segs = [];
  let t = 0, c = 0;
  const push = (s, m) => { m = Math.min(m, total - t); if (m <= 0) return; const l = segs[segs.length - 1]; if (l && l.s == s) l.m += m; else segs.push({ s, m }); t += m; };
  while (t < total) {
    push(2, Math.round(16 + R() * 14));
    push(3, Math.max(5, Math.round((40 - c * 10) * (.7 + R() * .5))));
    push(2, Math.round(10 + R() * 12));
    push(1, Math.round((10 + c * 8) * (.7 + R() * .6)));
    if (R() < .45 && t < total - 25) push(0, Math.round(2 + R() * 5));
    c++;
  }
  const tot = [0, 0, 0, 0]; segs.forEach(s => tot[s.s] += s.m);
  return { segs, tot, total, bed: d.bed, wake: d.bed + total / 60, eff: clamp(100 - tot[0] / total * 100 - 3), lat: Math.round(6 + R() * 12), wakes: segs.filter(s => s.s == 0).length, reg: clamp(78 + R() * 18) };
}
function hrDay(i) {
  const d = S.d[i], R = rng(2000 + i), p = [];
  for (let k = 0; k < 96; k++) {
    const h = k / 4; let v;
    if (h < 6.8) v = d.hr - 2 + R() * 4 + (h < 1.5 ? 3 : 0);
    else if (h < 8.5) v = d.hr + 8 + (h - 6.8) * 10 + R() * 6;
    else if (h < 22) v = 70 + R() * 10 + 7 * Math.sin(h / 2.6);
    else v = d.hr + 10 - (h - 22) * 4 + R() * 3;
    if (h >= 17.5 && h < 18.75) v += 62 * Math.sin((h - 17.5) / 1.25 * Math.PI);
    p.push(Math.round(v));
  }
  return p;
}
function stressDay(i) {
  const d = S.d[i], R = rng(3000 + i);
  return Array.from({ length: 24 }, (_, h) => h < 7 ? Math.round(6 + R() * 12) : clamp(d.sc + (R() - .5) * 42 + (h >= 9 && h <= 11 ? 16 : 0) + (h >= 14 && h <= 16 ? 10 : 0) - (h >= 20 ? 16 : 0), 4, 96));
}
function dayAct(i) {
  const d = S.d[i], t = isoDay(i), a = S.acts.filter(x => x.day == t), ss = a.reduce((p, x) => p + (x.st || 0), 0);
  return { min: Math.max(0, Math.round((d.st - ss) / 300)) + a.reduce((p, x) => p + x.min, 0), kc: Math.max(0, Math.round((d.st - ss) * .04)) + a.reduce((p, x) => p + x.kc, 0), km: d.st * .00075 };
}
const nextP = () => new Date(new Date(S.cs).getTime() + 28 * DAY);
const cycDay = () => (((Math.floor((Date.now() - new Date(S.cs).getTime()) / DAY)) % 28) + 28) % 28;
const cycPhase = d => d < 5 ? ['Règles', 'd-cyc'] : d < 11 ? ['Phase folliculaire', 'd-sleep'] : d < 16 ? ['Fenêtre fertile estimée', 'd-rec'] : ['Phase lutéale', 'd-temp'];

/* ---------- bilan ---------- */
function weekStats() {
  const w = S.d.slice(23), p = S.d.slice(16, 23), av = (a, k) => a.reduce((x, d) => x + d[k], 0) / a.length;
  const wl = a => a.reduce((x, d) => x + scores(d).well, 0) / a.length;
  return { sl: av(w, 'sl'), slP: av(p, 'sl'), st: w.reduce((x, d) => x + d.st, 0), stP: p.reduce((x, d) => x + d.st, 0), wl: wl(w), wlP: wl(p), hrv: av(w, 'hrv'), hrvP: av(p, 'hrv') };
}
function monthStats() {
  const w = S.d.slice(15), p = S.d.slice(0, 15), av = (a, k) => a.reduce((x, d) => x + d[k], 0) / a.length;
  const wl = a => a.reduce((x, d) => x + scores(d).well, 0) / a.length;
  return { sl: av(w, 'sl'), slP: av(p, 'sl'), st: av(w, 'st') * 7, stP: av(p, 'st') * 7, wl: wl(w), wlP: wl(p), hrv: av(w, 'hrv'), hrvP: av(p, 'hrv') };
}
function discoveries() {
  const split = (f, k) => { const a = S.d.filter(f), b = S.d.filter(d => !f(d)), m = x => x.reduce((s, d) => s + d[k], 0) / Math.max(1, x.length); return [m(a), m(b)]; };
  const [s1, s2] = split(d => d.st >= 8000, 'sl'), [r1, r2] = split(d => d.sl >= 7.5, 'rec'), [h1, h2] = split(d => d.sc < 40, 'hrv');
  return [
    { d: 'd-sleep', i: 'steps', v: [s2, s1], t: `Les jours où tu dépasses <b>8 000 pas</b>, tu dors <b>${Math.max(4, Math.round((s1 - s2) * 60))} min de plus</b>.` },
    { d: 'd-rec', i: 'moon', v: [r2, r1], t: `Après une nuit de <b>7 h 30 ou plus</b>, ta récupération gagne <b>${Math.max(3, Math.round(r1 - r2))} points</b>.` },
    { d: 'd-calm', i: 'wind', v: [h2, h1], t: `Les journées calmes, ta HRV monte de <b>${Math.max(2, Math.round(h1 - h2))} ms</b> en moyenne.` }
  ];
}
function records() {
  let streak = 0; for (let i = 29; i >= 0 && S.d[i].st >= 7000; i--) streak++;
  const mx = k => S.d.reduce((m, d) => Math.max(m, d[k]), 0);
  return [
    { c: ['#857B88', '#4A4252'], i: 'moon', v: fh(mx('sl')), l: 'Plus longue nuit' },
    { c: ['#C08B83', '#A8706A'], i: 'steps', v: nf(mx('st')), l: 'Record de pas' },
    { c: ['#A9B5A3', '#6F7E6A'], i: 'hrv', v: mx('hrv') + ' ms', l: 'Meilleure HRV' },
    { c: ['#C9A283', '#A8706A'], i: 'flame', v: Math.max(streak, 3) + ' jours', l: 'Série active' }
  ];
}

/* ---------- coach ---------- */
function tips() {
  const d = TD(), o = [];
  d.sl < avgK('sl', 29) - .3 ? o.push('Tu as moins dormi que d’habitude. Couche-toi 30 minutes plus tôt ce soir.') : o.push(`Belle nuit de ${fh(d.sl)}. Garde la même heure de coucher ce soir pour ancrer ton rythme.`);
  d.rec >= 70 ? o.push(`Récupération à ${d.rec} : c’est le bon jour pour une séance intense.`) : o.push(`Récupération à ${d.rec} : privilégie une journée douce et bois de l’eau.`);
  d.st < 6000 && o.push('Ton activité est faible aujourd’hui. Une marche de 20 minutes ferait la différence.');
  return o;
}
