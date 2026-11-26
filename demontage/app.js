/* =====================================================================
   LOGIQUE DU JEU « DÉMONTAGE DANS L'ORDRE »
   Niveaux, chrono, glisser-déposer (souris et doigt), score, combo,
   intrus, fin de partie, mode correction et fiches formateur.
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
    const cartes = preparer(seq);
    partie.courant = { seq, cartes, ordre: melangerCartes(cartes), ecartes: new Set(), valide: false };

    $("hud-question").textContent = (partie.index + 1) + "/" + partie.seqs.length;
    majHud();

    const avecIntrus = (seq.intrus || []).length > 0;
    $("zone-sequence").innerHTML = `
      <div class="pop">
        <div class="entete-seq">
          <span class="badge">Niveau ${seq.niveau}</span>
          <span class="badge badge-modele">📱 ${echapper(seq.modele)}</span>
          ${avecIntrus ? `<span class="badge badge-alerte">✖ ${seq.intrus.length} intrus à écarter</span>` : ""}
        </div>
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
        <div class="retour" id="retour"></div>
      </div>`;
    rendreListe();
    $("btn-valider").addEventListener("click", () => valider(false));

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
      }, () => valider(true));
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
    } else {
      partie.combo = 0;
      sons.mauvais();
    }
    partie.score += points;
    partie.resultats.push({ seq: c.seq, cartes: c.cartes, ordre: c.ordre.slice(), ecartes: new Set(c.ecartes), eval: res, points, tempsEcoule });
    majHud();

    rendreListe(res);
    $("ligne-valider").classList.add("cache");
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
        <button class="btn btn-primaire btn-grand" id="btn-suivant" type="button">${derniere ? "Voir mon score 🏁" : "Séquence suivante →"}</button>
      </div>`;
    $("btn-suivant").addEventListener("click", suivant);
    $("btn-suivant").focus({ preventScroll: true });
    $("retour").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function majHud() {
    $("hud-score").textContent = partie.score;
    $("hud-combo").textContent = "×" + partie.combo;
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
    $("fin-score").textContent = partie.score + " pts";
    $("fin-detail").textContent = `${bons} étape${bons > 1 ? "s" : ""} juste${bons > 1 ? "s" : ""} sur ${total} · ${parfaites} séquence${parfaites > 1 ? "s" : ""} parfaite${parfaites > 1 ? "s" : ""} sur ${partie.seqs.length} · meilleur combo ×${partie.comboMax}`;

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
    const zone = $("zone-sequence");
    zone.addEventListener("click", actionCarte);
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
