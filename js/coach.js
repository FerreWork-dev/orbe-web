'use strict';
/* Orbe — le coach : une petite IA locale, sans connexion ni serveur.
   - Elle reconnaît l'intention d'une question (mots-clés pondérés ; accents, majuscules et
     ponctuation ignorés), parmi environ 75 sujets et plus de 300 réponses écrites à la main,
     presque toutes remplies avec tes données du jour.
   - Elle ne se répète pas : chaque sujet fait tourner ses réponses.
   - Elle suit la conversation : « pourquoi ? », « comment ? », « et hier ? », « encore »,
     « oui » (pour accepter ce qu'elle propose : respiration, séance, synchro).
   - Garde-fous : urgence (112, prévention du suicide), santé (pas un médecin), sujets hors de
     son entraînement (refus poli qui nomme le sujet et propose autre chose, jamais un résumé
     répété), texte incompréhensible (demande de reformuler). */
const Coach = (() => {
  const norm = q => String(q).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[’'`´]/g, ' ').replace(/[^a-z0-9%\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const P = a => a[Math.floor(Math.random() * a.length)];
  const NB = ' ';

  /* ---------- les données du jour, prêtes à citer ---------- */
  function X(di = 29) {
    const d = S.d[di], s = scores(d), H = hypno(di), A = dayAct(di), y = S.d[Math.max(0, di - 1)];
    const av = k => avgK(k, di, 7), nm = S.name.trim();
    return {
      d, s, H, A, y, av, nm, di, st: status(s.well), wk: weekStats(),
      day: di == 29 ? 'aujourd’hui' : di == 28 ? 'hier' : dShort(di).toLowerCase(),
      night: di == 29 ? 'cette nuit' : di == 28 ? 'la nuit d’avant' : 'cette nuit-là',
      deep: Math.round(H.tot[3]), rem: Math.round(H.tot[1]), left: Math.max(0, 10000 - d.st),
      hi: nm ? ' ' + nm : '', bed: clk(H.bed), wake: clk(H.wake), stress: stressLvl(d.sc).toLowerCase()
    };
  }
  const sleepGap = x => x.d.sl - x.av('sl');
  const nearAvg = (v, a, t) => Math.abs(v - a) < t;

  /* ---------- les sujets ----------
     k : mots-clés (début de mot ; « =mot » mot exact ; « a b » expression) ; un « ! » devant pèse triple.
     a : réponses ; why / how : relances « pourquoi ? » / « comment ? » ; c : carte de données ;
     s : questions proposées ensuite ; o : action proposée (acceptée par « oui ») ; day : sujet lié à un jour. */
  const chip = {
    sleep: x => ({ d: 'd-sleep', i: 'moon', v: fh(x.d.sl), l: x.night }),
    rec: x => ({ d: 'd-rec', i: 'lotus', v: x.d.rec + '/100', l: 'Récupération' }),
    steps: x => ({ d: 'd-act', i: 'steps', v: nf(x.d.st), l: 'pas ' + x.day }),
    heart: x => ({ d: 'd-heart', i: 'heart', v: x.d.hr + ' bpm', l: 'Cœur au repos' }),
    hrv: x => ({ d: 'd-mint', i: 'hrv', v: x.d.hrv + ' ms', l: 'HRV' }),
    stress: x => ({ d: 'd-calm', i: 'wind', v: x.d.sc + '/100', l: 'Stress estimé' }),
    well: x => ({ d: 'd-aur', i: 'sparkles', v: x.s.well + '/100', l: 'Forme du jour' }),
    temp: x => ({ d: 'd-temp', i: 'temp', v: (Math.round((x.d.t - avgK('t', x.di, 30)) * 100) >= 0 ? '+' : '−') + dec(Math.abs(x.d.t - avgK('t', x.di, 30)), 2) + ' °C', l: 'Écart à ta moyenne' }),
    bat: () => ({ d: 'd-mint', i: 'battery', v: S.bat + NB + '%', l: 'Batterie de la bague' }),
    deep: x => ({ d: 'd-sleep', i: 'moon', v: x.deep + ' min', l: 'Sommeil profond' }),
    kc: x => ({ d: 'd-act', i: 'flame', v: nf(x.A.kc) + ' kcal', l: 'Dépensées ' + x.day })
  };

  const I = [
    /* ===== petite conversation ===== */
    { id: 'greet', k: ['bonjour', 'salut', 'hello', 'coucou', '=hey', '=yo', 'bonsoir', 'wesh', '=cc', '=slt', '=hi'], small: 1,
      a: [x => `Salut${x.hi} ! Ta forme du jour est à ${x.s.well}/100. On regarde ta nuit ou ton énergie ?`,
        x => `Hello${x.hi} ! Je suis là. ${x.s.well >= 72 ? 'Tu es en bonne forme aujourd’hui.' : 'Ton corps demande un peu de douceur aujourd’hui.'} Une question ?`,
        x => `Coucou${x.hi} ! Prêt(e) pour la journée ? Demande-moi comment tu as dormi, ou si tu peux faire du sport.`,
        x => `${greet()}${x.hi} ! J’ai analysé ta nuit et ta récupération. Par quoi on commence ?`],
      s: ['Comment j’ai dormi ?', 'Je peux faire du sport ?', 'Et mon stress ?'] },
    { id: 'how', k: ['ca va', 'comment vas', 'tu vas bien', '=cv', 'comment tu vas', 'quoi de neuf'], small: 1,
      a: [x => `Toujours en forme, je ne dors jamais ! La vraie question, c’est toi : ${x.st.t.toLowerCase()} aujourd’hui, ${x.s.well}/100.`,
        x => `Très bien, merci ! Et toi, d’après ta bague tu es à ${x.s.well}/100. ${x.s.well >= 72 ? 'Plutôt pas mal.' : 'On peut faire mieux, je t’aide ?'}`,
        () => `Ça va super ! Je viens de finir de lire ta nuit. Tu veux le résumé ?`],
      c: chip.well },
    { id: 'thanks', k: ['merci', '=thx', '=mrc', 'thank'], small: 1,
      a: [() => 'Avec plaisir ! Je suis là quand tu veux.', () => 'De rien ! Prends soin de toi.', () => 'Toujours là pour toi. Autre chose ?', () => 'Pas de quoi ! Pense à bien t’hydrater aujourd’hui.'] },
    { id: 'bye', k: ['au revoir', '=bye', 'a plus', 'a demain', 'ciao', 'a bientot', '=tchao', 'bonne journee', 'bonne soiree'], small: 1,
      a: [() => 'À plus tard ! Je garde un œil sur ta récupération.', x => `Bonne journée${x.hi} ! Vise ${x.left ? 'les ' + nf(x.left) + ' pas qui manquent' : 'une belle soirée, ton objectif de pas est atteint'}.`,
        x => `À demain${x.hi} ! Couche-toi vers ${clk(x.H.bed - .25)} pour une nuit au top.`] },
    { id: 'gn', k: ['!bonne nuit', 'je vais dormir', 'je vais me coucher', 'au lit'], small: 1,
      a: [x => `Bonne nuit${x.hi} ! Pose le téléphone, la bague s’occupe du reste. Rendez-vous demain matin pour ton score.`,
        () => 'Dors bien ! Petit conseil : chambre fraîche, vers 18 °C, et pas d’écran au lit.',
        () => 'Bonne nuit ! Trois respirations lentes avant de fermer les yeux, ça aide à s’endormir plus vite.'] },
    { id: 'who', k: ['qui es', 'tu es qui', 't es qui', 'ton nom', 'es tu une ia', 'tu es une ia', '=robot', 'chatgpt', 'intelligence artificielle', 'c est quoi orbe', 'qu est ce que orbe', '=ia'], small: 1,
      a: [() => 'Je suis le coach Orbe, une petite IA qui tourne directement sur ton téléphone. Je lis les mesures de ta bague (sommeil, cœur, activité, stress) et je te conseille au quotidien.',
        () => 'Le coach d’Orbe ! Pas de connexion, pas de serveur : je fonctionne en local, avec tes données de la bague. Je ne suis pas un médecin, plutôt un partenaire bien-être.',
        () => 'Moi, c’est le coach. Mon terrain : ton sommeil, ta récupération, ton activité et ton stress. Pour le reste, je ne suis pas entraîné.'],
      s: ['Que sais-tu faire ?', 'Comment j’ai dormi ?', 'Mes données sont privées ?'] },
    { id: 'can', k: ['que sais', 'tu sais faire', 'tu peux faire', 'que peux', '=aide', '=help', 'quoi demander', 'quelles questions', 'a quoi tu sers', 'tu sers a quoi'], small: 1,
      a: [() => 'Je peux t’expliquer ta nuit, ta récupération, ton cœur et ta HRV, ton stress, tes pas et tes calories, te dire si tu peux faire du sport, lancer une respiration guidée, et répondre à tes questions sur la bague.',
        () => 'Mes spécialités : sommeil, énergie, sport, stress, hydratation, et tout ce qui touche à ta bague (batterie, synchro, étanchéité). Essaie « Je peux faire du sport ? »',
        () => 'Pose-moi des questions sur ton corps et ta bague : « Pourquoi je suis fatigué ? », « Combien de pas il me manque ? », « Comment baisser mon stress ? »…'],
      s: ['Pourquoi je suis fatigué(e) ?', 'Combien de pas il me manque ?', 'Comment baisser mon stress ?'] },
    { id: 'compl', k: ['t es genial', 'tu es genial', 'trop fort', 'trop bien', 't es top', 'tu es top', 'je t aime', 'tu geres', 'bien joue', '=bravo'], small: 1,
      a: [() => 'Merci, ça me touche ! Le vrai mérite revient à ta régularité.', () => 'Oh, merci ! On forme une bonne équipe.', () => 'Tu vas me faire rougir… si j’avais des joues. Merci !'] },
    { id: 'rude', k: ['=nul', '=nulle', '=con', 'idiot', 'stupide', 'debile', 'ta gueule', 'tg', 'ferme la', 'inutile', 'tu sers a rien'], small: 1,
      a: [() => 'Je fais de mon mieux, promis ! Dis-moi ce que tu cherches, je vais essayer de t’aider.', () => 'Aïe. Mauvaise journée ? Ton stress estimé pourrait l’expliquer. Je te propose une minute de respiration ?',
        () => 'Je ne le prends pas mal. Reformule ta question et je m’applique.'], o: 'breath' },
    { id: 'joke', k: ['blague', 'drole', 'fais moi rire', 'humour', 'rigoler'], small: 1,
      a: [() => 'Pourquoi les bagues ne racontent jamais de secrets ? Parce qu’elles tournent toujours autour du doigt.',
        () => 'Mon conseil sommeil préféré : compter les moutons, c’est bien. Compter tes heures de sommeil, c’est mon travail.',
        () => 'Un jour, un capteur cardiaque a fait un malaise… il avait trop de pression. Bon, je reste coach, pas humoriste.',
        () => 'Tu sais ce que dit la bague à la montre ? « Toi tu donnes l’heure, moi je donne le moral. »'] },
    { id: 'time', k: ['quelle heure', 'quel jour', 'on est quel', 'la date'], small: 1,
      a: [() => { const n = new Date(); return `Il est ${clk(n.getHours() + n.getMinutes() / 60)}, ${n.toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long' })}.`; }] },

    /* ===== sommeil ===== */
    { id: 'sleep', day: 1, k: ['dormi', 'ma nuit', 'sommeil', '=dodo', '=nuit', 'combien d heure', '=dors', 'dormir', 'nuit derniere'],
      a: [x => sleepGap(x) < -.3 ? `Tu as dormi ${fh(x.d.sl)} ${x.night}, moins que ta moyenne (${fh(x.av('sl'))}). Score de sommeil : ${x.d.ss}/100.` : `${fh(x.d.sl)} de sommeil ${x.night}, score ${x.d.ss}/100, avec ${x.deep} min de sommeil profond. ${x.d.ss >= 80 ? 'Une très belle nuit.' : 'Une nuit correcte.'}`,
        x => `Couché(e) vers ${x.bed}, réveil vers ${x.wake} : ${fh(x.d.sl)} au total. Efficacité ${x.H.eff}${NB}%, ${x.H.wakes} réveil${x.H.wakes > 1 ? 's' : ''} bref${x.H.wakes > 1 ? 's' : ''}.`,
        x => `Ta nuit en chiffres : ${x.deep} min de profond, ${x.rem} min de paradoxal (rêves), ${fh(x.d.sl)} en tout. ${x.deep >= 70 ? 'Le profond est très bon, ton corps a bien récupéré.' : 'Un peu moins de profond que d’habitude.'}`,
        x => `Score de sommeil ${x.d.ss}/100 ${x.night}. ${nearAvg(x.d.sl, x.av('sl'), .3) ? 'Pile dans ta moyenne de la semaine.' : sleepGap(x) > 0 ? 'Plus que ta moyenne, bravo.' : 'Sous ta moyenne : vise un coucher plus tôt ce soir.'}`],
      why: [x => sleepGap(x) < 0 ? `Ta nuit a été plus courte : coucher à ${x.bed}, plus tard que d’habitude. Le sommeil profond se concentre en début de nuit, donc se coucher tard le rogne en premier.` : `Ton coucher régulier (vers ${x.bed}) aide ton horloge interne : ton corps sait quand libérer la mélatonine, et le sommeil profond arrive plus vite.`,
        x => `Ton score combine la durée (${fh(x.d.sl)}) et la qualité, que je déduis de ta HRV (${x.d.hrv} ms) et de tes réveils (${x.H.wakes}).`],
      how: [() => 'Trois leviers simples : même heure de coucher (même le week-end), pas d’écran 30 min avant, chambre fraîche vers 18 °C.', x => `Ce soir, vise un coucher vers ${clk(x.H.bed - .5)} et un dîner léger au moins 2 h avant.`],
      c: chip.sleep, s: ['Pourquoi ?', 'Comment mieux dormir ?', 'Et hier ?'] },
    { id: 'sleepbetter', k: ['!mieux dormir', '!ameliorer mon sommeil', '!dormir mieux', 'bien dormir', 'conseil sommeil', 'qualite du sommeil', 'qualite de sommeil', 'astuce sommeil'],
      a: [x => `Le plus efficace : une heure de coucher fixe. Pour toi, je viserais ${clk(x.H.bed - .25)}, même le week-end.`,
        () => 'Coupe les écrans 30 minutes avant de dormir : la lumière bleue retarde la mélatonine. Un livre ou de la musique douce à la place.',
        () => 'Garde la chambre fraîche (18 °C), sombre et calme. Ton corps doit baisser sa température pour s’endormir.',
        () => 'Pas de café après 14 h : la caféine reste active 5 à 6 heures et réduit le sommeil profond.',
        () => 'Expose-toi à la lumière du jour le matin, 10 minutes suffisent. Ça cale ton horloge interne et tu auras sommeil plus tôt le soir.',
        () => 'Un rituel du soir aide beaucoup : même enchaînement chaque soir (douche tiède, lecture, respiration), ton cerveau apprend que c’est l’heure.'],
      c: chip.sleep, s: ['Et la sieste ?', 'Le café, c’est grave ?', 'Lance une respiration'] },
    { id: 'deep', day: 1, k: ['profond', '!sommeil profond'],
      a: [x => `${x.deep} min de sommeil profond ${x.night}. C’est la phase où le corps répare les muscles et renforce les défenses. ${x.deep >= 70 ? 'Excellent.' : 'Correct, on peut l’améliorer.'}`,
        x => `Ton sommeil profond (${x.deep} min) arrive surtout dans les 3 premières heures. Se coucher tôt et à heure fixe, c’est la clé pour en avoir plus.`,
        () => 'Le sport en journée (pas trop tard le soir) et une chambre fraîche augmentent le sommeil profond. L’alcool, lui, le réduit nettement.'],
      c: chip.deep, s: ['Et le sommeil paradoxal ?', 'Comment mieux dormir ?'] },
    { id: 'rem', day: 1, k: ['paradoxal', '=rem', 'reve', 'reves', 'rever'],
      a: [x => `${x.rem} min de sommeil paradoxal ${x.night}. C’est la phase des rêves, essentielle pour la mémoire et les émotions.`,
        () => 'Le paradoxal se concentre en fin de nuit : si tu te lèves trop tôt, c’est lui que tu perds en premier. Bon à savoir avant un examen !',
        () => 'Les rêves arrivent surtout pendant le paradoxal. Ta bague le repère grâce au rythme cardiaque qui devient plus irrégulier.'],
      s: ['Et le sommeil profond ?', 'Pourquoi je me réveille la nuit ?'] },
    { id: 'wake', day: 1, k: ['je me reveille', 'reveils nocturnes', 'reveille la nuit', 'nuit agitee', 'me reveiller la nuit', 'reveils'],
      a: [x => `${x.H.wakes} réveil${x.H.wakes > 1 ? 's' : ''} ${x.night}, très courts. C’est normal : tout le monde se réveille plusieurs fois sans s’en souvenir.`,
        () => 'Les réveils nocturnes viennent souvent d’un dîner tardif, d’alcool, d’une chambre trop chaude ou du stress. Lequel te parle ?',
        () => 'Si tu te réveilles et ne te rendors pas après 20 minutes, lève-toi, lumière tamisée, et reviens quand le sommeil revient.'],
      s: ['Comment mieux dormir ?', 'Et mon stress ?'] },
    { id: 'insom', k: ['insomnie', '!mal a dormir', '!mal a m endormir', 'endorm', 'm endormir', 'trouver le sommeil', 'pas sommeil', 'arrive pas a dormir', 'peux pas dormir', 'n arrive pas a dormir'],
      a: [x => `Il t’a fallu environ ${x.H.lat} min pour t’endormir ${x.night}. Moins de 20 minutes, c’est la norme.`,
        () => 'Essaie la respiration 4-6 au lit : inspire 4 secondes, expire 6 secondes, 10 fois. Ça calme le système nerveux. Je te la lance ?',
        () => 'Ne regarde pas l’heure si tu n’arrives pas à dormir, ça augmente la pression. Et garde le lit pour dormir, pas pour scroller.',
        () => 'Écrire ce qui te tourne dans la tête sur un papier avant de dormir aide à « vider » le cerveau.'],
      o: 'breath', s: ['Oui, lance la respiration', 'Comment mieux dormir ?'] },
    { id: 'bedtime', k: ['heure de coucher', 'me coucher', 'a quelle heure', 'quand dormir', 'quand me coucher', 'heure du coucher', 'heure ideale'],
      a: [x => `Pour toi, l’idéal serait vers ${clk(x.H.bed - .25)} : tu auras tes 8 heures avant ton réveil habituel de ${x.wake}.`,
        x => `Ton heure moyenne de coucher est ${x.bed}. Garde-la régulière à 30 minutes près, c’est plus important que l’heure exacte.`,
        () => 'Compte 7 h 30 à 8 h 30 de sommeil avant l’heure du réveil, plus 15 minutes pour t’endormir.'],
      s: ['Comment mieux dormir ?', 'Et la sieste ?'] },
    { id: 'nap', k: ['sieste', '=nap', 'micro sieste'],
      a: [() => 'Une sieste de 10 à 20 minutes avant 15 h, c’est parfait : énergie en plus, sans gêner ta nuit.',
        x => x.d.sl < 7 ? `Avec ${fh(x.d.sl)} de sommeil, une courte sieste aujourd’hui te ferait du bien. Pas plus de 20 minutes.` : 'Tu as bien dormi, pas besoin de sieste aujourd’hui. Une marche dehors réveillera aussi bien.',
        () => 'Évite les siestes de plus de 30 minutes : tu entres en sommeil profond et tu te réveilles groggy.'] },
    { id: 'screen', k: ['ecran', 'telephone le soir', 'lumiere bleue', 'scroll', 'tiktok', 'instagram', 'youtube', 'reseaux sociaux'],
      a: [() => 'La lumière des écrans retarde la mélatonine, l’hormone du sommeil. Coupe 30 minutes avant de dormir, ou active le mode nuit.',
        () => 'Le vrai problème n’est pas que la lumière : c’est le contenu qui garde ton cerveau en éveil. Mets ton téléphone hors de portée du lit.',
        () => 'Petit défi : une semaine sans écran au lit. Je suis presque sûr que ton score de sommeil va monter.'] },
    { id: 'coffee', k: ['cafe', 'cafeine', '=the', 'energy drink', 'red bull', 'monster', '=coca', 'expresso'],
      a: [() => 'La caféine reste active 5 à 6 heures. Ton dernier café avant 14 h, et ta nuit te dira merci.',
        () => 'Le café le matin, aucun souci. Attends 60 à 90 minutes après le réveil pour qu’il soit plus efficace.',
        () => 'Les boissons énergisantes cumulent sucre et caféine : coup de fouet puis gros coup de barre. De l’eau et une marche font mieux.'] },
    { id: 'alcohol', day: 1, k: ['alcool', 'biere', '=vin', 'soiree', '=fete', 'gueule de bois', 'cuite', 'verre'],
      a: [x => `L’alcool fait chuter la HRV et le sommeil profond. ${x.d.hrv < x.av('hrv') - 5 ? 'D’ailleurs, ta HRV est plus basse que d’habitude aujourd’hui.' : 'Ta HRV est normale aujourd’hui, rien à signaler.'}`,
        () => 'Un verre aide à s’endormir mais casse la deuxième moitié de la nuit. Si soirée il y a, alterne avec de l’eau.',
        () => 'Lendemain de fête : hydrate-toi, mange salé, bouge doucement. Ta récupération remontera en un ou deux jours.'],
      c: chip.hrv },
    { id: 'snore', k: ['ronfle', 'apnee', 'ronflement'],
      a: [() => 'Je ne peux pas mesurer le ronflement. Si tu te réveilles fatigué(e) malgré de longues nuits, parle-en à un médecin : ça peut être une apnée du sommeil.',
        () => 'Le ronflement se voit parfois dans des réveils fréquents. Dormir sur le côté et éviter l’alcool le soir aident. Pour un vrai bilan, un médecin est le bon interlocuteur.'] },
    { id: 'jetlag', k: ['decalage horaire', 'jet lag', 'fuseau', 'voyage'],
      a: [() => 'Pour le décalage horaire : cale-toi tout de suite sur l’heure locale, lumière du jour le matin, et une sieste courte si besoin.',
        () => 'Avant un voyage, décale ton coucher de 30 minutes par jour dans le sens du voyage. La bague te dira si ton rythme suit.'] },
    { id: 'weekend', k: ['week end', 'grasse matinee', 'rattraper', 'dette de sommeil'],
      a: [() => 'Rattraper le week-end aide un peu, mais décale ton horloge : lundi devient difficile. Mieux vaut au maximum 1 heure de plus.',
        x => `Ta régularité de sommeil est à ${x.H.reg}${NB}%. Plus elle est haute, plus tes nuits sont réparatrices.`] },
    { id: 'nightmare', k: ['cauchemar', 'mauvais reve'],
      a: [() => 'Les cauchemars arrivent plus souvent en période de stress ou de manque de sommeil. Une respiration lente avant de dormir peut aider. Je te la lance ?',
        () => 'Écrire tes soucis avant de dormir et éviter les contenus intenses le soir réduit souvent les cauchemars. S’ils reviennent souvent, parles-en à un professionnel.'],
      o: 'breath' },

    /* ===== récupération, cœur ===== */
    { id: 'rec', day: 1, k: ['recup', 'recuperation', '=pret', 'prete', 'forme du jour', 'ma forme', 'readiness', 'batterie corporelle'],
      a: [x => `Récupération à ${x.d.rec}/100 ${x.day}. ${x.d.rec >= 75 ? 'Ton corps est prêt pour un gros effort.' : x.d.rec >= 55 ? 'Correct : une activité modérée est idéale.' : 'Ton corps demande du repos : journée douce.'}`,
        x => `Ta récupération (${x.d.rec}) combine ta HRV (${x.d.hrv} ms), ton cœur au repos (${x.d.hr} bpm) et ta nuit (${fh(x.d.sl)}).`,
        x => `${x.d.rec >= x.y.rec ? 'En hausse' : 'En baisse'} par rapport à la veille (${x.y.rec} → ${x.d.rec}). ${x.d.rec >= 70 ? 'Feu vert.' : 'Vas-y doucement.'}`],
      why: [x => x.d.rec >= 70 ? `Bonne nuit (${fh(x.d.sl)}) et HRV haute (${x.d.hrv} ms) : ton système nerveux est détendu, ton corps a récupéré.` : `Ta HRV (${x.d.hrv} ms) est plus basse que d’habitude, et ${x.d.sl < 7 ? 'ta nuit a été courte' : 'ton stress de la veille pèse encore'}. Le corps garde le frein à main.`],
      how: [() => 'Pour remonter : nuit régulière, hydratation, et une activité douce plutôt qu’intense. La respiration lente aide aussi la HRV.'],
      c: chip.rec, s: ['Je peux faire du sport ?', 'C’est quoi la HRV ?', 'Pourquoi ?'] },
    { id: 'hrv', day: 1, k: ['=hrv', 'variabilite'],
      a: [x => `Ta HRV est à ${x.d.hrv} ms, ${x.d.hrv >= x.av('hrv') ? 'au-dessus' : 'en dessous'} de ta moyenne (${Math.round(x.av('hrv'))} ms). Plus elle est haute, plus ton corps est reposé.`,
        () => 'La HRV, c’est la variation du temps entre deux battements. Un cœur qui varie beaucoup est un cœur détendu, prêt à s’adapter.',
        x => `HRV de ${x.d.hrv} ms. Ne la compare pas aux autres : elle est très personnelle. Ce qui compte, c’est ta tendance.`,
        () => 'La HRV baisse avec la fatigue, le stress, l’alcool ou un début de maladie. C’est un des meilleurs signaux d’alerte précoce.'],
      why: [x => x.d.hrv < x.av('hrv') ? 'Une HRV plus basse vient souvent d’un manque de sommeil, de stress, d’alcool ou d’un entraînement intense la veille.' : 'Ta HRV monte : bonne nuit et stress maîtrisé. Ton système nerveux de récupération a la main.'],
      how: [() => 'Pour faire monter ta HRV : sommeil régulier, respiration lente (6 respirations par minute), moins d’alcool, et du sport modéré.'],
      c: chip.hrv, s: ['Pourquoi elle varie ?', 'Comment l’améliorer ?'] },
    { id: 'rhr', day: 1, k: ['coeur', '=bpm', 'frequence cardiaque', 'pouls', 'cardiaque', '=fc', 'cardio'],
      a: [x => `Ton cœur au repos est à ${x.d.hr} bpm ${x.day}. ${x.d.hr <= 60 ? 'Très bon signe de forme.' : 'Dans la norme.'} Ta moyenne : ${Math.round(x.av('hr'))} bpm.`,
        x => `${x.d.hr} bpm au repos. ${x.d.hr > x.av('hr') + 3 ? 'Un peu plus haut que d’habitude : fatigue, stress ou début de rhume possibles.' : 'Stable, ton corps est bien reposé.'}`,
        () => 'Un cœur au repos bas signifie un cœur efficace : il pompe plus de sang à chaque battement. Le sport d’endurance le fait baisser avec le temps.'],
      c: chip.heart, s: ['Et ma HRV ?', 'Je peux faire du sport ?'] },
    { id: 'hrhigh', k: ['coeur bat vite', 'coeur qui bat', 'palpitation', 'tachycard', 'coeur s emballe'],
      a: [() => 'Un cœur qui s’accélère après un café, du stress ou un effort, c’est normal. S’il bat très vite au repos, de façon inhabituelle ou avec un malaise, appelle le 112 ou consulte un médecin.',
        () => 'Je ne peux pas poser de diagnostic. Si tu as des palpitations fréquentes, parles-en à un médecin. En attendant, essaie une respiration lente, je te la lance ?'],
      o: 'breath' },

    /* ===== sport ===== */
    { id: 'sport', day: 1, k: ['sport', 'seance', 'entrainer', 'entrainement', '=salle', '=gym', 'footing', 'jogging', 'courir', 'faire du', 'bouger aujourd'],
      a: [x => x.d.rec >= 70 ? `Feu vert ! Récupération à ${x.d.rec} : tu peux pousser l’intensité. Échauffe-toi bien 10 minutes. Je lance une séance ?` : `Ta récupération est à ${x.d.rec}. Préfère du yoga, de la marche rapide ou du vélo tranquille aujourd’hui.`,
        x => x.d.rec >= 70 ? 'Ton corps est prêt : c’est le jour pour du fractionné ou une séance de force.' : 'Séance douce conseillée : 30 minutes à allure où tu peux encore parler.',
        x => `Avec ${fh(x.d.sl)} de sommeil et ${x.d.rec}/100 de récupération, ${x.d.rec >= 60 ? 'une séance normale passe très bien.' : 'garde l’effort léger pour ne pas creuser la fatigue.'}`],
      why: [x => `Je regarde ta récupération (${x.d.rec}) : quand elle est basse, un effort intense fatigue plus qu’il ne fait progresser.`],
      o: 'sp', c: chip.rec, s: ['Oui, lance une séance', 'Quel sport choisir ?', 'Et les étirements ?'] },
    { id: 'run', k: ['course a pied', 'running', 'marathon', 'semi', 'fractionne', 'allure', '=km', 'conseil course', 'mieux courir'],
      a: [() => 'Pour progresser en course : 80 % de tes sorties en endurance facile (tu peux parler), 20 % en intensité.',
        () => 'Augmente ton volume de 10 % par semaine maximum, c’est la meilleure protection contre les blessures.',
        x => x.d.rec >= 70 ? 'Aujourd’hui, tu peux tenter du fractionné : 6 fois 1 minute rapide, 1 minute lente.' : 'Aujourd’hui, footing tranquille de 30 minutes, pas plus.'],
      o: 'sp' },
    { id: 'strength', k: ['musculation', 'muscu', 'pompes', 'abdos', 'squat', 'prendre du muscle', 'renforcement', 'gainage'],
      a: [() => 'Pour la force : 2 à 3 séances par semaine, en laissant 48 h entre deux séances sur les mêmes muscles.',
        x => x.d.rec >= 70 ? 'Bonne récupération : c’est le moment de charger un peu plus que la dernière fois.' : 'Récupération moyenne : garde tes charges habituelles, focus sur la technique.',
        () => 'Le muscle se construit pendant le sommeil profond. Une bonne nuit vaut autant qu’une bonne séance.'],
      o: 'sp' },
    { id: 'stretch', k: ['etirement', 'etirer', 'souplesse', 'mobilite', 'courbature', '=yoga'],
      a: [() => 'Après l’effort, 5 à 10 minutes d’étirements doux, sans forcer. Avant, préfère un échauffement dynamique.',
        () => 'Les courbatures passent en 2 à 3 jours. Bouge doucement, hydrate-toi et dors bien : c’est le meilleur remède.',
        () => 'Le yoga améliore la souplesse et fait baisser le stress. 15 minutes le soir, et ta HRV te le rendra.'] },
    { id: 'restday', k: ['jour de repos', 'jour off', 'pause sport', 'surentrainement', 'trop de sport', '=repos'],
      a: [x => x.d.rec < 55 ? `Oui, aujourd’hui c’est jour de repos. Récupération à ${x.d.rec} : ton corps en a besoin.` : 'Un ou deux jours de repos par semaine, c’est là que tu progresses vraiment.',
        () => 'Repos ne veut pas dire canapé : une marche, des étirements ou du vélo tranquille gardent le corps en mouvement.'],
      c: chip.rec },
    { id: 'motiv', k: ['motivation', 'motive', '=flemme', 'envie de rien', 'pas envie', 'paresse', 'procrastin'],
      a: [() => 'Règle des 5 minutes : commence juste 5 minutes. La plupart du temps, tu continueras.',
        x => `Tu en es à ${nf(x.d.st)} pas. ${x.left ? 'Une marche de ' + Math.ceil(x.left / 100) + ' minutes et l’objectif est atteint. Ça se fait !' : 'Objectif atteint, tu peux être fier(e) !'}`,
        () => 'Rejoins un défi entre amis dans Moi : un peu de compétition, c’est la meilleure motivation.',
        () => 'Pas besoin d’être motivé(e) tous les jours. Une routine fixe fait le travail à ta place.'] },
    { id: 'sports', k: ['quels sports', 'sports suivis', 'quel sport', 'sports disponibles', 'liste des sports', 'natation', '=velo', 'padel', 'quel sport choisir'],
      a: [() => `Orbe suit ${SPORTS.length} sports : course, vélo, natation, marche, randonnée, foot, basket, tennis, padel, yoga, musculation, boxe, danse… Lance une séance avec le bouton Orbe.`,
        x => x.d.rec >= 70 ? 'Aujourd’hui je te conseille un sport intense : course, HIIT ou foot.' : 'Aujourd’hui, choisis plutôt la marche, le yoga ou la natation tranquille.'],
      o: 'sp' },

    /* ===== activité ===== */
    { id: 'steps', day: 1, k: ['mes pas', 'de pas', 'les pas', 'la marche', 'une marche', 'marcher', '10000', '10 000', 'objectif de pas', 'combien de pas', 'nombre de pas'],
      a: [x => x.left ? `Tu en es à ${nf(x.d.st)} pas. Il t’en manque ${nf(x.left)} : environ ${Math.ceil(x.left / 100)} minutes de marche.` : `${nf(x.d.st)} pas : objectif des 10 000 atteint, bravo !`,
        x => `${nf(x.d.st)} pas ${x.day}, soit ${dec(x.A.km)} km. ${x.d.st > x.av('st') ? 'Plus que ta moyenne.' : 'Un peu sous ta moyenne de ' + nf(x.av('st')) + '.'}`,
        x => x.left ? 'Astuce : prends les escaliers et marche pendant tes appels. Ça monte vite !' : `Tu as dépassé ton objectif de ${nf(x.d.st - 10000)} pas. Belle journée active.`],
      c: chip.steps, s: ['Combien de calories ?', 'Et hier ?', 'Je peux faire du sport ?'] },
    { id: 'kcal', day: 1, k: ['calorie', '=kcal', 'brule', 'depense'],
      a: [x => `Tu as dépensé environ ${nf(x.A.kc)} kcal en activité ${x.day}, en plus de ce que ton corps brûle au repos.`,
        x => `${nf(x.A.kc)} kcal actives et ${x.A.min} minutes actives. Ton objectif : 500 kcal.`,
        () => 'Les calories affichées sont une estimation à partir de tes pas et de ton cœur. C’est une tendance utile, pas un chiffre exact.'],
      c: chip.kc },
    { id: 'sit', k: ['assis', 'sedentaire', 'toute la journee', 'devant l ordi', 'en cours toute', 'bouger plus'],
      a: [() => 'Lève-toi 2 minutes toutes les heures : c’est prouvé, ça change beaucoup pour le dos et l’énergie.',
        () => 'Rester assis longtemps ralentit la circulation. Active les alertes d’activité dans Moi, je te ferai signe.',
        x => `Tu as ${x.A.min} minutes actives ${x.day}. Vise 30 minutes, même en petits morceaux.`] },

    /* ===== stress, émotions ===== */
    { id: 'stress', day: 1, k: ['stress', 'pression', 'tendu', 'tension', '=calme', 'sous l eau', 'deborde'],
      a: [x => `Ton stress estimé est ${x.stress} (${x.d.sc}/100). ${x.d.sc >= 55 ? 'Une minute de respiration guidée peut le faire baisser. Je te la lance ?' : 'Tu gères bien, continue comme ça.'}`,
        x => `Stress ${x.stress} ${x.day}. Je le déduis de ton cœur et de ta HRV : un corps stressé a un cœur moins variable.`,
        () => 'Le stress n’est pas mauvais en soi : c’est quand il dure qu’il fatigue. Des pauses courtes et régulières font la différence.'],
      why: [x => `Ton cœur au repos (${x.d.hr} bpm) et ta HRV (${x.d.hrv} ms) montrent que ton système nerveux est ${x.d.sc >= 55 ? 'en alerte' : 'plutôt détendu'}. ${x.d.sl < 7 ? 'Le manque de sommeil amplifie le stress.' : ''}`],
      how: [() => 'Respiration 4-6 pendant une minute, une marche de 10 minutes dehors, et couper les notifications une heure. Trois armes simples.'],
      o: 'breath', c: chip.stress, s: ['Oui, lance la respiration', 'Pourquoi ?', 'Et mon sommeil ?'] },
    { id: 'breath', k: ['respir', 'souffle', 'coherence cardiaque', 'inspirer', 'expirer'],
      a: [() => 'Inspire 4 secondes par le nez, expire 6 secondes par la bouche, pendant une minute. Je te guide ?',
        () => 'La cohérence cardiaque, c’est 6 respirations par minute. Ça fait monter ta HRV en quelques minutes. On essaie ?',
        () => 'Respirer lentement active le frein naturel du cœur. Une minute suffit pour sentir la différence. Je lance l’exercice ?'],
      o: 'breath', s: ['Oui, vas-y', 'Pourquoi ça marche ?'] },
    { id: 'anx', k: ['anxi', 'angoiss', 'panique', 'inquiet', 'peur'],
      a: [() => 'Je suis là. Pose une main sur ton ventre et expire lentement, plus longtemps que tu inspires. Je te lance une respiration guidée ?',
        () => 'L’anxiété fait battre le cœur plus vite, c’est normal et ça passe. Concentre-toi sur 5 choses que tu vois autour de toi.',
        () => 'Si l’angoisse revient souvent ou t’empêche de vivre normalement, parles-en à un médecin ou un psychologue : c’est fréquent et ça se soigne.'],
      o: 'breath', s: ['Oui, lance la respiration'] },
    { id: 'medit', k: ['medit', 'pleine conscience', 'mindfulness', 'relax', 'se detendre', 'detente', 'zen'],
      a: [() => 'Commence petit : 3 minutes par jour, assis(e), attention sur la respiration. Quand l’esprit part, ramène-le, sans te juger.',
        () => 'La méditation régulière fait baisser le stress et améliore le sommeil. Ta HRV est un bon témoin de tes progrès.',
        () => 'Pour te détendre tout de suite : ma respiration guidée d’une minute. Je te la lance ?'],
      o: 'breath' },
    { id: 'exam', k: ['examen', 'partiel', 'revis', 'blocus', '=bac', 'interro', '=oral', 'presentation', 'expose', 'concours', 'etudier', 'etude'],
      a: [x => `En période d’examens, le sommeil est ton meilleur allié : il fixe ce que tu as appris. ${x.d.sl < 7 ? 'Cette nuit était courte, couche-toi tôt ce soir.' : 'Ta nuit était bonne, profites-en.'}`,
        () => 'Révise par blocs de 50 minutes, puis 10 minutes de pause en bougeant. Ton cerveau retient mieux.',
        () => 'Avant une présentation : 1 minute de respiration lente, épaules basses, et tu parleras plus calmement. Je te la lance ?',
        () => 'Évite la nuit blanche avant un examen : tu perds plus en mémoire qu’en temps gagné.'],
      o: 'breath', s: ['Comment être plus concentré(e) ?', 'Lance une respiration'] },
    { id: 'mood', k: ['moral', 'triste', 'deprim', 'humeur', 'pas bien', 'pas le moral', '=seul', 'seule', 'deprime', 'cafard'],
      a: [() => 'Merci de me le dire. Une marche dehors, même courte, et parler à quelqu’un de proche, ça aide vraiment.',
        x => `Les jours difficiles, le corps aussi le ressent : ${x.d.sl < 7 ? 'ta nuit a été courte, ça n’aide pas.' : 'ta nuit était correcte, c’est déjà une base.'} Prends soin de toi aujourd’hui.`,
        () => 'Si ça dure ou que ça devient trop lourd, parles-en à un médecin ou appelle une ligne d’écoute. Tu n’as pas à porter ça seul(e).'] },

    /* ===== énergie, concentration ===== */
    { id: 'energy', day: 1, k: ['energie', 'fatigu', 'creve', 'epuise', '=ko', 'coup de barre', 'somnolen', 'pas d energie', 'endormi'],
      a: [x => x.d.rec >= 70 && x.d.sl >= 7 ? 'Ton énergie devrait être au rendez-vous. Place les tâches difficiles ce matin et fais une pause toutes les 50 minutes.' : `Énergie plus fragile : ${x.d.sl < 7 ? 'ta nuit a été courte (' + fh(x.d.sl) + ')' : 'ta récupération est moyenne (' + x.d.rec + ')'}. Commence par les tâches simples, et une marche à midi.`,
        () => 'Le coup de barre d’après-midi est normal vers 14 h. Une marche de 10 minutes ou une sieste de 15 minutes, et c’est reparti.',
        () => 'Fatigue ? Vérifie trois choses : as-tu assez bu, assez dormi, et assez bougé ? Souvent c’est l’une des trois.'],
      why: [x => `Ta nuit (${fh(x.d.sl)}), ta récupération (${x.d.rec}) et ton stress (${x.stress}) expliquent ton niveau d’énergie. ${x.d.sl < 7 ? 'Le sommeil est le premier coupable aujourd’hui.' : 'Côté sommeil, tout va bien : regarde l’hydratation et le stress.'}`],
      c: chip.rec, s: ['Pourquoi ?', 'Et la sieste ?', 'Comment être plus concentré(e) ?'] },
    { id: 'focus', k: ['concentr', 'focus', 'attention', 'productiv', 'memoire', 'retenir'],
      a: [() => 'Méthode simple : 50 minutes de travail, téléphone dans une autre pièce, puis 10 minutes de pause en bougeant.',
        x => x.d.rec >= 70 ? 'Tu es bien récupéré(e) : profite de la matinée pour les tâches qui demandent le plus de concentration.' : 'Récupération moyenne : découpe le travail en petites tâches, ton cerveau suivra mieux.',
        () => 'Bois un grand verre d’eau : même une légère déshydratation fait baisser la concentration.',
        () => 'Le sommeil fixe la mémoire. Réviser le soir puis dormir, c’est plus efficace que réviser tard la nuit.'] },
    { id: 'morning', k: ['me lever', 'reveil difficile', 'lever le matin', '!du mal a me lever', 'le matin', 'reveil le matin'],
      a: [x => `Tu te réveilles en moyenne vers ${x.wake}. Garde cette heure même le week-end, et le réveil deviendra plus facile.`,
        () => 'Ouvre les rideaux tout de suite : la lumière coupe la mélatonine. Puis un grand verre d’eau avant le café.',
        () => 'Se réveiller en fin de cycle est plus facile : vise des nuits par multiples de 90 minutes (7 h 30, 9 h).'] },

    /* ===== nutrition ===== */
    { id: 'water', k: ['=eau', 'hydrat', 'boire', 'soif', 'litre', 'deshydrat'],
      a: [() => 'Vise environ 1,5 à 2 litres d’eau par jour, plus si tu fais du sport ou s’il fait chaud.',
        x => `Avec ${x.A.min} minutes actives ${x.day}, ajoute un demi-litre à ta journée habituelle.`,
        () => 'Astuce : une gourde toujours à portée de main et un verre à chaque repas. La soif arrive déjà un peu tard.'] },
    { id: 'food', k: ['manger', 'alimentation', 'repas', 'nutrition', 'proteine', 'regime', 'recette', 'petit dejeuner', 'dejeuner'],
      a: [() => 'Une assiette équilibrée : la moitié en légumes, un quart en protéines, un quart en féculents. Simple et efficace.',
        () => 'Les protéines aident la récupération musculaire : œufs, légumineuses, poisson, yaourt. Réparties sur la journée.',
        () => 'Je ne suis pas nutritionniste, mais une règle marche presque toujours : plus de produits simples, moins de produits transformés.'] },
    { id: 'presport', k: ['avant le sport', 'avant une seance', 'avant de courir', 'apres le sport', 'apres la seance', 'apres l effort', 'manger avant'],
      a: [() => 'Avant le sport : un repas 2 à 3 heures avant, ou une banane 30 minutes avant. Après : protéines et eau dans l’heure.',
        () => 'Après l’effort, bois bien et mange un peu de protéines et de glucides : c’est là que les muscles se reconstruisent.'] },
    { id: 'dinner', k: ['diner', 'souper', 'manger le soir', 'repas du soir', 'grignot', 'manger tard'],
      a: [() => 'Dîne au moins 2 heures avant de te coucher. Un repas lourd tard fait monter le cœur la nuit et réduit le sommeil profond.',
        () => 'Le soir, préfère un repas léger : légumes, poisson ou œufs, un peu de féculents. Ta nuit sera plus calme.'] },
    { id: 'sugar', k: ['sucre', 'chocolat', 'bonbon', 'fast food', 'malbouffe', 'gateau', 'soda'],
      a: [() => 'Pas d’interdit ! Le sucre en fin de repas pose moins de problèmes qu’en grignotage, qui provoque des coups de barre.',
        () => 'Un pic de sucre donne de l’énergie 30 minutes, puis la fatigue. Pour tenir, préfère un fruit et une poignée de noix.'] },

    /* ===== corps ===== */
    { id: 'temp', day: 1, k: ['temperature', '=temp', 'avoir chaud', 'avoir froid', 'temperature de la peau'],
      a: [x => { const dv = x.d.t - avgK('t', x.di, 30); return `Ta température de peau est ${Math.abs(dv) < .3 ? 'dans ta normale' : dv > 0 ? 'un peu au-dessus de ta normale' : 'un peu en dessous de ta normale'} (${dec(dv >= 0 ? dv : -dv, 2)} °C d’écart).`; },
        () => 'La bague mesure la peau du doigt pendant la nuit. Elle ne remplace pas un thermomètre, mais repère les écarts à ta propre moyenne.',
        () => 'Un écart de plus de 0,5 °C plusieurs nuits de suite peut signaler fatigue, début de rhume ou une phase du cycle.'],
      c: chip.temp },
    { id: 'sick', day: 1, k: ['fievre', 'malade', 'grippe', 'rhume', 'covid', '=virus', 'tousse', 'mal a la gorge'],
      a: [x => `Je ne peux pas dire si tu es malade, je ne suis pas médecin. Ce que je vois : température de peau ${Math.abs(x.d.t - avgK('t', x.di, 30)) < .3 ? 'normale' : 'un peu inhabituelle'}, cœur au repos ${x.d.hr} bpm. Si tu ne te sens pas bien, consulte.`,
        () => 'Quand on couve quelque chose, la HRV baisse et le cœur au repos monte souvent un jour avant les symptômes. Repos, eau, et un médecin si ça s’aggrave.'],
      c: chip.temp },
    { id: 'cycle', k: ['!cycle', '!regles', 'menstru', 'ovulation', 'fertile', 'syndrome premenstruel', '=spm'],
      a: [() => S.cycle ? `Tes prochaines règles sont estimées autour du ${nextP().toLocaleDateString('fr-BE', { day: 'numeric', month: 'long' })}. C’est une estimation, pas une méthode de contraception.` : 'Le suivi du cycle est désactivé. Tu peux l’activer dans Moi › Réglages : c’est privé et facultatif.',
        () => S.cycle ? `Tu es en ${cycPhase(cycDay())[0].toLowerCase()} (jour ${cycDay() + 1}). La température de peau monte légèrement après l’ovulation, c’est normal.` : 'Si tu actives le suivi du cycle, je tiendrai compte de ta phase dans mes conseils de sport et de sommeil.',
        () => 'Pendant la phase avant les règles, le sommeil est souvent plus léger et la récupération plus basse. Écoute ton corps, c’est normal.'] },
    { id: 'weight', k: ['poids', 'maigrir', 'perdre du poids', 'grossir', '=kilo', '=kg', '=imc', 'mincir'],
      a: [() => 'Orbe ne mesure pas le poids. Ce que je peux te dire : bien dormir et bouger régulièrement aident le corps à trouver son équilibre.',
        () => 'Le manque de sommeil augmente la faim, surtout pour le sucré. Une bonne nuit est un vrai allié.',
        () => 'Pour un objectif de poids, le mieux est d’en parler à un professionnel de santé. Moi, je t’aide sur le sommeil et l’activité.'] },

    /* ===== bague et appli ===== */
    { id: 'battery', k: ['batterie', 'autonomie', 'recharg', 'charger', '=charge'],
      a: [() => `Ta bague est à ${S.bat}${NB}%, soit environ ${dec(S.bat / 100 * 8.5)} jours d’autonomie. Le boîtier contient encore 3 charges.`,
        () => 'Une charge complète prend environ 80 minutes sur le boîtier. Le meilleur moment : pendant ta douche ou le petit-déjeuner.',
        () => S.bat < 25 ? 'Batterie faible : pose la bague sur son boîtier ce soir, sinon je perdrai ta nuit.' : 'Pas d’inquiétude, tu as de la marge. Je te préviendrai sous 20 %.'],
      c: chip.bat },
    { id: 'water2', k: ['etanche', 'douche', 'piscine', 'baignade', 'nager avec', 'sous l eau'],
      a: [() => 'Oui, la bague est étanche jusqu’à 50 mètres (5 ATM) : douche, piscine et mer sans problème.',
        () => 'Tu peux nager avec ! Évite seulement le sauna et les produits chimiques forts.'] },
    { id: 'size', k: ['taille', 'trop grande', 'trop petite', 'quel doigt', 'quelle main', 'serre', 'porter la bague'],
      a: [() => `Tu portes la taille ${S.size} à la main ${S.hand == 'G' ? 'gauche' : 'droite'}. L’index ou le majeur donnent les mesures les plus précises.`,
        () => 'La bague doit être ajustée sans serrer : elle peut tourner un peu, mais ne doit pas glisser. Les capteurs sont à l’intérieur, côté paume.',
        () => 'Le doigt gonfle un peu le soir et quand il fait chaud : c’est normal. En cas de doute, prends la plus grande des deux tailles.'] },
    { id: 'sync', k: ['synchro', 'synchronis', 'bluetooth', 'connect', 'appair', '=bt'],
      a: [() => S.con == 1 ? `Ta bague est connectée. Dernière synchro il y a ${ago()}. Je lance une synchronisation ?` : 'Ta bague est déconnectée. Active le Bluetooth dans le panneau de la bague, en haut à droite.',
        () => 'La bague garde jusqu’à 7 jours de données en mémoire : même sans téléphone, rien n’est perdu.',
        () => 'Pour synchroniser, tire l’écran Aujourd’hui vers le bas, ou utilise le bouton Orbe › Synchro.'],
      o: 'sync' },
    { id: 'acc', k: ['precis', 'fiable', 'exact', 'capteur', 'comment ca marche', 'comment mesure', 'comment tu sais', 'comment tu mesure', 'comment la bague'],
      a: [() => 'La bague mesure ton cœur par la lumière (capteur optique), ta température de peau et tes mouvements. Le doigt est un excellent endroit : les vaisseaux sont proches de la peau.',
        () => 'Les mesures de nuit sont les plus précises car tu bouges peu. Les phases de sommeil restent des estimations, très proches de celles d’un labo pour la durée.',
        () => 'Orbe est un outil de bien-être, pas un appareil médical. Il est excellent pour suivre tes tendances, pas pour poser un diagnostic.'] },
    { id: 'privacy', k: ['donnees', 'vie privee', 'confidential', 'securite', 'partag', 'rgpd', 'cloud', 'qui voit'],
      a: [() => 'Tes données restent sur ton téléphone. Rien n’est envoyé sur internet dans cette démo, et je réfléchis en local.',
        () => 'Tu peux exporter ou effacer tes données à tout moment dans Moi › Réglages. Elles sont à toi.',
        () => 'Le suivi du cycle est facultatif et ne quitte jamais ton téléphone.'] },
    { id: 'price', k: ['prix', 'combien coute', 'coute', 'abonnement', 'acheter', 'boutique', 'euros', 'tarif'],
      a: [() => `Le pack de départ (bague, coque et boîtier) est à ${eur(79)}, sans abonnement. Les coques sont à ${eur(SHELL_PRICE)}.`,
        () => 'Pas d’abonnement : toutes les fonctions, coach compris, sont incluses. La boutique est dans l’onglet Style.'] },
    { id: 'shells', k: ['coque', 'couleur', 'personnalis', 'atelier', 'design'],
      a: [() => `Tu portes la coque ${SHELLS[S.shell][0]}. Il en existe ${SHELLS.length} couleurs, à changer en quelques secondes. Regarde l’onglet Style !`,
        () => 'Dans l’Atelier (onglet Style), tu peux dessiner ta propre bague : largeur, finition, texture, accent. Fais-la tourner du doigt en 3D.'] },
    { id: 'fw', k: ['mise a jour', 'firmware', 'version', 'logiciel'],
      a: [() => `Ta bague est en version ${S.fw}. Tu peux vérifier les mises à jour dans le panneau de la bague.`,
        () => 'Les mises à jour améliorent la précision du sommeil et l’autonomie. Elles s’installent en 2 minutes, bague près du téléphone.'] },
    { id: 'lost', k: ['perdu', 'trouver ma bague', 'ou est ma bague', 'retrouver', 'egare'],
      a: [() => 'Ouvre le panneau de la bague et touche « Trouver » : elle vibrera pour que tu la repères.',
        () => 'Pas de panique ! La fonction Trouver fait vibrer la bague. Elle garde aussi tes données en mémoire.'] },
    { id: 'score', k: ['score', 'comment est calcule', 'calcul de', 'la note', 'sur 100', 'pourcentage'],
      a: [x => `Ta forme (${x.s.well}/100) combine sommeil (${x.s.sleep}), récupération (${x.s.rec}), activité (${x.s.act}) et sérénité (${x.s.calm}).`,
        () => 'Le sommeil et la récupération comptent chacun pour 30 %, l’activité et le calme pour 20 %. Un bon score, c’est un équilibre.'],
      c: chip.well },
    { id: 'week', k: ['semaine', 'bilan', 'tendance', 'progres', 'evolution', 'ce mois', 'statistique', 'resume'],
      a: [x => `Cette semaine : ${fh(x.wk.sl)} de sommeil en moyenne (${x.wk.sl >= x.wk.slP ? 'en hausse' : 'en baisse'}), ${nf(x.wk.st)} pas au total, forme moyenne ${Math.round(x.wk.wl)}/100.`,
        x => `Ta HRV moyenne est passée de ${Math.round(x.wk.hrvP)} à ${Math.round(x.wk.hrv)} ms d’une semaine à l’autre. ${x.wk.hrv >= x.wk.hrvP ? 'Tu récupères de mieux en mieux.' : 'Un peu de fatigue accumulée.'}`,
        () => 'Ton bilan complet est dans l’onglet Bilan : tes découvertes, tes records et tes tendances sur 30 jours.'],
      s: ['Mes records ?', 'Comment j’ai dormi ?'] },
    { id: 'cmp', k: ['par rapport a hier', 'vs hier', 'compar', 'mieux qu hier', 'que hier'],
      a: [x => `Par rapport à hier : forme ${x.s.well} contre ${scores(x.y).well}, sommeil ${fh(x.d.sl)} contre ${fh(x.y.sl)}, ${nf(x.d.st)} pas contre ${nf(x.y.st)}.`] },
    { id: 'records', k: ['record', 'meilleur', 'badge', 'trophee', '=niveau', '=xp', 'points'],
      a: [() => { const r = records(); return `Tes records : ${r[0].l.toLowerCase()} ${r[0].v}, ${r[1].l.toLowerCase()} ${r[1].v}, ${r[2].l.toLowerCase()} ${r[2].v}.`; },
        () => `Tu as ${nf(S.xp)} points, niveau ${Math.floor(S.xp / 300) + 1}. Chaque séance et chaque défi t’en rapportent.`] },
    { id: 'friends', k: ['defi', '=ami', 'amis', 'classement', 'competition'],
      a: [() => 'Les défis entre amis sont dans l’onglet Moi : pas de la semaine, meilleure nuit… Rejoins-en un pour te motiver.',
        () => `Tu participes à ${Object.values(S.join).filter(Boolean).length} défi(s). Regarde ton classement dans Moi !`] },
    { id: 'notif', k: ['notif', 'rappel', 'alerte'],
      a: [() => 'Tu peux régler tes rappels dans Moi › Réglages : rappel de coucher, alertes d’activité et conseils du coach.',
        () => 'Je t’envoie un résumé chaque matin quand ta nuit est analysée, et une alerte si ta batterie descend sous 20 %.'] }
  ];

  /* ---------- garde-fous ---------- */
  const CRISIS = ['suicid', 'me tuer', 'en finir', 'me faire du mal', 'scarif', 'plus envie de vivre', 'envie de mourir', 'veux mourir', 'me suicider'];
  const URGENT = ['douleur poitrine', 'mal a la poitrine', 'douleur dans la poitrine', 'evanoui', '=malaise', '=avc', 'crise cardiaque', 'arret cardiaque', 'respire plus', 'ne respire', 'arrive plus a respirer', 'paralys', 'urgence'];
  const MED = ['medicament', 'traitement', 'diagnostic', 'maladie', 'cancer', 'diabete', 'tension arterielle', 'hypertension', 'arythmie', 'ordonnance', 'enceinte', 'grossesse', 'symptome', 'migraine', 'blessure', 'entorse', 'fracture', 'mal a', 'douleur', 'pilule', 'antibio', 'vaccin', 'allergie'];
  const OFF = [
    ['les maths', ['equation', '=math', 'maths', 'mathemat', 'derivee', 'integrale', 'combien font', 'racine carre', 'pythagore', 'theoreme', 'calcule moi', 'fois 2']],
    ['la programmation', ['programm', 'python', 'javascript', '=html', '=css', '=java', 'coder', 'algorithme', 'ordinateur']],
    ['la politique', ['politique', 'election', 'president', 'gouvernement', 'ministre', '=vote', 'parti politique', 'guerre']],
    ['l’actualité', ['actualite', '=actu', 'les infos', 'journal', '=news', 'qu est ce qui se passe dans le monde']],
    ['la météo', ['meteo', 'pleuvoir', 'pluie', 'neige', 'temps qu il fait', 'temps demain', 'quel temps', 'fera t il', 'il fait beau', 'va faire beau']],
    ['les résultats sportifs', ['match', 'qui a gagne', 'ligue', 'champions league', 'coupe du monde', 'mercato', 'classement de la']],
    ['l’argent et la finance', ['argent', 'bourse', 'crypto', 'bitcoin', 'investir', 'banque', 'impot', 'salaire', 'credit']],
    ['la culture générale', ['capitale', 'qui a invente', 'qui est le', 'qui est la', 'quand a eu lieu', 'population', 'habitants', 'geographie', 'histoire de france', 'combien de pays']],
    ['la rédaction et la traduction', ['redige', 'redaction', 'ecris moi', 'dissertation', 'resume moi', 'traduis', 'traduction', 'en anglais', 'lettre de motivation', 'poeme', 'devoir']],
    ['le divertissement', ['film', 'chanson', 'chanteur', 'acteur', 'rappeur', 'musique', 'serie a regarder', 'netflix', 'anime']],
    ['les jeux vidéo', ['jeu video', 'jeux video', 'fortnite', 'minecraft', 'console', 'gaming', 'playstation']],
    ['les histoires de cœur', ['amour', 'copain', 'copine', 'crush', 'rupture', 'celibat', 'drague', 'rencard', 'relation amoureuse']],
    ['la cuisine', ['cuisiner', 'cuisson', 'four', 'ingredient']],
    ['les animaux', ['chien', '=chat', 'animal', 'animaux']],
    ['les voyages', ['vacances', 'hotel', 'billet d avion', 'destination']]
  ];
  const OFF_A = [
    (t, g) => `Je ne suis pas entraîné sur ${t} : je ne connais que ton corps et ta bague Orbe. ${g}`,
    (t, g) => `${t[0].toUpperCase() + t.slice(1)}, ce n’est pas mon domaine, je préfère ne pas inventer. ${g}`,
    (t, g) => `Là, tu me parles de ${t}, et je n’ai rien appris là-dessus. Je suis un coach bien-être, pas une encyclopédie. ${g}`,
    (t, g) => `Désolé, je n’ai rien appris sur ${t}. Par contre, sur ton sommeil ou ton énergie, je suis imbattable. ${g}`
  ];
  const UNK_A = [
    g => `Je n’ai pas été entraîné pour répondre à ça. Mon terrain, c’est ton sommeil, ta récupération, ton activité, ton stress et ta bague. ${g}`,
    g => `Hmm, je ne connais pas la réponse, et je préfère ne pas inventer. ${g}`,
    g => `Ça dépasse ce que j’ai appris. Je suis fait pour tes données Orbe. ${g}`,
    g => `Je ne suis pas sûr de comprendre ce que tu cherches. Je peux t’aider sur ton corps et ta bague. ${g}`,
    g => `Cette question sort de mon entraînement. ${g}`
  ];
  const IDEAS = ['Essaie : « Comment j’ai dormi ? »', 'Tu peux me demander si tu peux faire du sport aujourd’hui.', 'Demande-moi : « Pourquoi je suis fatigué(e) ? »', 'Par exemple : « Combien de pas il me manque ? »', 'Essaie : « Comment baisser mon stress ? »', 'Tu peux me demander ce que veut dire ta HRV.', 'Demande-moi l’autonomie de ta bague.'];
  const GIB_A = [() => 'Je n’ai pas compris, tu peux reformuler ?', () => 'Oups, je n’arrive pas à lire ça. Tu peux reformuler en une phrase ?', () => 'Je n’ai pas saisi. Essaie une question simple, comme « Comment j’ai dormi ? »'];

  /* ---------- reconnaissance ---------- */
  const kwHit = (k, txt, toks) => {
    if (k[0] == '!') k = k.slice(1);
    if (k[0] == '=') return toks.includes(k.slice(1));
    if (k.includes(' ')) return (' ' + txt + ' ').includes(' ' + k);
    return toks.some(t => t.startsWith(k));
  };
  const scoreOf = (ks, txt, toks) => ks.reduce((n, k) => n + (kwHit(k, txt, toks) ? (k[0] == '!' ? 3 : k.includes(' ') ? 2 : 1) : 0), 0);
  const gibberish = (txt, toks) => {
    if (!toks.length) return true;
    const words = toks.filter(t => /[a-z]/.test(t));
    if (!words.length) return !/\d/.test(txt);
    const bad = words.filter(t => !/[aeiouy]/.test(t) && t.length > 2 || /[bcdfghjklmnpqrstvwxz]{5,}/.test(t) || /(.)\1{3,}/.test(t));
    return bad.length / words.length > .5;
  };

  /* mémoire de la conversation */
  const M = { last: null, di: 29, offer: null, used: {}, recent: [] };
  function choose(key, list, x) {
    const u = M.used[key] || (M.used[key] = []);
    let opts = list.map((f, i) => i).filter(i => !u.includes(i));
    if (!opts.length) { u.length = 0; opts = list.map((f, i) => i); }
    for (let tries = 0; tries < 4; tries++) {
      const i = P(opts), t = list[i](x);
      if (!M.recent.includes(t) || opts.length == 1) { u.push(i); M.recent.push(t); if (M.recent.length > 8) M.recent.shift(); return t; }
      opts = opts.filter(j => j != i); if (!opts.length) break;
    }
    const i = P(list.map((f, j) => j)); u.push(i); return list[i](x);
  }
  const sugg = () => { const a = IDEAS.filter(s => !M.recent.includes(s)); const s = P(a.length ? a : IDEAS); M.recent.push(s); return s; };
  const out = (intent, t, x, extra = {}) => {
    /* une action n'est proposée (et acceptable par « oui ») que si la réponse la propose vraiment */
    M.last = intent ? intent.id : M.last; M.offer = intent && intent.o && /(je te la lance|je lance|on essaie|je te guide|je te propose|lance une)/i.test(t) ? intent.o : null;
    return Object.assign({ t, c: intent && intent.c && x ? intent.c(x) : null, s: intent && intent.s ? intent.s : null }, extra);
  };
  const byId = id => I.find(i => i.id == id);

  function reply(q) {
    const raw = String(q).trim(), txt = norm(raw), toks = txt.split(' ').filter(Boolean);

    /* 1. urgences : toujours en premier, sans détour */
    if (CRISIS.some(k => kwHit(k, txt, toks))) { M.offer = null; return { t: 'Ce que tu ressens compte, et tu n’as pas à rester seul(e) avec ça. Appelle maintenant le 1813 (Centre de Prévention du Suicide, Belgique, 24 h/24) ou le 3114 en France. En cas de danger immédiat, appelle le 112. Parle aussi à quelqu’un de confiance près de toi.', c: { d: 'd-heart', i: 'phone', v: '1813 · 3114', l: 'Écoute gratuite, 24 h/24' }, s: ['Lance une respiration'] }; }
    if (URGENT.some(k => kwHit(k, txt, toks))) { M.offer = null; return { t: 'Ça peut être une urgence : appelle le 112 tout de suite, ou demande à quelqu’un de le faire. Je suis un coach bien-être, pas un service médical, et je ne peux pas évaluer ce qui se passe.', c: { d: 'd-heart', i: 'phone', v: '112', l: 'Urgences, appel gratuit' } }; }

    /* 2. prénom */
    const nm = raw.match(/(?:je m['’ ]?appelle|mon pr[ée]nom (?:est|c['’]est))\s+([A-Za-zÀ-ÿ-]{2,20})/i);
    if (nm) { S.name = nm[1][0].toUpperCase() + nm[1].slice(1).toLowerCase(); save(); return { t: `Enchanté, ${S.name} ! Je retiens ton prénom. Comment je peux t’aider aujourd’hui ?`, s: ['Comment j’ai dormi ?', 'Je peux faire du sport ?'] }; }

    if (gibberish(txt, toks)) return { t: P(GIB_A)() + ' ' + sugg() };

    /* 3. relances courtes : oui / non / pourquoi / comment / et hier / encore */
    const short = toks.length <= 5, lastI = M.last && byId(M.last);
    if (short && M.offer && /^(oui|ouais|ouai|yes|vas y|go|ok|okay|d accord|dac|lance|carrement|volontiers|je veux bien|avec plaisir|allez)\b/.test(txt)) {
      const o = M.offer; M.offer = null; M.last = null;
      return { t: { breath: 'C’est parti, installe-toi confortablement…', sp: 'Super ! Choisis ton sport, le chrono démarre aussitôt.', sync: 'Je synchronise ta bague…' }[o], go: o };
    }
    if (short && /^(non|nan|pas maintenant|plus tard|bof|non merci)\b/.test(txt)) { M.offer = null; return { t: P(['Pas de souci. Je reste là si tu changes d’avis.', 'D’accord ! Autre chose ?', 'Ok, une autre fois. Une autre question ?']) }; }

    let best = null, bs = 0;
    for (const it of I) { const n = scoreOf(it.k, txt, toks); if (n > bs) { bs = n; best = it; } }
    const medN = scoreOf(MED, txt, toks);

    if (lastI && (!best || best.small && bs < 2) && short) {
      const x = X(/\bhier\b/.test(txt) ? 28 : 29);
      if (/\bhier\b/.test(txt) && lastI.day) return out(lastI, 'Hier : ' + choose(lastI.id + 'h', lastI.a, x), x);
      if (/^(pourquoi|pk|pq|comment ca se fait|c est grave|c est normal|ah bon|vraiment)\b/.test(txt)) return out(lastI, choose(lastI.id + 'w', lastI.why || lastI.a, x), x);
      if (/^(comment|que faire|quoi faire|des conseils|un conseil|une astuce|astuce|t as une idee|je fais comment|et donc)\b/.test(txt)) return out(lastI, choose(lastI.id + 'c', lastI.how || lastI.a, x), x);
      if (/^(encore|autre|et sinon|d autres|un autre|une autre|plus d info|dis m en plus|developpe|explique|et alors|et apres|ensuite)\b/.test(txt)) return out(lastI, choose(lastI.id, lastI.a, x), x);
    }
    if (/^(ok|okay|d accord|dac|cool|top|super|parfait|genial|nickel|ca marche|compris|ah|ah ok|oki|ok merci|tres bien|bien|pas grave|c est pas grave|tant pis|d accord merci|je vois)$/.test(txt)) return { t: P(['Top ! Autre chose ?', 'Parfait. Je suis là si besoin.', 'Super ! Pense à bouger un peu aujourd’hui.', 'Ça marche !']) };

    /* 4. santé : je ne suis pas médecin (sauf si un sujet bien-être est clairement plus fort) */
    if (medN && (!best || medN >= bs)) {
      const x = X();
      return out(null, P([`Je ne suis pas médecin et je ne peux pas te dire ce qu’il en est. Pour ça, consulte un professionnel de santé. Ce que je peux t’apporter : ton sommeil (${fh(x.d.sl)}) et ta récupération (${x.d.rec}/100), utiles à montrer à ton médecin.`,
        'Pour une question de santé, le bon interlocuteur est un médecin ou un pharmacien. Orbe est un outil de bien-être, pas un dispositif médical. Je peux par contre t’aider à mieux dormir et récupérer.',
        'Je préfère ne pas donner d’avis médical, je n’ai pas été entraîné pour ça. Si la douleur ou le symptôme persiste, consulte. En cas d’urgence : 112.']), x, { c: { d: 'd-heart', i: 'shield', v: 'Pas un avis médical', l: 'Parle-en à un professionnel' } });
    }

    /* 5. un sujet bien-être reconnu */
    if (best) { const x = X(/\bhier\b/.test(txt) && best.day ? 28 : 29); const t = choose(best.id, best.a, x); return out(best, x.di == 28 ? 'Hier : ' + t : t, x); }

    /* 6. hors entraînement : refus qui nomme le sujet, jamais un résumé répété */
    let off = null, os = 0; for (const o of OFF) { const n = scoreOf(o[1], txt, toks); if (n > os) { os = n; off = o; } }
    M.last = null; M.offer = null;
    if (off) return { t: choose('off', OFF_A.map(f => () => f(off[0], sugg())), null), s: ['Comment j’ai dormi ?', 'Je peux faire du sport ?', 'Que sais-tu faire ?'] };
    return { t: choose('unk', UNK_A.map(f => () => f(sugg())), null), s: ['Que sais-tu faire ?', 'Comment j’ai dormi ?', 'Et mon stress ?'] };
  }

  /* compte des réponses écrites (pour info) */
  const count = () => I.reduce((n, i) => n + i.a.length + (i.why || []).length + (i.how || []).length, 0) + OFF.length * OFF_A.length + UNK_A.length + GIB_A.length + 12;
  return { reply, count, reset: () => { M.last = null; M.offer = null; } };
})();
