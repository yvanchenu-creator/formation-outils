/* =====================================================================
   LOGIQUE DU JEU « DÉMONTAGE DANS L'ORDRE »
   3 modes : « Touchez dans l'ordre » (par défaut), « Pas à pas »
   (3 cartes, 3 vies) et « Remettre dans l'ordre » (glisser-déposer).
   Niveaux, chrono, score, combo, intrus, duel en 2 équipes, indices,
   confettis, fin de partie, mode correction et fiches formateur.
   Les séquences sont dans sequences.js (ne rien changer ici pour
   modifier le contenu).
   ===================================================================== */

(function () {
  const { melanger, echapper, stockage, Chrono, sons, htmlRegles } = window.Commun;
  const $ = (id) => document.getElementById(id);

  const POINTS_SEQUENCE = 100;   // points max pour l'ordre (au prorata des étapes justes)
  const BONUS_TEMPS_MAX = 50;    // bonus si séquence parfaite, selon le temps restant
  const BONUS_COMBO = 20;        // par séquence parfaite enchaînée

  let partie = null;
  let chrono = null;
  let correction = null;
  let modeJeu = "touche";

  /* ---------------- Préparation d'une séquence ---------------- */
  /* Transforme une séquence du fichier de données en cartes de jeu.
     Chaque étape reçoit un "rang" : deux étapes interchangeables ont
     le même rang. Les intrus n'ont pas de rang. */
  function preparer(seq) {
    const cartes = [];
    let rang = 0;
    seq.etapes.forEach((e, i) => {
      if (!(i > 0 && e.interchangeableAvecPrecedente)) rang = i;
      cartes.push({ id: "e" + i, texte: e.texte, vrai: true, rang, etape: e });
    });
    cartes.forEach(c => { c.places = cartes.filter(d => d.rang === c.rang).map(d => Number(d.id.slice(1)) + 1); });
    (seq.intrus || []).forEach((x, i) => cartes.push({ id: "x" + i, texte: x.texte, vrai: false, rang: null, etape: x }));
    return cartes;
  }

  /* Mélange en évitant de tomber (par hasard) sur le bon ordre */
  function melangerCartes(cartes) {
    for (let essai = 0; essai < 20; essai++) {
      const m = melanger(cartes);
      if (!evaluer(m, new Set(), cartes).parfait) return m;
    }
    return melanger(cartes);
  }

  /* Calcule ce qui est juste.
     ordre   : cartes dans l'ordre choisi (y compris celles écartées)
     ecartes : Set des id écartés comme intrus
     Retour  : { parJuste: Map id -> bool, bons, total, parfait } */
  function evaluer(ordre, ecartes, toutes) {
    const parJuste = new Map();
    const placees = ordre.filter(c => !ecartes.has(c.id));
    const vraies = placees.filter(c => c.vrai);
    const rangsAttendus = vraies.map(c => c.rang).sort((a, b) => a - b);
    vraies.forEach((c, p) => parJuste.set(c.id, c.rang === rangsAttendus[p]));
    (toutes || ordre).forEach(c => {
      if (!c.vrai) parJuste.set(c.id, ecartes.has(c.id));     // intrus : juste s'il est écarté
      else if (ecartes.has(c.id)) parJuste.set(c.id, false);  // vraie étape écartée à tort
    });
    const total = (toutes || ordre).length;
    const bons = [...parJuste.values()].filter(Boolean).length;
    return { parJuste, bons, total, parfait: bons === total };
  }

  /* ---------------- Navigation entre écrans ---------------- */
  function afficher(ecran) {
    ["ecran-accueil", "ecran-jeu", "ecran-fin", "ecran-correction"].forEach(id => $(id).classList.toggle("cache", id !== ecran));
    window.scrollTo({ top: 0 });
  }

  /* ---------------- Accueil ---------------- */
  function initAccueil() {
    const liste = $("liste-niveaux");
    const niveaux = window.NIVEAUX.slice();
    niveaux.push({ num: 0, nom: "Parcours complet", desc: "Toutes les séquences, du débutant à l'expert." });
    liste.innerHTML = niveaux.map(n => {
      const nb = window.SEQUENCES.filter(s => n.num === 0 || s.niveau === n.num).length;
      const record = stockage.lire("demontage.record." + n.num, null);
      return `<button class="niveau-carte" type="button" data-niveau="${n.num}">
        <span class="nom">${n.num ? "Niveau " + n.num + " · " : "★ "}${echapper(n.nom)}</span>
        <span class="desc">${echapper(n.desc)}</span>
        <span class="desc" style="display:block;margin-top:6px">${nb} séquence${nb > 1 ? "s" : ""}${record !== null ? " · record : " + record + " pts" : ""}</span>
      </button>`;
    }).join("");
    liste.querySelectorAll("[data-niveau]").forEach(b => b.addEventListener("click", () => demarrer(Number(b.dataset.niveau))));
    $("accueil-regles").innerHTML = htmlRegles();
    $("accueil-leviers").innerHTML = window.CONTENU.leviers.map(l => `<li>${echapper(l)}</li>`).join("");
  }

  /* ---------------- Démarrage d'une partie ---------------- */
  function demarrer(niveau) {
    let seqs = window.SEQUENCES.filter(s => niveau === 0 || s.niveau === niveau);
    if ($("opt-melange").checked) seqs = [1, 2, 3].flatMap(n => melanger(seqs.filter(s => s.niveau === n)));
    partie = {
      niveau, seqs, index: 0, score: 0, combo: 0, comboMax: 0,
      avecChrono: $("opt-chrono").checked,
      mode: modeJeu,
      equipes: $("opt-equipes").checked,
      scoresEq: { A: 0, B: 0 },
      jokers: 3,
      resultats: [] // { seq, cartes, ordre, ecartes, eval, points, tempsEcoule }
    };
    $("hud-bloc-chrono").classList.toggle("cache", !partie.avecChrono);
    $("chrono-barre").classList.toggle("cache", !partie.avecChrono);
    afficher("ecran-jeu");
    afficherSequence();
  }

  function dureeChrono(seq) {
    const n = window.NIVEAUX.find(x => x.num === seq.niveau);
    return n ? n.chrono : 120;
  }

  /* ---------------- Rendu d'une carte d'étape ---------------- */
  function htmlCarte(c, num, options) {
    const o = options || {};
    let etat = "";
    let note = "";
    if (o.juste !== undefined) {
      etat = o.juste ? " bonne" : " mauvaise";
      if (!o.juste) {
        if (!c.vrai) note = "Intrus !";
        else if (o.ecartee) note = "Pas un intrus · place n°" + c.places.join(" ou ");
        else note = "→ place n°" + c.places.join(" ou ");
      }
    }
    const boutons = o.verrou ? "" : o.ecartee
      ? `<button class="btn-mini" type="button" data-action="remettre" title="Remettre dans la liste" aria-label="Remettre dans la liste">↩</button>`
      : `<button class="btn-mini" type="button" data-action="monter" title="Monter" aria-label="Monter">▲</button>
         <button class="btn-mini" type="button" data-action="descendre" title="Descendre" aria-label="Descendre">▼</button>
         ${o.avecIntrus ? `<button class="btn-mini btn-ecarter" type="button" data-action="ecarter" title="Écarter : ce n'est pas une étape à faire" aria-label="Écarter comme intrus">✖</button>` : ""}`;
    return `<li class="etape-carte${etat}${o.verrou ? " verrou" : ""}" data-id="${c.id}">
      ${o.verrou || o.ecartee ? "" : '<span class="poignee" aria-hidden="true" title="Glisser">⠿</span>'}
      <span class="num">${o.ecartee ? "✖" : num}</span>
      <span class="texte">${echapper(c.texte)}${note ? `<span class="note-carte">${note}</span>` : ""}</span>
      <span class="ctrl">${boutons}</span>
    </li>`;
  }

  /* ---------------- Séquence en cours ---------------- */
  function afficherSequence() {
    const seq = partie.seqs[partie.index];
    $("hud-question").textContent = (partie.index + 1) + "/" + partie.seqs.length;
    majHud();

    if (partie.mode === "pas") {
      construirePas(seq);
    } else if (partie.mode === "touche") {
      construireTouche(seq);
    } else {
    const cartes = preparer(seq);
    partie.courant = { seq, cartes, ordre: melangerCartes(cartes), ecartes: new Set(), valide: false, penalite: 0 };

    const avecIntrus = (seq.intrus || []).length > 0;
    $("zone-sequence").innerHTML = `
      <div class="pop">
        ${enteteSeq(seq, avecIntrus ? `<span class="badge badge-alerte">✖ ${seq.intrus.length} intrus à écarter</span>` : "")}
        <h2>${echapper(seq.titre)}</h2>
        <p class="doux">${echapper(seq.consigne)}</p>
        <ol class="liste-etapes" id="liste-etapes"></ol>
        <div id="zone-ecartes" class="cache">
          <div class="carte-titre espace-haut">Écartés (intrus)</div>
          <ol class="liste-etapes ecartes" id="liste-ecartes"></ol>
        </div>
        <div class="ligne-boutons" id="ligne-valider">
          <button class="btn btn-primaire btn-grand" id="btn-valider" type="button">✔ Valider mon ordre</button>
        </div>
        <div class="ligne-boutons" id="zone-joker">${htmlJoker()}</div>
        <div class="retour" id="retour"></div>
      </div>`;
    rendreListe();
    $("btn-valider").addEventListener("click", () => valider(false));
    }

    if (chrono) chrono.arreter();
    if (partie.avecChrono) {
      const duree = dureeChrono(seq);
      let dernierEntier = duree;
      chrono = Chrono(duree, (restant, total) => {
        $("hud-chrono").textContent = Math.ceil(restant);
        const ratio = restant / total;
        const barre = $("chrono-barre");
        barre.firstElementChild.style.width = (ratio * 100) + "%";
        barre.classList.toggle("moyen", ratio <= 0.5 && ratio > 0.2);
        barre.classList.toggle("urgent", ratio <= 0.2);
        const entier = Math.ceil(restant);
        if (entier !== dernierEntier && entier <= 5 && entier > 0) sons.tic();
        dernierEntier = entier;
      }, () => (partie.courant && partie.courant.pas ? finPas(true) : partie.courant && partie.courant.touche ? finTouche(true) : valider(true)));
      $("hud-chrono").textContent = duree;
      $("chrono-barre").firstElementChild.style.width = "100%";
      $("chrono-barre").classList.remove("moyen", "urgent");
      chrono.demarrer();
    } else {
      chrono = null;
    }
  }

  function rendreListe(resultat) {
    const c = partie.courant;
    const avecIntrus = (c.seq.intrus || []).length > 0;
    const verrou = c.valide;
    const dansListe = c.ordre.filter(x => !c.ecartes.has(x.id));
    const ecartees = c.ordre.filter(x => c.ecartes.has(x.id));
    $("liste-etapes").innerHTML = dansListe.map((x, i) => htmlCarte(x, i + 1, {
      avecIntrus, verrou, juste: resultat ? resultat.parJuste.get(x.id) : undefined
    })).join("");
    $("liste-ecartes").innerHTML = ecartees.map(x => htmlCarte(x, 0, {
      ecartee: true, verrou, juste: resultat ? resultat.parJuste.get(x.id) : undefined
    })).join("");
    $("zone-ecartes").classList.toggle("cache", ecartees.length === 0);
  }

  /* Ordre actuel lu depuis la page (après un glisser-déposer) */
  function lireOrdreDepuisPage() {
    const c = partie.courant;
    const parId = new Map(c.cartes.map(x => [x.id, x]));
    const ids = [...document.querySelectorAll("#liste-etapes .etape-carte, #liste-ecartes .etape-carte")].map(li => li.dataset.id);
    c.ordre = ids.map(id => parId.get(id));
  }

  function renumeroter() {
    document.querySelectorAll("#liste-etapes .etape-carte .num").forEach((n, i) => { n.textContent = i + 1; });
  }

  /* Boutons ▲ ▼ ✖ ↩ sur les cartes */
  function actionCarte(e) {
    const bouton = e.target.closest("[data-action]");
    if (!bouton || !partie || !partie.courant || partie.courant.valide) return;
    if (chrono && chrono.enPause) return;
    const li = bouton.closest(".etape-carte");
    const c = partie.courant;
    const id = li.dataset.id;
    const action = bouton.dataset.action;
    if (action === "monter" && li.previousElementSibling) li.parentNode.insertBefore(li, li.previousElementSibling);
    else if (action === "descendre" && li.nextElementSibling) li.parentNode.insertBefore(li.nextElementSibling, li);
    else if (action === "ecarter") c.ecartes.add(id);
    else if (action === "remettre") c.ecartes.delete(id);
    else return;
    lireOrdreDepuisPage();
    if (action === "ecarter" || action === "remettre") {
      // L'élément remis revient en bas de la liste
      if (action === "remettre") { c.ordre = c.ordre.filter(x => x.id !== id).concat(c.ordre.filter(x => x.id === id)); }
      rendreListe();
      const cible = document.querySelector(`[data-id="${id}"] [data-action="${action === "ecarter" ? "remettre" : "monter"}"]`);
      if (cible) cible.focus({ preventScroll: true });
    } else {
      renumeroter();
      bouton.focus({ preventScroll: true });
      li.classList.remove("deplacee"); void li.offsetWidth; li.classList.add("deplacee");
    }
  }

  /* ---------------- Glisser-déposer (souris + doigt) ---------------- */
  /* Au doigt : on attrape la poignée ⠿ (le reste de la carte laisse
     défiler la page). À la souris : on peut attraper toute la carte. */
  let glisse = null;

  function debutGlisse(e) {
    if (!partie || !partie.courant || partie.courant.valide) return;
    if (chrono && chrono.enPause) return;
    const li = e.target.closest("#liste-etapes .etape-carte");
    if (!li || e.target.closest("button")) return;
    const surPoignee = !!e.target.closest(".poignee");
    if (!surPoignee && e.pointerType !== "mouse") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    const rect = li.getBoundingClientRect();
    glisse = { li, decalage: e.clientY - rect.top, y: e.clientY, pointeur: e.pointerId, raf: null };
    try { li.setPointerCapture(e.pointerId); } catch (err) { /* ignoré */ }
    li.classList.add("en-glisse");
    document.body.classList.add("glisse-en-cours");
    deplacer();
    defilementAuto();
  }

  function moveGlisse(e) {
    if (!glisse || e.pointerId !== glisse.pointeur) return;
    e.preventDefault();
    glisse.y = e.clientY;
    deplacer();
  }

  function deplacer() {
    const { li, decalage, y } = glisse;
    const liste = li.parentNode;
    li.style.transform = "";
    const hautVoulu = y - decalage;
    const h = li.offsetHeight;
    let prec = li.previousElementSibling;
    while (prec) {
      const r = prec.getBoundingClientRect();
      if (hautVoulu < r.top + r.height / 2) { liste.insertBefore(li, prec); prec = li.previousElementSibling; }
      else break;
    }
    let suiv = li.nextElementSibling;
    while (suiv) {
      const r = suiv.getBoundingClientRect();
      if (hautVoulu + h > r.top + r.height / 2) { liste.insertBefore(suiv, li); suiv = li.nextElementSibling; }
      else break;
    }
    const naturel = li.getBoundingClientRect().top;
    li.style.transform = `translateY(${hautVoulu - naturel}px)`;
    renumeroter();
  }

  /* Fait défiler la page quand on glisse près du haut ou du bas */
  function defilementAuto() {
    if (!glisse) return;
    const marge = 70;
    const hBarre = (document.querySelector(".barre-haut") || { offsetHeight: 0 }).offsetHeight;
    let vitesse = 0;
    if (glisse.y < hBarre + marge) vitesse = -Math.ceil((hBarre + marge - glisse.y) / 6);
    else if (glisse.y > window.innerHeight - marge) vitesse = Math.ceil((glisse.y - (window.innerHeight - marge)) / 6);
    if (vitesse) { window.scrollBy(0, vitesse); deplacer(); }
    glisse.raf = requestAnimationFrame(defilementAuto);
  }

  function finGlisse(e) {
    if (!glisse || (e && e.pointerId !== glisse.pointeur)) return;
    const li = glisse.li;
    cancelAnimationFrame(glisse.raf);
    li.classList.remove("en-glisse");
    li.classList.add("pose");
    li.style.transform = "";
    setTimeout(() => li.classList.remove("pose"), 200);
    document.body.classList.remove("glisse-en-cours");
    glisse = null;
    lireOrdreDepuisPage();
    renumeroter();
  }

  /* ---------------- Équipes, points, indices, confettis ---------------- */
  function equipeCourante() { return partie.index % 2 === 0 ? "A" : "B"; }

  function ajouterPoints(p) {
    partie.score += p;
    if (partie.equipes) partie.scoresEq[equipeCourante()] += p;
  }

  function libelleSuivant(derniere) {
    if (derniere) return "Voir mon score 🏁";
    return partie.equipes ? "Au tour de l'équipe " + (equipeCourante() === "A" ? "B" : "A") + " →" : "Séquence suivante →";
  }

  function enteteSeq(seq, extra) {
    return `<div class="entete-seq">
          ${partie.equipes ? `<span class="badge badge-equipe eq-${equipeCourante()}">👥 Équipe ${equipeCourante()}</span>` : ""}
          <span class="badge">Niveau ${seq.niveau}</span>
          <span class="badge badge-modele">📱 ${echapper(seq.modele)}</span>
          ${extra || ""}
        </div>`;
  }

  function confettis() {
    try { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch (e) { /* ignoré */ }
    const couleurs = ["#f28c18", "#2a56b5", "#1f9d55", "#d0342c", "#ffd36b"];
    const boite = document.createElement("div");
    boite.className = "confettis";
    for (let i = 0; i < 70; i++) {
      const s = document.createElement("span");
      s.style.left = (Math.random() * 100) + "%";
      s.style.background = couleurs[i % couleurs.length];
      s.style.animationDelay = (Math.random() * 0.4) + "s";
      s.style.animationDuration = (1.2 + Math.random() * 1.2) + "s";
      s.style.transform = "rotate(" + Math.round(Math.random() * 360) + "deg)";
      boite.appendChild(s);
    }
    document.body.appendChild(boite);
    setTimeout(() => boite.remove(), 2800);
  }

  function htmlJoker() {
    const n = partie.jokers;
    return `<button class="btn btn-joker" type="button" data-joker="1" ${n > 0 ? "" : "disabled"}>💡 Indice <span class="petit">(${n} restant${n > 1 ? "s" : ""} · −20 pts)</span></button>`;
  }
  function majJoker() { const z = $("zone-joker"); if (z) z.innerHTML = htmlJoker(); }

  function flashCarte(id) {
    const li = document.querySelector(`#zone-sequence [data-id="${id}"]`);
    if (li) { li.classList.remove("deplacee"); void li.offsetWidth; li.classList.add("deplacee", "indice"); }
  }

  /* Indice : en mode ordre, corrige UNE erreur ; en Pas à pas, retire une mauvaise carte */
  function utiliserJoker() {
    const c = partie.courant;
    if (!c || c.valide || partie.jokers <= 0) return;
    if (chrono && chrono.enPause) return;
    if (c.pas) {
      const { bonnes } = attendues();
      const faux = [...document.querySelectorAll("#pas-choix [data-pas]:not([disabled])")].filter(b => !bonnes.some(x => x.id === b.dataset.pas));
      if (!faux.length) return;
      const b = melanger(faux)[0];
      b.disabled = true; b.classList.add("estompe");
    } else {
      lireOrdreDepuisPage();
      const ecarteeATort = c.ordre.find(x => x.vrai && c.ecartes.has(x.id));
      const intrusRestant = c.ordre.find(x => !x.vrai && !c.ecartes.has(x.id));
      if (ecarteeATort) { c.ecartes.delete(ecarteeATort.id); rendreListe(); flashCarte(ecarteeATort.id); }
      else if (intrusRestant) { c.ecartes.add(intrusRestant.id); rendreListe(); flashCarte(intrusRestant.id); }
      else {
        const vraies = c.ordre.filter(x => x.vrai && !c.ecartes.has(x.id));
        const attendus = vraies.map(x => x.rang).sort((a, b) => a - b);
        const i = vraies.findIndex((x, p) => x.rang !== attendus[p]);
        if (i < 0) { $("retour").innerHTML = '<div class="encadre encadre-ok pop"><strong>👍 Tout est déjà bien placé !</strong>Validez votre ordre.</div>'; return; }
        const cible = vraies.find((x, p) => p > i && x.rang === attendus[i]);
        if (!cible) return;
        c.ordre = c.ordre.filter(x => x !== cible);
        c.ordre.splice(c.ordre.indexOf(vraies[i]), 0, cible);
        rendreListe(); flashCarte(cible.id);
      }
    }
    partie.jokers--;
    c.penalite += 20;
    sons.tic();
    majJoker();
  }

  /* ---------------- Mode « Pas à pas » ---------------- */
  function construirePas(seq) {
    const cartes = preparer(seq);
    partie.courant = { seq, cartes, pas: true, faites: [], vies: 3, rates: new Set(), choisisIntrus: new Set(), valide: false, ordre: [], ecartes: new Set(), penalite: 0 };
    const nbIntrus = (seq.intrus || []).length;
    $("zone-sequence").innerHTML = `
      <div class="pop">
        ${enteteSeq(seq, `<span class="badge badge-alerte">👣 Pas à pas</span>${nbIntrus ? `<span class="badge badge-ko">⚠ ${nbIntrus} pièges cachés</span>` : ""}`)}
        <h2>${echapper(seq.titre)}</h2>
        <p class="doux">${echapper(seq.consigne)} Quelle est la prochaine étape ? Choisissez la bonne carte (touches 1, 2, 3). Chaque erreur coûte une vie.</p>
        <div class="vies" id="vies"></div>
        <ol class="liste-etapes" id="pas-faites"></ol>
        <div class="pas-question" id="pas-question"></div>
        <div class="ligne-boutons" id="zone-joker">${htmlJoker()}</div>
        <div class="retour" id="retour"></div>
      </div>`;
    majVies();
    prochainPas();
  }

  function majVies() {
    const c = partie.courant;
    $("vies").innerHTML = [0, 1, 2].map(i => `<span class="coeur${i < c.vies ? "" : " perdu"}">❤️</span>`).join("") +
      `<span class="doux petit">&nbsp;${c.vies} vie${c.vies > 1 ? "s" : ""}</span>`;
  }

  /* Étapes encore à faire, et celles qui peuvent venir maintenant */
  function attendues() {
    const c = partie.courant;
    const restantes = c.cartes.filter(x => x.vrai && !c.faites.includes(x));
    if (!restantes.length) return { restantes, bonnes: [] };
    const rmin = Math.min(...restantes.map(x => x.rang));
    return { restantes, bonnes: restantes.filter(x => x.rang === rmin) };
  }

  function prochainPas() {
    const c = partie.courant;
    const { restantes, bonnes } = attendues();
    if (!bonnes.length) { finPas(false); return; }
    const bonne = melanger(bonnes)[0];
    let leurres = melanger(restantes.filter(x => x.rang !== bonne.rang)).slice(0, 2);
    const intrus = melanger(c.cartes.filter(x => !x.vrai && !c.choisisIntrus.has(x.id)));
    if (intrus.length && (leurres.length < 2 || Math.random() < 0.5)) leurres = leurres.slice(0, 1).concat(intrus[0]);
    c.propositions = melanger([bonne].concat(leurres.slice(0, 2)));
    const total = c.cartes.filter(x => x.vrai).length;
    $("pas-question").innerHTML = `<div class="carte-titre">Étape ${c.faites.length + 1} sur ${total}</div>
      <div class="choix-liste" id="pas-choix">${c.propositions.map((x, i) =>
        `<button class="choix pop" type="button" data-pas="${x.id}"><span class="touche">${i + 1}</span><span>${echapper(x.texte)}</span></button>`).join("")}</div>
      <div id="pas-message"></div>`;
  }

  function choisirPas(id, bouton) {
    const c = partie.courant;
    if (!c || !c.pas || c.valide) return;
    if (chrono && chrono.enPause) return;
    const carte = c.cartes.find(x => x.id === id);
    const { bonnes } = attendues();
    if (bonnes.includes(carte)) {
      c.faites.push(carte);
      sons.bon();
      $("pas-faites").insertAdjacentHTML("beforeend", htmlCarte(carte, c.faites.length, { verrou: true, juste: c.rates.has(carte.rang) ? undefined : true }));
      $("pas-faites").lastElementChild.classList.add("pop");
      if (!attendues().bonnes.length) { finPas(false); return; }
      prochainPas();
      if (carte.etape.pourquoi) $("pas-message").innerHTML = `<div class="encadre encadre-ok pop"><strong>✔ Bien vu !</strong>${echapper(carte.etape.pourquoi)}</div>`;
    } else {
      c.vies--;
      bonnes.forEach(b => c.rates.add(b.rang));
      if (!carte.vrai) c.choisisIntrus.add(carte.id);
      sons.mauvais();
      bouton.classList.add("mauvaise", "secousse");
      bouton.disabled = true;
      const pourquoi = !carte.vrai
        ? "Intrus ! " + (carte.etape.pourquoi || "Cette étape ne doit jamais être faite.")
        : "Trop tôt : cette étape vient plus tard (place n°" + carte.places.join(" ou ") + ").";
      $("pas-message").innerHTML = `<div class="encadre encadre-ko pop"><strong>💔 Une vie en moins</strong>${echapper(pourquoi)}</div>`;
      majVies();
      if (c.vies <= 0) finPas(false, true);
    }
  }

  function finPas(tempsEcoule, plusDeVies) {
    const c = partie.courant;
    if (!c || c.valide) return;
    c.valide = true;
    if (chrono) chrono.arreter();
    const vraies = c.cartes.filter(x => x.vrai);
    const intrus = c.cartes.filter(x => !x.vrai);
    const parJuste = new Map();
    vraies.forEach(x => parJuste.set(x.id, c.faites.includes(x) && !c.rates.has(x.rang)));
    intrus.forEach(x => parJuste.set(x.id, !c.choisisIntrus.has(x.id)));
    const bons = [...parJuste.values()].filter(Boolean).length;
    const res = { parJuste, bons, total: c.cartes.length, parfait: bons === c.cartes.length };
    c.ordre = c.faites.concat(vraies.filter(x => !c.faites.includes(x))).concat(intrus);
    c.ecartes = new Set(intrus.map(x => x.id));

    let points = Math.round(POINTS_SEQUENCE * res.bons / res.total);
    let bonusTemps = 0, bonusCombo = 0;
    if (res.parfait) {
      partie.combo++;
      partie.comboMax = Math.max(partie.comboMax, partie.combo);
      bonusTemps = chrono ? Math.round(BONUS_TEMPS_MAX * (chrono.restant / dureeChrono(c.seq))) : 0;
      bonusCombo = partie.combo > 1 ? BONUS_COMBO * (partie.combo - 1) : 0;
      points += bonusTemps + bonusCombo;
      sons.fin();
      confettis();
    } else {
      partie.combo = 0;
    }
    points = Math.max(0, points - c.penalite);
    ajouterPoints(points);
    partie.resultats.push({ seq: c.seq, cartes: c.cartes, ordre: c.ordre.slice(), ecartes: new Set(c.ecartes), eval: res, points, tempsEcoule });
    majHud();

    $("pas-question").innerHTML = "";
    $("zone-joker").innerHTML = "";
    const derniere = partie.index === partie.seqs.length - 1;
    const erreurs = 3 - c.vies;
    const titre = res.parfait ? `✅ Sans faute ! +${points} pts`
      : plusDeVies ? `💔 Plus de vies ! +${points} pts`
      : tempsEcoule ? `⏰ Temps écoulé ! +${points} pts`
      : `🟠 Terminé avec ${erreurs} erreur${erreurs > 1 ? "s" : ""} · +${points} pts`;
    const detail = res.parfait
      ? `Ordre : ${POINTS_SEQUENCE} · rapidité : +${bonusTemps}${bonusCombo ? " · combo : +" + bonusCombo : ""}${c.penalite ? " · indices : −" + c.penalite : ""}`
      : "Revoyez le bon ordre complet ci-dessous.";
    $("retour").innerHTML = `
      <div class="encadre ${res.parfait ? "encadre-ok" : "encadre-ko"} pop"><strong>${titre}</strong>${echapper(detail)}</div>
      ${res.parfait ? "" : `<div class="carte espace-haut"><div class="carte-titre">Le bon ordre</div>${htmlBonOrdre(c.seq, false)}</div>`}
      <div class="encadre"><strong>💡 À retenir</strong>${echapper(c.seq.explication)}</div>
      <div class="ligne-boutons">
        <button class="btn btn-primaire btn-grand" id="btn-suivant" type="button">${libelleSuivant(derniere)}</button>
      </div>`;
    $("btn-suivant").addEventListener("click", suivant);
    $("btn-suivant").focus({ preventScroll: true });
    $("retour").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function actionPas(e) {
    if (e.target.closest("[data-joker]")) { utiliserJoker(); return; }
    const b = e.target.closest("[data-pas]");
    if (b && !b.disabled) choisirPas(b.dataset.pas, b);
  }

  /* ---------------- Mode « Touchez dans l'ordre » ---------------- */
  /* Toutes les cartes sont visibles, chacune avec une lettre. On touche
     celle qui vient ensuite : bonne étape, elle rejoint le démontage ;
     erreur, message immédiat, et après 2 erreurs la bonne carte clignote.
     Les intrus (niveau Expert) ne doivent pas être touchés. */
  const LETTRES = "ABCDEFGHIJKLMNOQ";   // pas de P : touche réservée à la pause
  const POINTS_ETAPE = 10;              // par étape trouvée
  const BONUS_SERIE = 2;                // par étape déjà enchaînée sans erreur (plafonné)
  const SERIE_MAX = 5;
  const BONUS_PARFAIT = 30;             // séquence sans aucune erreur
  const BONUS_TEMPS_TOUCHE = 30;        // selon le temps restant (si chrono)
  const ERREURS_AVANT_INDICE = 2;

  function construireTouche(seq) {
    const cartes = preparer(seq);
    melanger(cartes).forEach((c, i) => { c.lettre = LETTRES[i]; });
    partie.courant = {
      seq, cartes, touche: true, valide: false, penalite: 0,
      vraies: cartes.filter(c => c.vrai),
      placees: [], intrusTouches: [], erreurs: [], rates: new Set(),
      erreursDeSuite: 0, revelees: new Set(), points: 0, animer: false,
      ordre: [], ecartes: new Set()
    };
    const nbIntrus = (seq.intrus || []).length;
    $("zone-sequence").innerHTML = `
      <div class="pop">
        ${enteteSeq(seq, nbIntrus ? `<span class="badge badge-alerte">⚠ ${nbIntrus} intrus cachés : ne les touchez pas !</span>` : "")}
        <h2>${echapper(seq.titre)}</h2>
        <div class="plateau">
          <div class="colonne-demontage">
            <div class="carte-titre">Votre démontage <span id="compteur-etapes" class="compteur"></span></div>
            <div class="progression" id="progression"></div>
            <ol class="pistes" id="pistes"></ol>
          </div>
          <div class="colonne-choix">
            <div class="question-suivante" id="question-suivante"></div>
            <div class="message-jeu" id="message-jeu" aria-live="polite"></div>
            <div class="reserve" id="reserve"></div>
          </div>
        </div>
        <div class="retour" id="retour"></div>
      </div>`;
    rendreTouche();
  }

  /* La ou les cartes qu'on peut toucher maintenant */
  function attenduesTouche() {
    const c = partie.courant;
    const restantes = c.vraies.filter(v => !c.placees.includes(v));
    if (!restantes.length) return [];
    const rangMin = Math.min(...restantes.map(v => v.rang));
    return restantes.filter(v => v.rang === rangMin);
  }

  function rendreTouche() {
    const c = partie.courant;
    const total = c.vraies.length;
    const n = c.placees.length;
    const attendues = c.valide ? [] : attenduesTouche();
    const indice = !c.valide && c.erreursDeSuite >= ERREURS_AVANT_INDICE;

    $("compteur-etapes").textContent = n + "/" + total;
    $("progression").innerHTML = `<div style="width:${(n / total) * 100}%"></div>`;

    // Pistes : étapes trouvées + case « ? » pour la suivante + cases vides
    $("pistes").classList.toggle("complet", c.valide);
    $("pistes").innerHTML = c.vraies.map((_, i) => {
      if (i < n) {
        const p = c.placees[i];
        const regle = p.etape.regle ? ` <span class="badge badge-regle">🛡️ Règle ${p.etape.regle}</span>` : "";
        return `<li class="piste remplie${c.revelees.has(p.id) ? " revelee" : ""}${i === n - 1 && c.animer ? " derniere" : ""}${i === n - 1 ? " recente" : ""}"><span class="num">${i + 1}</span><span class="texte">${echapper(p.texte)}${regle}</span></li>`;
      }
      if (i === n && !c.valide) return `<li class="piste prochaine"><span class="num">${i + 1}</span><span class="texte">?</span></li>`;
      return `<li class="piste vide"><span class="num">${i + 1}</span><span class="texte"></span></li>`;
    }).join("");

    // Réserve : cartes à toucher (une lettre chacune)
    $("reserve").innerHTML = c.cartes.map(x => {
      if (c.placees.includes(x)) return "";
      const intrusTouche = c.intrusTouches.includes(x);
      const intrusEvite = c.valide && !x.vrai && !intrusTouche;
      const classe = intrusTouche ? " intrus-touche" : intrusEvite ? " intrus-ecarte" : (indice && attendues.includes(x)) ? " indice" : "";
      return `<button class="carte-choix${classe}" type="button" data-touche="${x.id}"${c.valide || intrusTouche ? " disabled" : ""}>
        <span class="lettre">${intrusTouche || intrusEvite ? "✖" : x.lettre}</span>
        <span class="texte">${echapper(x.texte)}${intrusTouche ? '<span class="note-carte">Intrus !</span>' : intrusEvite ? '<span class="note-carte ok">Intrus évité 👍</span>' : ""}</span>
      </button>`;
    }).join("");

    $("question-suivante").textContent = n === 0 ? "Quelle est la 1ʳᵉ étape ?" : `Et ensuite ? Étape n°${n + 1}`;
    $("question-suivante").classList.toggle("cache", c.valide);
  }

  function messageTouche(html, type) {
    const m = $("message-jeu");
    m.className = "message-jeu " + (type || "");
    m.innerHTML = html;
    void m.offsetWidth;
    m.classList.add("visible");
  }

  function choisirTouche(id) {
    const c = partie && partie.courant;
    if (!c || !c.touche || c.valide) return;
    if (chrono && chrono.enPause) return;
    const carte = c.cartes.find(x => x.id === id);
    if (!carte || c.placees.includes(carte) || c.intrusTouches.includes(carte)) return;

    const attendues = attenduesTouche();
    if (attendues.includes(carte)) {
      // ✅ Bonne étape
      c.placees.push(carte);
      c.animer = true;
      c.erreursDeSuite = 0;
      partie.combo++;
      partie.comboMax = Math.max(partie.comboMax, partie.combo);
      const gain = POINTS_ETAPE + BONUS_SERIE * Math.min(partie.combo - 1, SERIE_MAX);
      c.points += gain;
      ajouterPoints(gain);
      sons.bon();
      const r = carte.etape.regle;
      messageTouche(r ? `🛡️ <b>Règle de sécurité n°${r} respectée !</b> +${gain}` :
        `✅ <b>${["Bien vu !", "Exact !", "Parfait !", "Oui !", "Bravo !"][c.placees.length % 5]}</b> +${gain}${partie.combo >= 3 ? ` · série ×${partie.combo} 🔥` : ""}`, "ok");
      rendreTouche();
      majHud();
      if (c.placees.length === c.vraies.length) finTouche(false);
    } else {
      // ❌ Erreur
      c.erreursDeSuite++;
      c.animer = false;
      c.erreurs.push({ choisie: carte, attendue: attendues[0] });
      attendues.forEach(a => c.rates.add(a.rang));
      partie.combo = 0;
      sons.mauvais();
      if (!carte.vrai) {
        c.intrusTouches.push(carte);
        messageTouche(`✖ <b>Intrus !</b> ${echapper(carte.etape.pourquoi || "Cette étape ne fait pas partie d'une bonne réparation.")}`, "ko");
      } else {
        messageTouche(`❌ <b>Pas encore !</b> Cette étape vient plus tard.${c.erreursDeSuite >= ERREURS_AVANT_INDICE ? " 💡 Indice : la bonne carte clignote." : ""}`, "ko");
      }
      rendreTouche();
      majHud();
      const bouton = document.querySelector(`.carte-choix[data-touche="${id}"]`);
      if (bouton) { bouton.classList.add("secousse", "faux"); setTimeout(() => bouton.classList.remove("secousse", "faux"), 450); }
    }
  }

  function finTouche(tempsEcoule) {
    const c = partie.courant;
    if (!c || c.valide) return;
    c.valide = true;
    if (chrono) chrono.arreter();

    // Temps écoulé : on révèle les étapes manquantes
    if (tempsEcoule) {
      c.vraies.forEach(v => { if (!c.placees.includes(v)) { c.placees.push(v); c.revelees.add(v.id); } });
      partie.combo = 0;
    }

    // Résultat au même format que les autres modes (récapitulatif, correction)
    const intrus = c.cartes.filter(x => !x.vrai);
    const parJuste = new Map();
    c.vraies.forEach(x => parJuste.set(x.id, !c.revelees.has(x.id) && !c.rates.has(x.rang)));
    intrus.forEach(x => parJuste.set(x.id, !c.intrusTouches.includes(x)));
    const bons = [...parJuste.values()].filter(Boolean).length;
    const res = { parJuste, bons, total: c.cartes.length, parfait: bons === c.cartes.length };
    c.ordre = c.placees.concat(intrus);
    c.ecartes = new Set(intrus.map(x => x.id));

    let bonusParfait = 0, bonusTemps = 0;
    if (!tempsEcoule && c.erreurs.length === 0) bonusParfait = BONUS_PARFAIT;
    if (!tempsEcoule && chrono) bonusTemps = Math.round(BONUS_TEMPS_TOUCHE * (chrono.restant / dureeChrono(c.seq)));
    c.points += bonusParfait + bonusTemps;
    ajouterPoints(bonusParfait + bonusTemps);
    const fautes = c.erreurs.length + c.revelees.size;
    const etoiles = fautes === 0 ? 3 : fautes <= 2 ? 2 : fautes <= 5 ? 1 : 0;
    partie.resultats.push({ seq: c.seq, cartes: c.cartes, ordre: c.ordre.slice(), ecartes: new Set(c.ecartes), eval: res, points: c.points, tempsEcoule, erreurs: c.erreurs.slice() });
    majHud();
    rendreTouche();
    $("message-jeu").className = "message-jeu";
    if (tempsEcoule) sons.mauvais(); else { sons.fin(); if (res.parfait) confettis(); }

    const derniere = partie.index === partie.seqs.length - 1;
    const titre = tempsEcoule ? "⏰ Temps écoulé !" : c.erreurs.length === 0 ? "Sans aucune erreur !" :
      `Terminé avec ${c.erreurs.length} erreur${c.erreurs.length > 1 ? "s" : ""}`;
    const bonus = [bonusParfait ? `sans faute +${bonusParfait}` : "", bonusTemps ? `rapidité +${bonusTemps}` : ""].filter(Boolean).join(" · ");
    const nbRev = c.revelees.size;
    $("retour").innerHTML = `
      <div class="carte centre pop espace-haut bilan-sequence">
        <div class="etoiles">${[0, 1, 2].map(i => `<span class="${i < etoiles ? "" : "eteinte"}">⭐</span>`).join("")}</div>
        <h2>${titre}</h2>
        <p class="doux">+${c.points} pts${bonus ? " (" + bonus + ")" : ""}${nbRev ? ` · ${nbRev} étape${nbRev > 1 ? "s" : ""} révélée${nbRev > 1 ? "s" : ""}` : ""}</p>
        <div class="encadre" style="text-align:left"><strong>💡 À retenir</strong>${echapper(c.seq.explication)}</div>
        ${c.seq.vente ? `<div class="encadre encadre-vente" style="text-align:left"><strong>💬 Levier de vente</strong>${echapper(c.seq.vente)}</div>` : ""}
        <div class="ligne-boutons">
          <button class="btn btn-primaire btn-grand" id="btn-suivant" type="button">${libelleSuivant(derniere)}</button>
        </div>
      </div>`;
    $("btn-suivant").addEventListener("click", suivant);
    $("btn-suivant").focus({ preventScroll: true });
    $("retour").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function actionTouche(e) {
    const b = e.target.closest("[data-touche]");
    if (b && !b.disabled) choisirTouche(b.dataset.touche);
  }

  /* ---------------- Validation ---------------- */
  function valider(tempsEcoule) {
    const c = partie.courant;
    if (!c || c.valide) return;
    if (!tempsEcoule && chrono && chrono.enPause) return;
    if (glisse) finGlisse();
    c.valide = true;
    if (chrono) chrono.arreter();
    lireOrdreDepuisPage();

    const res = evaluer(c.ordre, c.ecartes, c.cartes);
    let points = Math.round(POINTS_SEQUENCE * res.bons / res.total);
    let bonusTemps = 0, bonusCombo = 0;
    if (res.parfait) {
      partie.combo++;
      partie.comboMax = Math.max(partie.comboMax, partie.combo);
      bonusTemps = chrono ? Math.round(BONUS_TEMPS_MAX * (chrono.restant / dureeChrono(c.seq))) : 0;
      bonusCombo = partie.combo > 1 ? BONUS_COMBO * (partie.combo - 1) : 0;
      points += bonusTemps + bonusCombo;
      sons.bon();
      confettis();
    } else {
      partie.combo = 0;
      sons.mauvais();
    }
    points = Math.max(0, points - (c.penalite || 0));
    ajouterPoints(points);
    partie.resultats.push({ seq: c.seq, cartes: c.cartes, ordre: c.ordre.slice(), ecartes: new Set(c.ecartes), eval: res, points, tempsEcoule });
    majHud();

    rendreListe(res);
    $("ligne-valider").classList.add("cache");
    if ($("zone-joker")) $("zone-joker").innerHTML = "";
    if (!res.parfait) $("liste-etapes").classList.add("secousse");

    const derniere = partie.index === partie.seqs.length - 1;
    const titre = res.parfait ? `✅ Séquence parfaite ! +${points} pts` :
      (tempsEcoule ? "⏰ Temps écoulé ! " : "") + `${res.bons} sur ${res.total} juste${res.bons > 1 ? "s" : ""} · +${points} pts`;
    const detail = res.parfait
      ? `Ordre : ${POINTS_SEQUENCE} · rapidité : +${bonusTemps}${bonusCombo ? " · combo : +" + bonusCombo : ""}`
      : "Les cartes en rouge indiquent leur bonne place. Le bon ordre complet est juste en dessous.";
    $("retour").innerHTML = `
      <div class="encadre ${res.parfait ? "encadre-ok" : "encadre-ko"} pop">
        <strong>${titre}</strong>${echapper(detail)}
      </div>
      ${res.parfait ? "" : `<div class="carte espace-haut"><div class="carte-titre">Le bon ordre</div>${htmlBonOrdre(c.seq, false)}</div>`}
      <div class="encadre"><strong>💡 À retenir</strong>${echapper(c.seq.explication)}</div>
      <div class="ligne-boutons">
        <button class="btn btn-primaire btn-grand" id="btn-suivant" type="button">${libelleSuivant(derniere)}</button>
      </div>`;
    $("btn-suivant").addEventListener("click", suivant);
    $("btn-suivant").focus({ preventScroll: true });
    $("retour").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function majHud() {
    $("hud-score").textContent = partie.equipes ? `A ${partie.scoresEq.A} · B ${partie.scoresEq.B}` : partie.score;
    $("hud-combo").textContent = "×" + partie.combo;
    const be = $("hud-bloc-equipe");
    if (be) {
      be.classList.toggle("cache", !partie.equipes);
      be.classList.toggle("eq-B", equipeCourante() === "B");
      $("hud-equipe").textContent = "Équipe " + equipeCourante();
    }
  }

  function suivant() {
    if (!partie || !partie.courant || !partie.courant.valide) return;
    if (partie.index < partie.seqs.length - 1) { partie.index++; afficherSequence(); }
    else terminer();
  }

  /* ---------------- Pause ---------------- */
  function basculerPause() {
    if (!partie || !chrono || partie.courant.valide) return;
    const voile = $("voile-pause");
    if (chrono.enPause) { chrono.reprendre(); voile.classList.add("cache"); }
    else { if (glisse) finGlisse(); chrono.pause(); voile.classList.remove("cache"); $("btn-reprendre").focus(); }
  }

  /* ---------------- Fin de partie ---------------- */
  function terminer() {
    const total = partie.resultats.reduce((s, r) => s + r.eval.total, 0);
    const bons = partie.resultats.reduce((s, r) => s + r.eval.bons, 0);
    const parfaites = partie.resultats.filter(r => r.eval.parfait).length;
    const ratio = total ? bons / total : 0;
    const etoiles = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : ratio >= 0.4 ? 1 : 0;
    const titres = ["Encore un peu d'entraînement !", "Apprenti technicien", "Technicien confirmé", "Expert du démontage !"];

    $("fin-etoiles").innerHTML = [0, 1, 2].map(i => `<span class="${i < etoiles ? "" : "eteinte"}">⭐</span>`).join("");
    $("fin-titre").textContent = titres[etoiles];
    if (partie.equipes) {
      const a = partie.scoresEq.A, b = partie.scoresEq.B;
      $("fin-titre").textContent = a === b ? "🤝 Égalité parfaite !" : "🏆 Victoire de l'équipe " + (a > b ? "A" : "B") + " !";
    }
    $("fin-score").textContent = partie.score + " pts";
    $("fin-detail").textContent = `${bons} étape${bons > 1 ? "s" : ""} juste${bons > 1 ? "s" : ""} sur ${total} · ${parfaites} séquence${parfaites > 1 ? "s" : ""} parfaite${parfaites > 1 ? "s" : ""} sur ${partie.seqs.length} · meilleur combo ×${partie.comboMax}`;

    if (partie.equipes) $("fin-detail").textContent += ` · Équipe A : ${partie.scoresEq.A} pts · Équipe B : ${partie.scoresEq.B} pts`;
    if (etoiles >= 2 || partie.equipes) confettis();
    const cle = "demontage.record." + partie.niveau;
    const record = stockage.lire(cle, null);
    const nouveau = record === null || partie.score > record;
    if (nouveau) stockage.ecrire(cle, partie.score);
    $("fin-record").classList.toggle("cache", !(nouveau && partie.score > 0));

    $("fin-recap").innerHTML = partie.resultats.map((r, i) => `
      <div class="recap-ligne">
        <span>${r.eval.parfait ? "✅" : r.tempsEcoule ? "⏰" : "🟠"}</span>
        <span class="titre">${i + 1}. ${echapper(r.seq.titre)} <span class="doux petit">· ${echapper(r.seq.modele)} · ${r.eval.bons}/${r.eval.total}</span></span>
        <span class="pts">+${r.points}</span>
      </div>`).join("");

    sons.fin();
    afficher("ecran-fin");
    initAccueil();
  }

  /* ---------------- Bon ordre (correction et fiches) ---------------- */
  function htmlBonOrdre(seq, detaille) {
    const lignes = seq.etapes.map((e, i) => {
      const libre = i > 0 && e.interchangeableAvecPrecedente;
      const regle = e.regle ? `<span class="badge badge-regle" title="${echapper(window.CONTENU.regles[e.regle - 1])}">🛡️ Règle ${e.regle}</span>` : "";
      return `<li class="bon-ordre-ligne${libre ? " libre" : ""}">
        <span class="num">${i + 1}</span>
        <span class="texte">${echapper(e.texte)} ${regle}
          ${libre ? '<span class="note-libre">↕ peut se faire avant ou après l\'étape précédente</span>' : ""}
          ${detaille && e.pourquoi ? `<span class="pourquoi">${echapper(e.pourquoi)}</span>` : ""}
          ${detaille && e.aValider ? `<span class="pourquoi valider">⚠ À valider : ${echapper(e.aValider)}</span>` : ""}
        </span>
      </li>`;
    }).join("");
    const intrus = (seq.intrus || []).length ? `
      <div class="carte-titre espace-haut">Les intrus (à ne pas faire)</div>
      <ul class="liste-intrus">${seq.intrus.map(x => `<li><b>✖ ${echapper(x.texte)}</b>${x.pourquoi ? `<span class="pourquoi">${echapper(x.pourquoi)}</span>` : ""}</li>`).join("")}</ul>` : "";
    return `<ol class="bon-ordre">${lignes}</ol>${intrus}`;
  }

  /* ---------------- Mode correction / fiches formateur ---------------- */
  function ouvrirCorrection(elements, depuisPartie) {
    correction = { elements, index: 0, depuisPartie };
    afficher("ecran-correction");
    afficherCorrection();
  }

  function afficherCorrection() {
    const { elements, index } = correction;
    const r = elements[index];
    const seq = r.seq;
    $("corr-position").textContent = (index + 1) + "/" + elements.length;
    $("corr-prec").disabled = index === 0;
    $("corr-suiv").textContent = index === elements.length - 1 ? "Terminer ✓" : "Suivant →";

    let statut = "";
    let votreOrdre = "";
    if (r.eval) {
      statut = r.eval.parfait ? '<span class="badge badge-ok">✅ Parfait</span>'
        : `<span class="badge badge-ko">${r.tempsEcoule ? "⏰ " : ""}${r.eval.bons}/${r.eval.total} juste${r.eval.bons > 1 ? "s" : ""}</span>`;
      const dansListe = r.ordre.filter(x => !r.ecartes.has(x.id));
      const ecartees = r.ordre.filter(x => r.ecartes.has(x.id));
      votreOrdre = `<div class="carte">
          <div class="carte-titre">Votre ordre</div>
          <ol class="liste-etapes">${dansListe.map((x, i) => htmlCarte(x, i + 1, { verrou: true, juste: r.eval.parJuste.get(x.id) })).join("")}</ol>
          ${ecartees.length ? `<div class="carte-titre espace-haut">Vous avez écarté</div>
          <ol class="liste-etapes ecartes">${ecartees.map(x => htmlCarte(x, 0, { verrou: true, ecartee: true, juste: r.eval.parJuste.get(x.id) })).join("")}</ol>` : ""}
          ${r.erreurs && r.erreurs.length ? `<div class="carte-titre espace-haut">Vos erreurs</div>
          <ul class="liste-erreurs">${r.erreurs.map(e => e.choisie.vrai
            ? `<li>❌ « ${echapper(e.choisie.texte)} » (étape n°${e.choisie.rang + 1}) choisie quand c'était le tour de « ${echapper(e.attendue.texte)} » (étape n°${e.attendue.rang + 1}).</li>`
            : `<li>✖ Intrus touché : « ${echapper(e.choisie.texte)} ».</li>`).join("")}</ul>` : ""}
        </div>`;
    }

    $("zone-correction").innerHTML = `
      <div class="pop">
        <div class="entete-seq">
          <span class="badge">Niveau ${seq.niveau}</span>
          <span class="badge badge-modele">📱 ${echapper(seq.modele)}</span> ${statut}
        </div>
        <h2>${echapper(seq.titre)}</h2>
        <div class="${votreOrdre ? "grille-2" : ""}">
          ${votreOrdre}
          <div class="carte">
            <div class="carte-titre">Le bon ordre</div>
            ${htmlBonOrdre(seq, true)}
          </div>
        </div>
        <div class="espace-haut">
          <div class="encadre"><strong>💡 À retenir</strong>${echapper(seq.explication)}</div>
          ${seq.securite ? `<div class="encadre encadre-securite"><strong>🛡️ Sécurité</strong>${echapper(seq.securite)}</div>` : ""}
          ${seq.vente ? `<div class="encadre encadre-vente"><strong>💬 Levier de vente</strong>${echapper(seq.vente)}</div>` : ""}
          ${seq.aValider ? `<div class="encadre encadre-valider"><strong>⚠ Pour le formateur — à valider</strong>${echapper(seq.aValider)}</div>` : ""}
        </div>
      </div>`;
  }

  function correctionNaviguer(delta) {
    if (!correction) return;
    const n = correction.index + delta;
    if (n < 0) return;
    if (n >= correction.elements.length) { quitterCorrection(); return; }
    correction.index = n;
    afficherCorrection();
  }

  function quitterCorrection() {
    const depuisPartie = correction && correction.depuisPartie;
    correction = null;
    afficher(depuisPartie ? "ecran-fin" : "ecran-accueil");
  }

  /* ---------------- Clavier (pratique en projection) ---------------- */
  function clavier(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const enJeu = !$("ecran-jeu").classList.contains("cache");
    const enCorr = !$("ecran-correction").classList.contains("cache");
    if (enJeu && partie && partie.courant) {
      if (k === "p") { basculerPause(); e.preventDefault(); return; }
      if (chrono && chrono.enPause) return;
      if (partie.courant.touche && !partie.courant.valide && k.length === 1) {
        const carte = partie.courant.cartes.find(x => x.lettre.toLowerCase() === k);
        if (carte) { choisirTouche(carte.id); e.preventDefault(); }
        return;
      }
      if (partie.courant.pas && !partie.courant.valide && ["1", "2", "3"].includes(k)) {
        const b = document.querySelectorAll("#pas-choix [data-pas]")[Number(k) - 1];
        if (b && !b.disabled) b.click();
        e.preventDefault();
        return;
      }
      if (partie.courant.valide && k === "enter" && document.activeElement && document.activeElement.id !== "btn-suivant") {
        suivant(); e.preventDefault();
      }
    } else if (enCorr) {
      if (k === "arrowright") correctionNaviguer(1);
      if (k === "arrowleft") correctionNaviguer(-1);
    }
  }

  /* ---------------- Branchements ---------------- */
  function init() {
    window.Commun.initBarre();
    initAccueil();
    document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
      modeJeu = b.dataset.mode;
      document.querySelectorAll("[data-mode]").forEach(x => { x.classList.toggle("actif", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    }));
    const zone = $("zone-sequence");
    zone.addEventListener("click", actionCarte);
    zone.addEventListener("click", actionPas);
    zone.addEventListener("click", actionTouche);
    zone.addEventListener("pointerdown", debutGlisse);
    document.addEventListener("pointermove", moveGlisse, { passive: false });
    document.addEventListener("pointerup", finGlisse);
    document.addEventListener("pointercancel", finGlisse);
    $("btn-pause").addEventListener("click", basculerPause);
    $("btn-reprendre").addEventListener("click", basculerPause);
    $("btn-rejouer").addEventListener("click", () => demarrer(partie.niveau));
    $("btn-accueil").addEventListener("click", () => afficher("ecran-accueil"));
    $("btn-correction").addEventListener("click", () => ouvrirCorrection(partie.resultats, true));
    $("btn-fiches").addEventListener("click", () => {
      ouvrirCorrection(window.SEQUENCES.slice().sort((a, b) => a.niveau - b.niveau).map(seq => ({ seq })), false);
    });
    $("corr-prec").addEventListener("click", () => correctionNaviguer(-1));
    $("corr-suiv").addEventListener("click", () => correctionNaviguer(1));
    $("corr-quitter").addEventListener("click", quitterCorrection);
    document.addEventListener("keydown", clavier);
  }

  init();
})();
