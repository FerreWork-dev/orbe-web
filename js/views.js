'use strict';
/* Orbe — les écrans. Chaque fonction renvoie le HTML de l'écran ; app.js l'affiche et l'anime. */

const U = { stack: [], sheet: null, layer: null, qa: false, typing: false, pop: 1e9, syncing: false, finding: false, chg: null, pair: 0, ses: null, last: null, br: null, per: 'w', unread: true, demo: false, pq: 1 };

const M = {
  sleep: { n: 'Sommeil', i: 'moon', d: 'd-sleep', k: 'sl', amb: 'sleep', up: 1, q: 'Comment améliorer mon sommeil ?' },
  rec: { n: 'Récupération', i: 'lotus', d: 'd-rec', k: 'rec', amb: 'rec', up: 1, q: 'Je peux faire du sport aujourd’hui ?' },
  act: { n: 'Activité', i: 'steps', d: 'd-act', k: 'st', amb: 'act', up: 1, q: 'Combien de pas il me manque ?' },
  heart: { n: 'Cœur', i: 'heart', d: 'd-heart', k: 'hr', amb: 'heart', up: 0, q: 'Mon cœur au repos est-il bon ?' },
  hrv: { n: 'HRV', i: 'hrv', d: 'd-mint', k: 'hrv', amb: 'rec', up: 1, q: 'Pourquoi ma HRV varie ?' },
  stress: { n: 'Stress', i: 'stress', d: 'd-calm', k: 'sc', amb: 'calm', up: 0, q: 'Comment faire baisser mon stress ?' },
  temp: { n: 'Température', i: 'temp', d: 'd-temp', k: 't', amb: 'temp', up: null, q: 'Que veut dire ma température ?' },
  cycle: { n: 'Cycle', i: 'drop', d: 'd-cyc', amb: 'cyc', q: 'Quand arrivent mes prochaines règles ?' }
};
const TABS = [['home', 'today', 'Aujourd’hui', 'd-aur'], ['bilan', 'chart', 'Bilan', 'd-mint'], ['style', 'gem', 'Style', 'd-gold'], ['moi', 'user', 'Moi', 'd-act']];
const valT = (k, v) => k == 'sleep' ? fh(v) : k == 'act' ? nf(v) + ' pas' : k == 'heart' ? v + ' bpm' : k == 'hrv' ? v + ' ms' : k == 'temp' ? dec(v) + ' °C' : v + '/100';
function valBig(k, d) {
  return { sleep: fhB(d.sl), rec: `${d.rec}<small>/100</small>`, act: `${nf(d.st)}<small>pas</small>`, heart: `${d.hr}<small>bpm</small>`, hrv: `${d.hrv}<small>ms</small>`, stress: `${d.sc}<small>/100</small>`, temp: `${dec(d.t)}<small>°C</small>` }[k];
}
const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir'; };
const ago = () => { const m = Math.max(1, Math.round((Date.now() - S.sync) / 6e4)); return m >= 60 ? Math.round(m / 60) + ' h' : m + ' min'; };
const cartN = () => Object.values(S.cart).reduce((a, b) => a + b, 0);
const dayTip = i => cap1(dayDate(i).toLocaleDateString('fr-BE', { weekday: 'short', day: 'numeric', month: 'short' }));
function trendOf(k, i = S.di) {
  const m = M[k], prev = S.d.slice(Math.max(0, i - 7), i).map(x => x[m.k]); if (!prev.length) return '';
  const av = prev.reduce((a, b) => a + b, 0) / prev.length, v = S.d[i][m.k], p = (v - av) / av * 100;
  if (Math.abs(p) < 1) return `<span class="trend" style="--tc:var(--fg2)">= stable</span>`;
  const good = m.up == null ? null : (p > 0) == !!m.up, tc = good == null ? 'var(--fg2)' : good ? 'var(--ok)' : '#ff7a8a';
  return `<span class="trend" style="--tc:${tc}">${ic(p > 0 ? 'up' : 'down', 14)}${Math.abs(p).toFixed(0)} %</span>`;
}

/* ======================= Aujourd'hui ======================= */
function vHome() {
  const d = T(), s = scores(d), st = status(s.well), nm = S.name.trim(), md = mood(d), today = S.di == 29;
  const delta = s.well - scores(S.d[Math.max(0, S.di - 1)]).well;
  const week = S.d.slice(23).map((x, k) => {
    const i = 23 + k, w = scores(x).well, dt = dayDate(i);
    return `<button class="wd ${i == S.di ? 'on' : ''}" data-a="day" data-v="${i}"><span>${cap1(dt.toLocaleDateString('fr-BE', { weekday: 'narrow' }))}</span><span class="d-aur">${ring(w, 36, 3.5, { inner: `<b>${dt.getDate()}</b>`, ad: 80 + k * 50 })}</span>${i == 29 ? '<i class="td"></i>' : ''}</button>`;
  }).join('');
  const line = s.well >= 80 ? `Ton corps est prêt : <b>nuit réparatrice</b> et <b>récupération solide</b>. Une belle journée pour te dépasser.`
    : s.well >= 65 ? `Bonne base aujourd’hui. <b>Bouge un peu plus</b> pour finir en beauté.` : `Ton corps demande du calme : <b>journée douce</b> et coucher tôt.`;
  const dl = delta ? `<span class="trend" style="--tc:${delta > 0 ? 'var(--ok)' : '#ff7a8a'};margin-left:6px">${ic(delta > 0 ? 'up' : 'down', 13)}${Math.abs(delta)} vs veille</span>` : '';
  const C = [['sleep', 'Sommeil', s.sleep, 'd-sleep'], ['rec', 'Récup.', s.rec, 'd-rec'], ['act', 'Activité', s.act, 'd-act'], ['stress', 'Sérénité', s.calm, 'd-calm']];
  return `
<div class="hello ani"><div><div class="cap">${cap1(dayDate(S.di).toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long' }))}</div><h1>${greet()}${nm ? `, <span class="gt d-aur">${esc(nm)}</span>` : ''}</h1></div></div>
<div class="week ani">${week}</div>
<section class="orbhero ani" style="--o1:${md.c[0]};--o2:${md.c[1]};--o3:${md.c[2]}">
  <div class="orb-glow"></div>
  <div class="arc">${ring(s.well, 300, 5, { c1: md.c[0], c2: md.c[1], track: 'rgba(255,255,255,.06)', glow: true, ad: 300 })}</div>
  <div class="gl" data-a="coach" data-orb>${GL.ok() ? '' : '<div class="orb-css"></div>'}</div>
  <div class="orb-txt"><div class="n num" data-cu="${s.well}">${s.well}</div><div class="l">${st.t}</div></div>
  <span class="orb-tap">${ic('sparkles', 14)} Touche l’orbe pour parler au coach</span>
</section>
<p class="insight ani">${line}${dl}</p>
<div class="contrib ani">${C.map(c => `<button class="cb ${c[3]}" data-a="open" data-v="${c[0]}">${ring(c[2], 54, 5, { inner: `<b class="num" style="font-size:16px">${c[2]}</b>` })}${c[1]}</button>`).join('')}</div>
<div class="sh ani"><h3>Ton récit du jour</h3><span class="cap">${today ? 'synchro il y a ' + ago() : dShort(S.di)}</span></div>
<div class="stag">${homeStories(d, s)}</div>
<p class="cap" style="text-align:center;margin:26px 0 6px">Démo · données simulées · rien ne quitte ton téléphone</p>`;
}
function homeStories(d, s) {
  const H = hypno(S.di), A = dayAct(S.di), now = S.di == 29 ? new Date().getHours() + 1 : 24, avgSl = avgK('sl', S.di - 1);
  const dm = Math.round((d.sl - avgSl) * 60);
  const sleep = `<div class="card tint story d-sleep pr ani" data-a="open" data-v="sleep" data-vt="sleep">
  <div class="st-h"><span class="ti">${ic('moon', 18)}</span><span class="lab">Sommeil</span><span class="chipv" style="--c:#c3b5ff">Score ${s.sleep}</span>${ic('chev', 18, 'ch')}</div>
  <div class="big num">${fhB(d.sl)}</div>
  <p class="st-s">${dm >= 0 ? `<b>${dm} min de plus</b> que ta moyenne` : `<b>${-dm} min de moins</b> que ta moyenne`} · ${fh(H.tot[3] / 60)} de sommeil profond</p>
  <div style="margin-top:14px">${hypnoChart(H, 54, true)}</div>
  <div class="kv"><div><span>Coucher</span><b class="num">${clk(H.bed)}</b></div><div><span>Réveil</span><b class="num">${clk(H.wake)}</b></div><div><span>Efficacité</span><b class="num">${H.eff} %</b></div></div></div>`;
  const R = [{ p: d.st / 100, c1: '#ffa13d', c2: '#ff3d7f' }, { p: A.min / 45 * 100, c1: '#2ee6c4', c2: '#22b8ff' }, { p: A.kc / 500 * 100, c1: '#b98bff', c2: '#6c63ff' }];
  const act = `<div class="card tint story d-act pr ani" data-a="open" data-v="act" data-vt="act">
  <div class="st-h"><span class="ti">${ic('flame', 18)}</span><span class="lab">Activité</span>${ic('chev', 18, 'ch')}</div>
  <div class="row-f" style="gap:18px">${rings3(R, 124, 12, 4)}<div class="legend">
   <div class="lg d-act"><i></i><div><span>Pas</span><b class="num">${nf(d.st)}</b> <small>/ 10 000</small></div></div>
   <div class="lg d-mint"><i></i><div><span>Minutes actives</span><b class="num">${A.min}</b> <small>/ 45</small></div></div>
   <div class="lg d-sleep"><i></i><div><span>Calories actives</span><b class="num">${A.kc}</b> <small>/ 500 kcal</small></div></div></div></div>
  <button class="btn blk mt2" data-a="sp">${icf('play', 16)} Lancer une séance<span class="shine"></span></button></div>`;
  const heart = `<div class="card tint story d-heart pr ani" data-a="open" data-v="heart" data-vt="heart">
  <div class="st-h"><span class="ti hb" style="--bp:${(60 / d.hr).toFixed(2)}s">${icf('heart', 18)}</span><span class="lab">Cœur</span><span class="cap">bat à ${d.hr} bpm</span>${ic('chev', 18, 'ch')}</div>
  <div class="split"><div><div class="big num">${d.hr}<small>bpm</small></div><p class="st-s">Au repos · HRV <b>${d.hrv} ms</b></p></div><div style="width:46%">${spark(S.d.slice(Math.max(0, S.di - 6), S.di + 1).map(x => x.hr))}</div></div></div>`;
  const stress = `<div class="card tint story d-calm pr ani" data-a="open" data-v="stress" data-vt="stress">
  <div class="st-h"><span class="ti">${ic('stress', 18)}</span><span class="lab">Stress</span><span class="chipv" style="--c:#8fe9ff">${stressLvl(d.sc)}</span>${ic('chev', 18, 'ch')}</div>
  ${stressBars(stressDay(S.di), 64, now)}
  <div class="row-f mt"><p class="st-s" style="flex:1;margin:0">Pic vers <b>10 h</b>, calme en soirée.</p><button class="btn sm" data-a="breath">${ic('wind', 16)} Respirer</button></div></div>`;
  const tdev = d.t - avgK('t', S.di);
  const mini = `<div class="grid ani">
  <div class="card tint story d-temp pr" data-a="open" data-v="temp" data-vt="temp"><div class="st-h"><span class="ti sm">${ic('temp', 15)}</span><span class="lab" style="font-size:14px">Temp.</span></div><div class="big num" style="font-size:32px">${Math.round(tdev * 10) >= 0 ? "+" : "−"}${dec(Math.abs(tdev))}<small>°C</small></div><p class="st-s">vs ta moyenne</p></div>
  ${S.cycle ? `<div class="card tint story d-cyc pr" data-a="open" data-v="cycle" data-vt="cycle"><div class="st-h"><span class="ti sm">${ic('drop', 15)}</span><span class="lab" style="font-size:14px">Cycle</span></div><div class="big num" style="font-size:32px">J${cycDay() + 1}</div><p class="st-s">${cycPhase(cycDay())[0]}</p></div>`
      : `<div class="card tint story d-mint pr" data-a="open" data-v="hrv" data-vt="hrv"><div class="st-h"><span class="ti sm">${ic('hrv', 15)}</span><span class="lab" style="font-size:14px">HRV</span></div><div class="big num" style="font-size:32px">${d.hrv}<small>ms</small></div><p class="st-s">${d.hrv >= avgK('hrv', S.di) ? 'au-dessus' : 'en dessous'} de ta moyenne</p></div>`}</div>`;
  const coach = `<div class="card tint d-aur ani"><div class="row-f" style="align-items:flex-start">${corb(42)}<div style="flex:1"><div class="over">Le conseil du coach</div><p class="st-s" style="color:var(--fg)">${tips()[1]}</p></div></div>
  <div class="chips" style="margin-top:14px">${['Je peux faire du sport ?', 'Comment j’ai dormi ?', 'Je suis stressé(e)'].map(q => `<button class="chip" data-a="ask" data-v="${q}">${q}</button>`).join('')}</div></div>`;
  return sleep + act + heart + stress + mini + coach;
}

/* ======================= Bilan ======================= */
function vBilan() {
  const w = U.per == 'w', W = w ? weekStats() : monthStats(), N = w ? 7 : 30, start = 30 - N;
  const dsl = Math.round((W.sl - W.slP) * 60), dst = (W.st - W.stP) / W.stP * 100, dwl = W.wl - W.wlP;
  const head = dsl > 10 ? `Tes nuits gagnent <span class="gt d-sleep">${dsl} minutes</span> en moyenne` : dst > 5 ? `Une ${w ? 'semaine' : 'période'} plus <span class="gt d-act">active de ${Math.round(dst)} %</span>` : `Ta forme reste <span class="gt d-mint">stable et solide</span>`;
  const D = (v, u, inv) => `<span class="dlt ${(v >= 0) != !!inv ? 'up' : 'dn'}">${v >= 0 ? '+' : '−'}${u(Math.abs(v))}</span>`;
  const wells = S.d.slice(start).map(x => scores(x).well);
  const labels = S.d.slice(start).map((x, k) => N == 7 ? cap1(dayDate(start + k).toLocaleDateString('fr-BE', { weekday: 'narrow' })) : (k % 7 == 0 ? dayDate(start + k).getDate() : ''));
  const acts = S.acts.slice().reverse().slice(0, 6);
  const ML = ['sleep', 'rec', 'act', 'heart', 'hrv', 'stress', 'temp'];
  return `
<div class="seg d-mint ani" style="--n:2;--i:${w ? 0 : 1}"><span class="thumb"></span><button class="${w ? 'on' : ''}" data-a="per" data-v="w">Semaine</button><button class="${w ? '' : 'on'}" data-a="per" data-v="m">Mois</button></div>
<section class="card tint d-aur rep mt ani" data-k="rep-${U.per}"><div class="over">${w ? 'Rapport de la semaine' : 'Rapport du mois'}</div><h2>${head}</h2>
 <p class="st-s">Comparé ${w ? 'à la semaine précédente' : 'aux 15 jours précédents'}. Continue comme ça : ta régularité paie.</p>
 <div class="kpis"><div class="kpi"><span>Sommeil moy.</span><b class="num">${fh(W.sl)}</b>${D(dsl, x => x + ' min')}</div><div class="kpi"><span>Pas ${w ? 'total' : '/ sem.'}</span><b class="num">${nf(W.st / 1000)}k</b>${D(dst, x => Math.round(x) + ' %')}</div><div class="kpi"><span>Forme moy.</span><b class="num">${Math.round(W.wl)}</b>${D(dwl, x => Math.round(x) + ' pts')}</div></div></section>
<div class="sh ani"><h3>Forme jour après jour</h3><span class="cap">touche une barre</span></div>
<div class="card d-aur ani" data-k="wb-${U.per}">${barChart(wells, { h: 140, labels, grid: true, tips: wells.map((v, k) => `<small>${dayTip(start + k)}</small>Forme ${v}`), avg: wells.reduce((a, b) => a + b, 0) / N, max: 100 })}</div>
<div class="sh ani"><h3>Découvertes</h3><span class="cap">liens entre tes données</span></div>
<div class="stag">${discoveries().map(x => `<div class="card tint ${x.d} disc mt"><div class="vs"><i class="lo" style="height:${Math.round(60 * Math.min(x.v[0], x.v[1]) / Math.max(x.v[0], x.v[1]))}%"></i><i style="height:100%;animation-delay:.2s"></i></div><p>${x.t}</p></div>`).join('')}</div>
<div class="sh ani"><h3>Records</h3><span class="cap">30 derniers jours</span></div>
<div class="hs ani">${records().map(r => `<div class="medal">${medal(r.c[0], r.c[1], r.i, 58)}<b class="num">${r.v}</b><span>${r.l}</span></div>`).join('')}</div>
<div class="sh ani"><h3>Journal des séances</h3><button class="lnk" data-a="sp">${ic('plus', 16)} Ajouter</button></div>
<div class="card list ani" style="padding:4px 0">${acts.map(a => `<div class="li d-act"><span class="ti">${ic(a.ic, 18)}</span><div class="lt"><b>${a.sport}</b><span>${cap1(new Date(a.day).toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'short' }))} · FC moy. ${a.hr} bpm</span></div><div class="tr" style="flex-direction:column;align-items:flex-end;gap:0"><b style="color:var(--fg);font-size:15px">${a.min} min</b><span style="font-size:12px">${a.kc} kcal</span></div></div>`).join('')}</div>
<div class="sh ani"><h3>Toutes les mesures</h3></div>
<div class="card list ani" style="padding:4px 0">${ML.map(k => { const m = M[k]; return `<button class="li ${m.d}" data-a="open" data-v="${k}"><span class="ti">${ic(m.i, 18)}</span><div class="lt"><b>${m.n}</b><span>${valT(k, T()[m.k])}</span></div><div style="width:70px">${spark(S.d.slice(-7).map(x => x[m.k]), 30)}</div>${ic('chev', 18)}</button>`; }).join('')}</div>`;
}

/* ======================= détail d'une mesure ======================= */
function fxBg(k, d) {
  /* étoiles : trois groupes qui scintillent ensemble (3 calques au lieu de 34) */
  if (k == 'sleep') { const R = rng(9); return `<div class="moon"></div>` + [0, 1, 2].map(g => `<div class="stars" style="--t:${3 + g * 1.3}s;--dl:${-g * 1.1}s">${Array.from({ length: 12 }, () => `<i style="left:${(R() * 100).toFixed(1)}%;top:${(R() * 100).toFixed(1)}%;opacity:${(.35 + R() * .65).toFixed(2)}"></i>`).join('')}</div>`).join(''); }
  /* tracé du cœur qui défile comme un moniteur (un seul glissement, joué par la carte graphique) */
  if (k == 'heart') { const beat = 'M0 30h60l8-14 8 30 10-44 9 40 6-12h99'; return `<div class="ecg" style="--bp:${(60 / d.hr).toFixed(2)}s"><svg viewBox="0 0 400 60" preserveAspectRatio="none"><path d="${beat}M200 30h60l8-14 8 30 10-44 9 40 6-12h99" fill="none" stroke="#ff4d7d" stroke-width="2.5" stroke-linejoin="round"/></svg></div>`; }
  if (k == 'act') { const R = rng(4); return Array.from({ length: 16 }, () => `<i class="ember" style="left:${(R() * 100).toFixed(1)}%;--t:${(3 + R() * 3).toFixed(1)}s;--dl:${(R() * 4).toFixed(1)}s;--dx:${Math.round((R() - .5) * 60)}px"></i>`).join(''); }
  if (k == 'stress' || k == 'hrv' || k == 'rec') return [0, 1].map(j => `<svg class="wave" style="bottom:${j * 14}px;--t:${9 + j * 5}s;opacity:${.35 - j * .12}" viewBox="0 0 800 80" preserveAspectRatio="none"><path d="M0 40Q100 10 200 40T400 40T600 40T800 40V80H0z" fill="var(--c1)"/></svg>`).join('');
  return '';
}
function vMetric(k) {
  if (k == 'cycle') return vCycle();
  const m = M[k], d = T(), N = S.rng, end = S.di + 1, st = Math.max(0, end - N), sl = S.d.slice(st, end), vals = sl.map(x => x[m.k]);
  const tips2 = vals.map((v, j) => `<small>${dayTip(st + j)}</small>${valT(k, v)}`);
  const labels = sl.map((x, j) => N == 7 ? cap1(dayDate(st + j).toLocaleDateString('fr-BE', { weekday: 'narrow' })) : (j % 7 == 0 ? dayDate(st + j).getDate() + '' : ''));
  const av = vals.reduce((a, b) => a + b, 0) / vals.length, f = x => valT(k, k == 'sleep' || k == 'temp' ? x : Math.round(x));
  const bars = k == 'sleep' || k == 'act';
  const chart = bars ? barChart(vals, { h: 150, labels, grid: true, tips: tips2, avg: av }) : lineChart(vals, { h: 150, tips: tips2, labels: N == 7 ? labels : [dayDate(st).getDate(), '', dayDate(st + 15).getDate(), '', dayDate(29).getDate()].map(String) });
  const stLine = { sleep: `Score ${d.ss} · ${status(d.ss).s}`, rec: status(d.rec).t, act: `${Math.min(100, Math.round(d.st / 100))} % de l’objectif`, heart: 'Fréquence au repos', hrv: 'Variabilité cardiaque', stress: 'Stress ' + stressLvl(d.sc).toLowerCase(), temp: 'Température de la peau' }[k];
  return `
<section class="dhero ${m.d}" data-vt="${k}"><div class="fx">${fxBg(k, d)}</div>
 <div class="over" style="position:relative">${dShort(S.di)}</div>
 <div class="v num gt" style="position:relative">${valBig(k, d)}</div>
 <div class="row-f" style="position:relative;margin-top:10px">${trendOf(k)}<span class="cap">${stLine}</span></div></section>
<div class="seg ${m.d} ani" style="--n:2;--i:${N == 7 ? 0 : 1}"><span class="thumb"></span><button class="${N == 7 ? 'on' : ''}" data-a="rng" data-v="7">7 jours</button><button class="${N == 30 ? 'on' : ''}" data-a="rng" data-v="30">30 jours</button></div>
<div class="card ${m.d} mt ani" data-k="ch-${k}-${N}">${chart}
 <div class="stats3"><div><span>Moyenne</span><b class="num">${f(av)}</b></div><div><span>Min</span><b class="num">${valT(k, Math.min(...vals))}</b></div><div><span>Max</span><b class="num">${valT(k, Math.max(...vals))}</b></div></div></div>
<div class="stag">${metricMore(k, d)}</div>
<button class="ask pr mt2 ani" data-a="ask" data-v="${m.q}">${corb(36)}<b>${m.q}</b>${ic('chev', 18)}</button>
<p class="cap ani" style="text-align:center;margin:18px 0 4px">Estimations de bien-être, pas un avis médical.</p>`;
}
function metricMore(k, d) {
  if (k == 'sleep') {
    const H = hypno(S.di), x = [0, 1 / 3, 2 / 3, 1].map(f => clk(H.bed + f * H.total / 60));
    return `<div class="sh"><h3>Phases de la nuit</h3><span class="cap">${clk(H.bed)} → ${clk(H.wake)}</span></div>
<div class="card d-sleep">${hypnoChart(H, 150)}<div class="xl" style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--fg3);padding:8px 0 0 52px">${x.map(t => `<span>${t}</span>`).join('')}</div>
<div class="hyp-l">${STAGES.map((s, j) => `<div><i style="background:${s[1]};box-shadow:0 0 8px ${s[1]}"></i><span>${s[0]}</span><b class="num">${fh(H.tot[j] / 60)}</b></div>`).join('')}</div></div>
<div class="grid mt">${[['Efficacité', H.eff + ' %', 'target'], ['Endormissement', H.lat + ' min', 'timer'], ['Réveils', H.wakes, 'sun'], ['Régularité', H.reg + ' %', 'cal']].map(t => `<div class="card d-sleep" style="padding:16px"><span class="ti sm">${ic(t[2], 15)}</span><div class="cap" style="margin-top:10px">${t[0]}</div><b class="num" style="font-size:22px">${t[1]}</b></div>`).join('')}</div>`;
  }
  if (k == 'heart') {
    const P = hrDay(S.di), now = S.di == 29 ? Math.max(8, Math.floor((new Date().getHours() * 60 + new Date().getMinutes()) / 15)) : 96, v = P.slice(0, now);
    const z = [0, 0, 0, 0]; v.forEach(b => z[b < 70 ? 0 : b < 100 ? 1 : b < 130 ? 2 : 3]++);
    const ZC = [['Repos', '#ff8fb0'], ['Léger', '#ff5c8a'], ['Modéré', '#ff3d6e'], ['Intense', '#d4004c']];
    return `<div class="sh"><h3>Aujourd’hui heure par heure</h3></div>
<div class="card d-heart">${lineChart(v, { h: 140, avg: false, tips: v.map((b, j) => `<small>${clk(j / 4)}</small>${b} bpm`), labels: ['0 h', '6 h', '12 h', '18 h', '24 h'] })}
<div class="zones">${z.map((n, j) => n ? `<i style="flex-grow:${n};background:${ZC[j][1]};animation-delay:${j * .1}s"></i>` : '').join('')}</div>
<div class="row-f" style="justify-content:space-between">${ZC.map((c, j) => `<span class="cap" style="display:flex;align-items:center;gap:5px"><i style="width:8px;height:8px;border-radius:50%;background:${c[1]}"></i>${c[0]} ${Math.round(z[j] / 4)} h</span>`).join('')}</div>
<div class="stats3"><div><span>Repos</span><b class="num">${d.hr} bpm</b></div><div><span>Min</span><b class="num">${Math.min(...v)} bpm</b></div><div><span>Max</span><b class="num">${Math.max(...v)} bpm</b></div></div></div>`;
  }
  if (k == 'stress') {
    const now = S.di == 29 ? new Date().getHours() + 1 : 24;
    return `<div class="sh"><h3>Ta journée</h3><span class="cap">heure par heure</span></div>
<div class="card d-calm">${stressBars(stressDay(S.di), 110, now)}<div class="xl" style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--fg3);padding-top:8px"><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>24 h</span></div>
<div class="row-f mt" style="gap:16px">${[['lo', 'Calme'], ['md', 'Modéré'], ['hi', 'Élevé']].map(c => `<span class="cap" style="display:flex;align-items:center;gap:6px"><i class="sdot ${c[0]}"></i>${c[1]}</span>`).join('')}</div></div>
<div class="card tint d-calm mt"><div class="row-f">${ic('wind', 26)}<div style="flex:1"><b style="font-size:16px">Respiration guidée</b><p class="st-s" style="margin-top:2px">1 minute pour faire redescendre la pression.</p></div></div><button class="btn blk mt" data-a="breath">${icf('play', 16)} Commencer</button></div>`;
  }
  if (k == 'act') {
    const A = dayAct(S.di), R = [{ p: d.st / 100, c1: '#ffa13d', c2: '#ff3d7f' }, { p: A.min / 45 * 100, c1: '#2ee6c4', c2: '#22b8ff' }, { p: A.kc / 500 * 100, c1: '#b98bff', c2: '#6c63ff' }];
    return `<div class="sh"><h3>Objectifs du jour</h3></div>
<div class="card d-act"><div class="row-f" style="gap:18px">${rings3(R, 130)}<div class="legend"><div class="lg d-act"><i></i><div><span>Pas</span><b class="num">${nf(d.st)}</b></div></div><div class="lg d-mint"><i></i><div><span>Minutes actives</span><b class="num">${A.min} min</b></div></div><div class="lg d-sleep"><i></i><div><span>Calories</span><b class="num">${A.kc} kcal</b></div></div></div></div>
<div class="kv"><div><span>Distance</span><b class="num">${dec(A.km)} km</b></div><div><span>Étages</span><b class="num">${Math.round(d.st / 900)}</b></div><div><span>Heures actives</span><b class="num">${Math.min(12, Math.round(d.st / 1000))}/12</b></div></div>
<button class="btn blk mt2" data-a="sp">${icf('play', 16)} Lancer une séance<span class="shine"></span></button></div>`;
  }
  if (k == 'hrv' || k == 'rec') {
    const a = S.d.map(x => x.hrv), lo = Math.min(...a), hi = Math.max(...a), p = pct(d.hrv, lo, hi);
    const C = [['HRV', d.hrv + ' ms', pct(d.hrv, 40, 85), 'd-mint'], ['Cœur au repos', d.hr + ' bpm', pct(70 - d.hr, 0, 18), 'd-heart'], ['Sommeil', fh(d.sl), pct(d.sl, 5.5, 8.5), 'd-sleep'], ['Stress de la veille', stressLvl(S.d[Math.max(0, S.di - 1)].sc), 100 - S.d[Math.max(0, S.di - 1)].sc, 'd-calm']];
    return `<div class="sh"><h3>${k == 'hrv' ? 'Ta plage habituelle' : 'Ce qui compte'}</h3></div>
${k == 'hrv' ? `<div class="card d-mint"><div class="row-f" style="justify-content:space-between"><span class="cap">${lo} ms</span><span class="cap">${hi} ms</span></div><div class="range"><i style="left:${p}%"></i></div><p class="st-s mt">Aujourd’hui <b>${d.hrv} ms</b>. Une HRV haute signale un corps reposé et prêt à l’effort.</p></div>` : ''}
<div class="card mt">${C.map(c => `<div class="ctr ${c[3]}"><div class="row-f" style="justify-content:space-between"><span>${c[0]}</span><b class="num">${c[1]}</b></div><div class="pbar"><i style="width:${Math.max(6, c[2])}%"></i></div></div>`).join('')}</div>`;
  }
  if (k == 'temp') {
    const dv = d.t - avgK('t', S.di, 30);
    return `<div class="card tint d-temp mt2"><div class="row-f">${ic('temp', 26)}<div style="flex:1"><b style="font-size:16px">Écart à ta moyenne : ${Math.round(dv * 100) >= 0 ? "+" : "−"}${dec(Math.abs(dv), 2)} °C</b><p class="st-s" style="margin-top:4px">${Math.abs(dv) < .3 ? 'Tout est dans ta normale.' : 'Un écart qui peut signaler fatigue ou début de rhume.'} Orbe mesure la peau du doigt pendant la nuit.</p></div></div></div>`;
  }
  return '';
}
function vCycle() {
  const dd = cycDay(), ph = cycPhase(dd), nx = nextP();
  return `<section class="dhero d-cyc" data-vt="cycle"><div class="over">Cycle · estimation</div><div class="v num gt">J${dd + 1}<small>/28</small></div><div class="row-f" style="margin-top:10px"><span class="chipv" style="--c:#ff9ccc">${ph[0]}</span></div></section>
<div class="card d-cyc ani" style="display:grid;place-items:center;padding:24px">${cycleWheel(dd)}</div>
<div class="grid mt ani"><div class="card d-cyc"><span class="ti sm">${ic('cal', 15)}</span><div class="cap" style="margin-top:10px">Prochaines règles</div><b style="font-size:19px">${nx.toLocaleDateString('fr-BE', { day: 'numeric', month: 'long' })}</b></div><div class="card d-rec"><span class="ti sm">${ic('sparkles', 15)}</span><div class="cap" style="margin-top:10px">Fenêtre fertile</div><b style="font-size:19px">J12 → J16</b></div></div>
<div class="card mt ani"><label class="cap">Début des dernières règles</label><input class="date" type="date" value="${S.cs}" data-i="cs"></div>
<div class="card mt ani"><div class="row-f">${ic('lock', 22)}<p class="st-s" style="margin:0">Ces données restent sur ton téléphone et ne sont jamais partagées.</p></div></div>`;
}

/* ======================= Style (bague) ======================= */
function stageQ() {
  if (S.bs == 'lab') { const L = S.lab; return ringQ(SHELLS[L.c][1], L); }
  if (S.bs == 'shells') return ringQ(SHELLS[S.pv][1]);
  return ringQ(SHELLS[S.shell][1]);
}
function vStyle() {
  const q = stageQ(), idx = ['shells', 'lab', 'shop'].indexOf(S.bs);
  return `
<section class="stage ani" style="--sc:${q.c}">${ring3(q, 270)}<div class="floor"></div><span class="hint">${ic('hand', 14)} Fais-la tourner du doigt</span></section>
<div class="seg d-gold ani" style="--n:3;--i:${idx}"><span class="thumb"></span>${[['shells', 'Coques'], ['lab', 'Atelier'], ['shop', 'Boutique']].map(b => `<button class="${S.bs == b[0] ? 'on' : ''}" data-a="bs" data-v="${b[0]}">${b[1]}</button>`).join('')}</div>
<div class="stag" data-k="bs-${S.bs}">${S.bs == 'shells' ? vShells() : S.bs == 'lab' ? vLab() : vShop()}</div>`;
}
function vShells() {
  const pv = S.pv, own = S.own.includes(pv), worn = S.shell == pv;
  const cta = worn ? `<button class="btn gl blk" disabled>${ic('check', 18)} Coque portée</button>` : own ? `<button class="btn d-gold blk" data-a="wear" data-v="${pv}" style="color:#2a1606">Porter cette coque</button>` : `<button class="btn blk" data-a="add" data-v="sh${pv}">${ic('bag', 18)} Ajouter au panier · ${eur(SHELL_PRICE)}<span class="shine"></span></button>`;
  return `<div class="shinfo mt2"><div><h2>${SHELLS[pv][0]}</h2><p class="cap">${worn ? 'Portée en ce moment' : own ? 'Dans ta collection' : 'Coque interchangeable · ' + eur(SHELL_PRICE)}</p></div>${own ? `<span class="chipv ok">${ic('check', 14)} À toi</span>` : `<span class="chipv" style="--c:#ffb3d1">Nouveau</span>`}</div>
<div class="sws">${SHELLS.map((s, i) => `<button class="swb ${i == pv ? 'on' : ''}" data-a="pv" data-v="${i}" aria-label="${s[0]}"><span class="w"><i style="--sc:${s[1]}"></i>${S.own.includes(i) ? `<span class="own">${ic('check', 11)}</span>` : ''}</span>${s[0].split(' ')[0]}</button>`).join('')}</div>
${cta}
<div class="sh"><h3>Nouvelle collection</h3><span class="cap">hiver 2026</span></div>
<div class="hs">${[8, 6, 9, 3].map(i => `<button class="nc pr" data-a="pv" data-v="${i}">${ringImg(ringQ(SHELLS[i][1]), 116)}<b>${SHELLS[i][0]}</b><span>${eur(SHELL_PRICE)}</span><em class="tag">Nouveau</em></button>`).join('')}</div>`;
}
function vLab() {
  const L = S.lab, g = (k, t) => `<div class="opt"><h4>${t}</h4><div class="chips">${LB[k].map((x, i) => `<button class="chip ${L[k] == i ? 'on' : ''}" data-a="lb" data-v="${k}:${i}">${x}</button>`).join('')}</div></div>`;
  return `<div class="opt"><h4>Couleur</h4><div class="sws" style="margin:0">${SHELLS.map((s, i) => `<button class="swb ${L.c == i ? 'on' : ''}" data-a="lb" data-v="c:${i}"><span class="w"><i style="--sc:${s[1]}"></i></span>${s[0].split(' ')[0]}</button>`).join('')}</div></div>
${g('w', 'Largeur')}${g('f', 'Finition')}${g('t', 'Texture')}${g('a', 'Accent')}${g('m', 'Univers')}
<div class="opt"><h4>Capteurs</h4><div class="card" style="padding:14px 16px"><div class="row-f"><span style="flex:1;font-weight:600">Voyants visibles à l’intérieur</span><button class="sw d-mint ${L.led ? 'on' : ''}" data-a="lbled"></button></div></div></div>
<div class="opt"><h4>Ton brief</h4><div class="card"><pre class="brief" id="brief">${esc(brief())}</pre></div></div>
<button class="btn blk mt" data-a="lbcopy">${ic('copy', 18)} Copier le brief</button>`;
}
function brief() { const L = S.lab; return `BRIEF BAGUE ORBE\nCoque : ${SHELLS[L.c][0]}\nLargeur : ${LB.w[L.w]} · Finition : ${LB.f[L.f]}\nTexture : ${LB.t[L.t]} · Accent : ${LB.a[L.a]}\nCapteurs : ${L.led ? 'voyants visibles' : 'très discrets'}\nUnivers : ${LB.m[L.m]}`; }
function vShop() {
  return `<section class="card tint d-aur promo mt2"><div style="flex:1"><span class="tag" style="position:static">Pack</span><h2>Pack voyage</h2><p class="st-s">Boîtier de recharge + étui de voyage</p><button class="btn sm mt" data-a="bundle">${ic('bag', 16)} Ajouter · ${eur(39.8)}</button></div><div style="width:44%">${PART.box()}</div></section>
<div class="grid mt">${PRODUCTS.map(p => `<button class="prod pr" style="--pc:${p.pc}" data-a="prod" data-v="${p.id}"><div class="pa">${PART[p.id]()}</div>${p.tag ? `<em class="tag">${p.tag}</em>` : ''}<div class="pb"><b>${p.n}</b><span>${eur(p.p)}</span></div><span class="add" data-a="add" data-v="${p.id}">${ic('plus', 18)}</span></button>`).join('')}</div>
<p class="cap" style="text-align:center;margin-top:18px">Pack de départ : bague + coque + boîtier, ${eur(79)}. Sans abonnement.</p>`;
}

/* ======================= Moi ======================= */
function vMoi() {
  const nm = S.name.trim(), lvl = Math.floor(S.xp / 300) + 1, xpIn = S.xp % 300, avgSl = avgK('sl', 29, 30);
  const badges = [['#ffe2b6', '#c98a52', 'flame', 'Série 7 j', 1], ['#b9a6ff', '#6c63ff', 'moon', 'Nuit parfaite', 1], ['#ffc08a', '#ff3d7f', 'steps', '10 000 pas', 1], ['#8cfff0', '#22b8ff', 'wind', 'Zen', 1], ['#ff9ccc', '#ff3d8a', 'heart', 'Cardio', 1], ['#c8ffea', '#1ee9b6', 'lotus', 'Récup. max', 1], ['#e0e0ff', '#7b7bff', 'trophy', 'Défi gagné', 0], ['#ffe08a', '#ff8a3d', 'mount', 'Explorateur', 0]];
  return `
<section class="me ani"><div class="avw d-aur">${ring(xpIn / 3, 116, 5, { glow: true, inner: avatar(nm, 92) })}</div><h2>${nm ? esc(nm) : 'Toi'}</h2><span class="lvl">${icf('star', 15)} Niveau ${lvl} · <span class="num">${nf(S.xp)}</span> pts</span></section>
<div class="card mt2 ani"><div class="row-f"><span class="cap">Prochain niveau</span><span class="sp"></span><b class="num" style="font-size:14px">${xpIn} / 300 pts</b></div><div class="xp"><i style="width:${xpIn / 3}%"></i></div></div>
<div class="grid ani" style="grid-template-columns:repeat(3,1fr);margin-top:12px">${[['30', 'jours suivis', 'cal', 'd-aur'], [fh(avgSl).replace(' h ', 'h'), 'sommeil moy.', 'moon', 'd-sleep'], ['5', 'jours de série', 'flame', 'd-act']].map(s => `<div class="card ${s[3]}" style="padding:14px;text-align:center"><span class="ti sm" style="margin:0 auto 8px">${ic(s[2], 14)}</span><b class="num" style="font-size:20px">${s[0]}</b><div class="cap" style="font-size:11.5px">${s[1]}</div></div>`).join('')}</div>
<div class="sh ani"><h3>Défis entre amis</h3><span class="cap">${Object.values(S.join).filter(Boolean).length} en cours</span></div>
<div class="stag">${CHALLENGES.map(c => {
    const my = c.k == 'w' ? S.d.slice(-7).reduce((a, d) => a + d.st, 0) : TD()[c.k], j = S.join[c.id];
    const L = [['Toi', my, 1], ...c.f.map(f => [f[0], f[1], 0])].sort((a, b) => b[1] - a[1]), mx = Math.max(c.g, ...L.map(l => l[1]));
    const fmt = v => c.k == 'sl' ? fh(v) : nf(v);
    return `<div class="card tint ${c.d} ch-card mt"><div class="row-f"><span class="ti">${ic(c.i, 18)}</span><b style="flex:1;font-size:15.5px">${c.n}</b><button class="btn sm ${j ? 'gl' : ''}" data-a="join" data-v="${c.id}">${j ? 'Quitter' : 'Rejoindre'}</button></div>
  ${j ? `<div class="race">${L.map((l, r) => `<div class="racer"><span class="nm" style="${l[2] ? 'color:var(--fg);font-weight:700' : ''}">${r == 0 ? `<span class="crown">${icf('crown', 12)}</span>` : ''}${l[0]}</span><div class="tr2"><i class="${l[2] ? 'me2' : ''}" style="width:${Math.min(100, l[1] / mx * 100)}%;${l[2] ? '' : 'opacity:.45'}"></i></div><b class="num">${fmt(l[1])}</b></div>`).join('')}</div>` : `<p class="st-s mt">Rejoins le défi pour te mesurer à ${c.f.map(f => f[0]).join(', ')}.</p>`}</div>`;
  }).join('')}</div>
<div class="sh ani"><h3>Badges</h3><span class="cap">6 / 8</span></div>
<div class="card badges ani">${badges.map(b => `<div class="bdg2 ${b[4] ? '' : 'lock'}">${medal(b[0], b[1], b[2], 44)}${b[3]}</div>`).join('')}</div>
<div class="sh ani"><h3>Mes objectifs</h3></div>
<div class="chips ani" style="flex-wrap:wrap;margin:0;padding:0">${GOALS.map(g => `<button class="chip ${g[3]} ${S.goals.includes(g[0]) ? 'on' : ''}" data-a="goal" data-v="${g[0]}">${ic(g[2], 16)}${g[1]}</button>`).join('')}</div>
<div class="sh ani"><h3>Réglages</h3></div>
<div class="card list ani" style="padding:4px 0">
 ${[['sleep', 'Rappel de coucher', 'moon', 'd-sleep'], ['move', 'Alertes d’activité', 'steps', 'd-act'], ['coach', 'Conseils du coach', 'sparkles', 'd-aur']].map(n => `<div class="li ${n[3]}"><span class="ti sm">${ic(n[2], 15)}</span><div class="lt"><b>${n[1]}</b></div><button class="sw d-mint ${S.n[n[0]] ? 'on' : ''}" data-a="tn" data-v="${n[0]}" aria-label="${n[1]}"></button></div>`).join('')}
 <div class="li d-cyc"><span class="ti sm">${ic('drop', 15)}</span><div class="lt"><b>Suivi du cycle</b><span>Facultatif, privé</span></div><button class="sw d-mint ${S.cycle ? 'on' : ''}" data-a="cyc" aria-label="Cycle"></button></div>
 <button class="li d-calm" data-a="test"><span class="ti sm">${ic('bell', 15)}</span><div class="lt"><b>Tester une notification</b></div>${ic('chev', 18)}</button>
 <button class="li d-gold" data-a="presenter"><span class="ti sm">${ic('sparkles', 15)}</span><div class="lt"><b>Mode présentateur</b><span>Simuler des données en direct</span></div>${ic('chev', 18)}</button>
 <button class="li d-mint" data-a="export"><span class="ti sm">${ic('copy', 15)}</span><div class="lt"><b>Exporter mes données</b></div>${ic('chev', 18)}</button>
 <button class="li danger d-heart" data-a="reset"><span class="ti sm">${ic('reset', 15)}</span><div class="lt"><b>Réinitialiser la démo</b></div>${ic('chev', 18)}</button></div>
<div class="ani" style="display:flex;flex-direction:column;align-items:center;gap:10px;margin:34px 0 10px;color:var(--fg2)">${mark(40)}${wordmark(14)}<span class="cap">Version 1.0 · démo · données simulées</span><span class="cap" style="text-align:center;max-width:260px">Orbe est un outil de bien-être, pas un dispositif médical.</span></div>`;
}

/* ======================= première ouverture ======================= */
function vOnb() {
  const s = S.ob, md = mood(TD());
  let b = '';
  if (s == 0) b = `<div class="row-f" style="justify-content:space-between"><span class="row-f" style="gap:8px">${mark(30)}${wordmark(15)}</span><button class="cap" data-a="skip" style="padding:8px">Passer</button></div>
<section class="orbhero" style="height:290px;--o1:${md.c[0]};--o2:${md.c[1]};--o3:${md.c[2]}"><div class="orb-glow"></div><div class="gl" data-orb>${GL.ok() ? '' : '<div class="orb-css"></div>'}</div></section>
<h1 class="obh ani">Ton corps,<br><span class="gt d-aur">en pleine lumière.</span></h1>
<p class="obp ani">Orbe suit ton sommeil, ta récupération et ton activité, et te dit chaque matin comment tu vas, en un coup d’œil.</p>
<div class="feat3 ani">${[['moon', 'Sommeil', 'd-sleep'], ['lotus', 'Récupération', 'd-rec'], ['flame', 'Activité', 'd-act']].map(f => `<div class="${f[2]}"><span class="ti">${ic(f[0], 18)}</span>${f[1]}</div>`).join('')}</div>`;
  if (s == 1) b = `<h1 class="obh ani">Faisons<br><span class="gt d-aur">connaissance.</span></h1><p class="obp ani">Ton coach s’adresse à toi par ton prénom. Rien ne quitte ton téléphone.</p>
<div class="ani" style="display:grid;place-items:center;margin:26px 0 8px"><span class="d-aur">${ring(100, 112, 4, { inner: avatar(S.name, 92), glow: true })}</span></div>
<div class="tf ani"><input id="nm" data-i="name" value="${esc(S.name)}" placeholder=" " maxlength="20" autocomplete="off"><label for="nm">Prénom</label></div>
<div class="stp ani"><div class="l"><span>Âge</span><b class="num">${S.age} ans</b></div><button data-a="age" data-v="-1" aria-label="Moins">${ic('minus', 20)}</button><button data-a="age" data-v="1" aria-label="Plus">${ic('plus', 20)}</button></div>`;
  if (s == 2) b = `<h1 class="obh ani">Qu’est-ce qui<br><span class="gt d-aur">compte pour toi ?</span></h1><p class="obp ani">Choisis tes priorités : Orbe adapte ses conseils.</p>
<div class="gcards stag">${GOALS.map(g => `<button class="gc ${g[3]} ${S.goals.includes(g[0]) ? 'on' : ''} ani" data-a="goal" data-v="${g[0]}"><span class="ti">${ic(g[2], 18)}</span>${g[1]}<span class="ck">${ic('check', 14)}</span></button>`).join('')}</div>
<div class="card mt2 ani" style="padding:4px 0"><div class="li"><div class="lt"><b>Suivi du cycle</b><span>Facultatif et privé</span></div><button class="sw d-mint ${S.cycle ? 'on' : ''}" data-a="cyc"></button></div><div class="li"><div class="lt"><b>Notifications intelligentes</b><span>Rappels et conseils</span></div><button class="sw d-mint ${S.n.coach ? 'on' : ''}" data-a="tn" data-v="coach"></button></div></div>`;
  if (s == 3) {
    const p = U.pair;
    b = `<h1 class="obh ani">${p >= 4 ? 'Bague<br><span class="gt d-mint">associée !</span>' : 'Connecte<br><span class="gt d-aur">ta bague.</span>'}</h1><p class="obp ani">${p == 0 ? 'Pose ta bague sur son boîtier, ouvert, à côté du téléphone.' : p == 1 ? 'Recherche des bagues Orbe à proximité…' : p == 2 ? 'Une bague a été trouvée.' : p == 3 ? 'Association en cours…' : 'Tout est prêt. Ta première nuit de mesure commence ce soir.'}</p>
<div class="radar ${p == 1 || p == 3 ? 'scan' : ''}"><span class="sweep"></span><i></i><i></i><i></i><div class="core">${p >= 4 ? `<svg class="okc" viewBox="0 0 120 120" style="width:84px;height:84px;margin:0"><circle cx="60" cy="60" r="52" fill="none" stroke="#6cffc4" stroke-width="6"/><path d="M38 62l15 15 30-32" fill="none" stroke="#6cffc4" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ringImg(ringQ(SHELLS[S.shell][1]), 96)}</div></div>
${p == 2 || p == 3 ? `<div class="found">${ringImg(ringQ(SHELLS[S.shell][1]), 48)}<div style="flex:1"><b>Orbe Ring</b><div class="cap">ORB-A4F2 · signal fort</div></div><span class="chipv ok">${ic('bt', 14)} Proche</span></div>` : ''}`;
  }
  return `<div class="prog">${[0, 1, 2, 3].map(i => `<i style="--p:${i < s ? 1 : i == s ? .5 : 0}"></i>`).join('')}</div><div class="ob" data-k="ob${s}">${b}</div>`;
}
function obBar() {
  const s = S.ob, p = U.pair;
  let main = `<button class="btn d-aur" style="flex:1" data-a="obn">Continuer${ic('chev', 18)}</button>`;
  if (s == 0) main = `<button class="btn d-aur" style="flex:1" data-a="obn">Commencer<span class="shine"></span></button>`;
  if (s == 3) main = p == 0 ? `<button class="btn d-aur" style="flex:1" data-a="pair">${ic('bt', 18)} Rechercher ma bague</button>`
    : p == 2 ? `<button class="btn d-mint" style="flex:1;color:#04261b" data-a="pairgo">Associer cette bague</button>`
      : p >= 4 ? `<button class="btn d-aur" style="flex:1" data-a="obn">Découvrir mon tableau de bord<span class="shine"></span></button>`
        : `<button class="btn gl" style="flex:1" disabled>Patiente un instant…</button>`;
  return (s ? `<button class="ib" style="width:52px;height:52px" data-a="obp" aria-label="Retour">${ic('back', 22)}</button>` : '') + main;
}
