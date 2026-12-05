'use strict';
/* Orbe — calques plein écran (coach, séance, respiration, bravo) et panneaux qui montent du bas. */

/* ======================= calques ======================= */
const SUGG = ['Comment j’ai dormi ?', 'Je peux faire du sport ?', 'Je suis stressé(e)', 'Comment être plus concentré(e) ?', 'Où en sont mes pas ?', 'Et ma HRV ?'];
const dchip = c => c ? `<div class="dchip ${c.d}"><span class="ti sm">${ic(c.i, 15)}</span><div><b class="num">${c.v}</b><span>${c.l}</span></div></div>` : '';
const LAYERS = {
  coach() {
    const all = [{ t: `Salut${S.name ? ' ' + S.name : ''} ! ${tips()[0]}`, at: '08:02', c: { d: 'd-sleep', i: 'moon', v: fh(TD().sl), l: 'cette nuit' } }, ...S.chat];
    return `<div class="amb" data-amb="coach"><i class="b1"></i><i class="b2"></i></div>
<div class="ftop"><button class="ib" data-a="lclose" aria-label="Retour">${ic('back', 22)}</button><div class="chead">${corb(46, U.typing)}<div><h2>Coach Orbe</h2><p><i></i>${U.typing ? 'écrit…' : 'basé sur tes données · simulé'}</p></div></div><button class="ib" data-a="chatclear" aria-label="Effacer">${ic('reset', 20)}</button></div>
<div class="msgs" id="msgs"><span class="daysep">Aujourd’hui</span>${all.map((m, i) => `<div class="msg ${m.u ? 'u' : ''} ${i >= U.pop ? 'pop' : ''}"><div class="bub">${U.stream && U.stream.i + 1 == i ? `<span id="strm">${esc(U.stream.w.slice(0, U.stream.n).join(' '))}</span>` : esc(m.t) + dchip(m.c)}</div><span class="tm">${m.at || ''}</span></div>`).join('')}${U.typing ? '<div class="msg pop"><div class="bub typing"><i></i><i></i><i></i></div></div>' : ''}</div>
<div class="compose"><div class="chips" data-k="sg-${S.chat.length}">${(U.sugg || SUGG).map(q => `<button class="chip" data-a="send" data-v="${q}">${q}</button>`).join('')}</div><div class="cin"><input id="ci" placeholder="Pose ta question…" autocomplete="off" maxlength="200"><button class="send" data-a="send" ${U.draft ? '' : 'disabled'} aria-label="Envoyer">${icf('send', 22)}</button></div></div>`;
  },
  live() {
    const s = U.ses, sp = SPORTS[s.i];
    return `<div class="amb" data-amb="act"><i class="b1"></i><i class="b2"></i></div>
<div class="ftop"><button class="ib" data-a="lmin" aria-label="Réduire">${ic('chevd', 22)}</button><span class="sp"></span><span class="chipv" style="--c:${s.paused ? '#bbb7d9' : '#ffb36b'}">${s.paused ? 'En pause' : 'En cours'}</span></div>
<div class="live d-act ${s.paused ? 'paused' : ''}"><div class="lsi">${ic(sp[1], 66)}<span class="lsec" id="lsec"><i></i></span></div><div class="over">${sp[0]}</div><div class="ltime" id="lt">00:00</div><div class="spdx" role="group" aria-label="Vitesse de la démo">${[1, 10, 60].map(x => `<button class="${s.x == x ? 'on' : ''}" data-a="spx" data-v="${x}">×${x}</button>`).join('')}</div>
<div class="lmet"><div class="card tint d-heart"><span class="cap">Cœur</span><div class="row-f" style="gap:8px"><span class="hb" style="--bp:.55s;color:#ff4d7d">${icf('heart', 24)}</span><b class="num" id="lh">--</b></div><span class="cap">bpm</span></div><div class="card tint d-act"><span class="cap">Calories</span><div class="row-f" style="gap:8px"><span style="color:#ff8a3d">${icf('flame', 24)}</span><b class="num" id="lk">0</b></div><span class="cap">kcal</span></div></div>
<div class="lctl"><button class="lbtn pause" data-a="spp" aria-label="Pause">${icf(s.paused ? 'play' : 'pause', 30)}</button><button class="lbtn stop" data-a="spe" aria-label="Terminer">${icf('stop', 28)}</button></div></div>`;
  },
  result() {
    const r = U.last;
    return `<div class="amb" data-amb="act"><i class="b1"></i><i class="b2"></i></div><canvas class="conf"></canvas>
<div class="res d-act"><svg class="okc" viewBox="0 0 120 120"><defs><linearGradient id="okg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffa13d"/><stop offset="1" stop-color="#ff3d7f"/></linearGradient></defs><circle cx="60" cy="60" r="52" fill="none" stroke="url(#okg)" stroke-width="7" stroke-linecap="round"/><path d="M38 62l15 15 30-32" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>
<h1 class="obh">Bravo !</h1><p class="obp">${r.n} · <b>${r.min} min</b> ajoutées à tes objectifs du jour.</p>
<div class="kpis" style="width:100%;margin-top:24px"><div class="kpi"><span>Calories</span><b class="num">${r.kc}</b><span class="dlt up">kcal</span></div><div class="kpi"><span>FC moyenne</span><b class="num">${r.hr}</b><span class="dlt up">bpm</span></div><div class="kpi"><span>Points</span><b class="num">+${r.xp}</b><span class="dlt up">niveau</span></div></div>
<button class="btn blk mt2" data-a="lclose" style="margin-top:34px">Terminer</button></div>`;
  },
  breath() {
    return `<div class="amb" data-amb="calm"><i class="b1"></i><i class="b2"></i></div>
<div class="ftop"><button class="ib" data-a="lclose" aria-label="Fermer">${ic('close', 22)}</button><span class="sp"></span><span class="cap" id="bn">6 cycles · 1 min</span></div>
<div class="breath d-calm"><div class="over">Respiration guidée</div><div class="bwrap"><span class="bring"></span><div class="bcirc" id="bc"></div><span class="btxt" id="bt">Installe-toi</span></div><p class="obp" id="bs" style="max-width:270px">Inspire 4 secondes par le nez, expire 6 secondes par la bouche.</p></div>`;
  }
};

/* ======================= panneaux ======================= */
const act3 = (a, icon, label, on, extra = '') => `<button class="actb ${on ? 'on' : ''}" data-a="${a}"><span class="ai ${on ? extra : ''}">${ic(icon, 22)}</span>${label}</button>`;
const SHEETS = {
  device() {
    const c = S.con == 1, ch = !!U.chg;
    return { body: `<div class="row-f"><div style="flex:1"><h2>Orbe Ring</h2><p class="cap">Coque ${SHELLS[S.shell][0]} · taille ${S.size} · firmware ${S.fw}</p></div><span class="chipv ${c ? 'ok' : ''}" style="${c ? '' : '--c:#bbb7d9'}">${c ? 'Connectée' : S.con == 2 ? 'Connexion…' : 'Déconnectée'}</span></div>
<div class="row-f mt2" style="gap:18px"><div class="d-mint">${ring(S.bat, 104, 9, { glow: true, live: 'bat', inner: ch ? `<span class="hb" style="--bp:1.4s;color:#6cffc4">${icf('bolt', 30)}</span>` : `<b class="num" style="font-size:26px"><span data-l="bat">${S.bat}</span><small style="font-size:13px;color:var(--fg2)">%</small></b>` })}</div>
<div style="flex:1"><div class="over">Batterie</div><b class="num" style="font-size:28px"><span data-l="batd">${dec(S.bat / 100 * 8.5)}</span> jours</b><p class="cap">${ch ? 'En charge sur le boîtier… <span data-l="bat">' + S.bat + '</span> %' : 'd’autonomie restante · boîtier : 3 charges'}</p></div></div>
<div class="acts3">${act3('sync', 'sync', U.syncing ? 'Synchro…' : 'Synchroniser', U.syncing, 'spin')}${act3('find', 'radar', U.finding ? 'Elle vibre…' : 'Trouver', U.finding, 'pulse')}${act3('chg', 'bolt', ch ? 'En charge' : 'Recharger', ch, 'pulse')}</div>
<div class="card list mt" style="padding:4px 0">
<div class="li d-calm"><span class="ti sm">${ic('bt', 15)}</span><div class="lt"><b>Bluetooth</b><span>${c ? 'Signal fort · synchro il y a ' + ago() : 'Bague hors ligne'}</span></div><button class="sw d-mint ${S.con ? 'on' : ''}" data-a="con"></button></div>
<button class="li d-aur" data-a="fw"><span class="ti sm">${ic('download', 15)}</span><div class="lt"><b>Logiciel de la bague</b><span>Version ${S.fw}</span></div><span class="tr">Vérifier${ic('chev', 16)}</span></button>
<div class="li d-gold"><span class="ti sm">${ic('ruler', 15)}</span><div class="lt"><b>Taille et main</b><span>Taille ${S.size} · main ${S.hand == 'G' ? 'gauche' : 'droite'}</span></div><button class="btn sm gl" data-a="hand">Changer</button></div>
<div class="li d-sleep"><span class="ti sm">${ic('chip', 15)}</span><div class="lt"><b>Capteurs</b><span>Cœur optique · température · accéléromètre · étanche 5 ATM</span></div></div></div>` };
  },
  notifs() {
    const N = [['moon', 'd-sleep', 'Ta nuit est analysée', `${fh(TD().sl)} de sommeil, score ${TD().ss}. Belle récupération !`, '08:02'], ['flame', 'd-act', 'Plus que 1 550 pas', 'Une petite marche et l’objectif est atteint.', '16:40'], ['users', 'd-gold', 'Max te devance', 'Max a pris la tête du défi 70 000 pas.', 'Hier'], ['gem', 'd-cyc', 'Nouvelle collection', 'Les coques Vert sauge et Lavande sont arrivées.', 'Hier'], ['wind', 'd-calm', 'Pic de stress détecté', 'Une minute de respiration ? Le coach t’attend.', 'Lun.']];
    return { body: `<h2>Notifications</h2><div class="stag" style="margin-top:14px">${N.map(n => `<div class="li ${n[1]} ani" style="padding:12px 0"><span class="ti">${ic(n[0], 18)}</span><div class="lt"><b>${n[2]}</b><span>${n[3]}</span></div><span class="cap" style="align-self:flex-start">${n[4]}</span></div>`).join('')}</div>` };
  },
  sport() {
    return { body: `<h2>Quelle séance ?</h2><p class="cap">24 sports · le chrono démarre aussitôt</p><div class="sgrid stag">${SPORTS.map((s, i) => `<button class="spb d-act ani" data-a="sps" data-v="${i}"><span class="ti">${ic(s[1], 22)}</span>${s[0]}</button>`).join('')}</div>` };
  },
  cart() {
    if (U.co == 2) return { body: `<canvas class="conf"></canvas><div class="res" style="padding:10px 0 20px"><svg class="okc" viewBox="0 0 120 120"><defs><linearGradient id="okc2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6cffc4"/><stop offset="1" stop-color="#22b8ff"/></linearGradient></defs><circle cx="60" cy="60" r="52" fill="none" stroke="url(#okc2)" stroke-width="7" stroke-linecap="round"/><path d="M38 62l15 15 30-32" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg><h2>Commande confirmée</h2><p class="obp" style="margin-top:6px">Commande de démonstration n° ORB-${String(Date.now()).slice(-5)}. Aucun paiement réel. Tes nouvelles coques sont dans ta collection.</p><button class="btn blk mt2" data-a="close">Super !</button></div>` };
    const ids = Object.keys(S.cart);
    const it = id => id.startsWith('sh') ? { n: 'Coque ' + SHELLS[+id.slice(2)][0], p: SHELL_PRICE, img: ringImg(ringQ(SHELLS[+id.slice(2)][1]), 52) } : (p => ({ n: p.n, p: p.p, img: `<span style="width:52px;display:block">${PART[p.id]()}</span>` }))(PRODUCTS.find(p => p.id == id));
    const tot = ids.reduce((a, id) => a + it(id).p * S.cart[id], 0);
    if (!ids.length) return { body: `<div style="text-align:center;padding:20px 0 10px"><span style="display:inline-block;color:var(--fg3)">${ic('bag', 48)}</span><h2 style="margin-top:12px">Panier vide</h2><p class="obp">Découvre les coques et accessoires dans Style.</p><button class="btn d-gold blk mt2" data-a="cshop" style="color:#2a1606">Voir la boutique</button></div>` };
    return { body: `<h2>Panier</h2><div class="mt">${ids.map(id => { const x = it(id); return `<div class="cline">${x.img}<div style="flex:1;min-width:0"><b>${x.n}</b><span class="cap">${eur(x.p)}</span></div><div class="qty"><button data-a="qty" data-v="${id}:-1" aria-label="Moins">${ic('minus', 16)}</button><b class="num">${S.cart[id]}</b><button data-a="qty" data-v="${id}:1" aria-label="Plus">${ic('plus', 16)}</button></div></div>`; }).join('')}</div>
<div class="sum"><div><span>Sous-total</span><b class="num">${eur(tot)}</b></div><div><span>Livraison</span><b style="color:var(--ok)">Offerte</b></div><div class="tot"><span>Total</span><b class="num">${eur(tot)}</b></div></div>
<button class="btn blk mt" data-a="pay">${ic('lock', 18)} Commander · ${eur(tot)}<span class="shine"></span></button><p class="cap" style="text-align:center;margin-top:10px">Démo : aucun paiement réel.</p>` };
  },
  product(sh) {
    const p = PRODUCTS.find(x => x.id == sh.id);
    return { body: `<div class="pdet" style="--pc:${p.pc}">${PART[p.id]()}</div>${p.tag ? `<span class="tag" style="position:static">${p.tag}</span>` : ''}<h2 style="margin-top:8px">${p.n}</h2><b class="num" style="font-size:22px">${eur(p.p)}</b><p class="obp mt">${p.d}</p>
<div class="mt">${p.f.map(f => `<div class="row-f" style="padding:6px 0"><span style="color:var(--ok)">${ic('check', 18)}</span>${f}</div>`).join('')}</div>
<div class="row-f mt2"><div class="qty big2"><button data-a="pq" data-v="-1">${ic('minus', 18)}</button><b class="num">${U.pq}</b><button data-a="pq" data-v="1">${ic('plus', 18)}</button></div><button class="btn" style="flex:1" data-a="padd" data-v="${p.id}">${ic('bag', 18)} Ajouter · ${eur(p.p * U.pq)}</button></div>` };
  },
  presenter() {
    const B = [['short', 'Nuit courte', 'moon', 'd-sleep'], ['good', 'Super nuit', 'sparkles', 'd-aur'], ['walk', '+2 000 pas', 'steps', 'd-act'], ['stress', 'Pic de stress', 'stress', 'd-calm'], ['low', 'Batterie faible', 'battery', 'd-heart'], ['notif', 'Notification', 'bell', 'd-gold'], ['perfect', 'Journée parfaite', 'trophy', 'd-mint'], ['day', 'Revenir à aujourd’hui', 'today', 'd-rec']];
    return { body: `<div class="row-f">${mark(34)}<div><h2>Mode présentateur</h2><p class="cap">Fais réagir l’appli en direct pendant ta démo.</p></div></div><div class="demo-g">${B.map(b => `<button class="${b[3]}" data-a="sim" data-v="${b[0]}"><span class="ti sm">${ic(b[2], 15)}</span>${b[1]}</button>`).join('')}</div>
<div class="card list mt" style="padding:4px 0"><div class="li d-mint"><span class="ti sm">${ic('chart', 15)}</span><div class="lt"><b>Compteur d’images</b><span>Images par seconde et saccades, en haut de l’écran</span></div><button class="sw d-mint ${S.fps ? 'on' : ''}" data-a="fps" aria-label="Compteur d’images"></button></div></div>
<p class="cap" style="margin-top:14px;text-align:center">Astuce : appui long sur le logo pour rouvrir ce panneau.</p>` };
  },
  reset() {
    return { box: 'dlg', body: `<span class="ti" style="--c1:#ff5a6e;--c2:#ff2e7a;width:48px;height:48px;border-radius:16px">${ic('reset', 22)}</span><h2 style="margin-top:14px">Réinitialiser la démo ?</h2><p class="obp mt">Toutes les données de démonstration, le panier et la conversation seront remis à zéro.</p><div class="row-f mt2"><button class="btn gl" style="flex:1" data-a="close">Annuler</button><button class="btn" style="flex:1;--c1:#ff5a6e;--c2:#ff2e7a" data-a="resetok">Réinitialiser</button></div>` };
  },
  fw() {
    const f = U.fw || 0;
    return { body: `<div style="text-align:center;padding:6px 0 10px"><span class="d-aur" style="display:inline-block">${ring(f == 2 ? 100 : U.fwp || 0, 120, 8, { glow: true, live: 'fwp', inner: f == 2 ? `<span style="color:var(--ok)">${ic('check', 40)}</span>` : `<b class="num" style="font-size:24px"><span data-l="fwp">${U.fwp || 0}</span> %</b>` })}</span>
<h2 style="margin-top:16px">${f == 2 ? 'Ta bague est à jour' : f == 1 ? 'Installation…' : 'Recherche de mise à jour…'}</h2><p class="obp mt">${f == 2 ? 'Version ' + S.fw + ' : mesure du sommeil plus précise et autonomie améliorée.' : 'Garde la bague près du téléphone.'}</p>${f == 2 ? '<button class="btn d-mint blk mt2" style="color:#04261b" data-a="close">Parfait</button>' : ''}</div>` };
  },
  edit() {
    return { body: `<h2>Mon profil</h2><div class="tf"><input id="nm2" data-i="name" value="${esc(S.name)}" placeholder=" " maxlength="20" autocomplete="off"><label for="nm2">Prénom</label></div><div class="stp"><div class="l"><span>Âge</span><b class="num">${S.age} ans</b></div><button data-a="age" data-v="-1">${ic('minus', 20)}</button><button data-a="age" data-v="1">${ic('plus', 20)}</button></div><button class="btn d-aur blk mt2" data-a="close">Enregistrer</button>` };
  }
};
