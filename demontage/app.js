/* =====================================================================
   LOGIQUE DU JEU « DÉMONTAGE DANS L'ORDRE »
   Principe : les étapes sont mélangées, on touche celle qui vient
   ENSUITE. Bonne réponse : l'étape rejoint le démontage. Erreur : on
   le voit tout de suite, et après 2 erreurs un indice s'allume.
   Au niveau Expert, des intrus (mauvaises pratiques) sont mêlés aux
   étapes : il ne faut pas les toucher.
   Les séquences sont dans sequences.js (ne rien changer ici pour
   modifier le contenu).
   ===================================================================== */

(function () {
  const { melanger, echapper, stockage, Chrono, sons, htmlRegles } = window.Commun;
  const $ = (id) => document.getElementById(id);
  const LETTRES = "ABCDEFGHIJKLMNOP";

  const POINTS_ETAPE = 10;       // par étape trouvée
  const BONUS_SERIE = 2;         // par étape déjà enchaînée sans erreur (plafonné)
  const SERIE_MAX = 5;
  const BONUS_PARFAIT = 30;      // séquence sans aucune erreur
  const BONUS_TEMPS_MAX = 30;    // selon le temps restant (si chrono)
  const ERREURS_AVANT_INDICE = 2;

  let partie = null;
  let chrono = null;
  let correction = null;

  /* ---------------- Préparation d'une séquence ---------------- */
  /* Chaque vraie étape reçoit un "rang" : deux étapes interchangeables
     ont le même rang. Les intrus n'ont pas de rang. */
  function preparer(seq) {
    const cartes = [];
    let rang = 0;
    seq.etapes.forEach((e, i) => {
      if (!(i > 0 && e.interchangeableAvecPrecedente)) rang = i;
      cartes.push({ id: "e" + i, texte: e.texte, vrai: true, rang, etape: e });
    });
    (seq.intrus || []).forEach((x, i) => cartes.push({ id: "x" + i, texte: x.texte, vrai: false, rang: null, etape: x }));
    melanger(cartes).forEach((c, i) => { c.lettre = LETTRES[i]; });
    return cartes;
  }

  function etoilesPour(fautes) {
    return fautes === 0 ? 3 : fautes <= 2 ? 2 : fautes <= 5 ? 1 : 0;
  }
  function htmlEtoiles(n) {
    return [0, 1, 2].map(i => `<span class="${i < n ? "" : "eteinte"}">⭐</span>`).join("");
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
      niveau, seqs, index: 0, score: 0, serie: 0, serieMax: 0,
      avecChrono: $("opt-chrono").checked,
      resultats: [] // { seq, erreurs: [{ choisie, attendue }], reveles, points, etoiles, tempsEcoule }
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

  /* ---------------- Séquence en cours ---------------- */
  function afficherSequence() {
    const seq = partie.seqs[partie.index];
    const cartes = preparer(seq);
    partie.courant = {
      seq, cartes,
      vraies: cartes.filter(c => c.vrai).sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1))),
      placees: [],          // cartes trouvées, dans l'ordre
      intrusTouches: [],    // intrus touchés par erreur
      erreurs: [],          // { choisie, attendue }
      erreursDeSuite: 0,
      reveles: 0,
      revelees: new Set(),  // étapes montées automatiquement à la fin du temps
      points: 0,
      fini: false
    };

    $("hud-question").textContent = (partie.index + 1) + "/" + partie.seqs.length;
    majHud();

    const nbIntrus = (seq.intrus || []).length;
    $("zone-sequence").innerHTML = `
      <div class="pop">
        <div class="entete-seq">
          <span class="badge">Niveau ${seq.niveau}</span>
          <span class="badge badge-modele">📱 ${echapper(seq.modele)}</span>
          ${nbIntrus ? `<span class="badge badge-alerte">⚠ ${nbIntrus} intrus cachés : ne les touchez pas !</span>` : ""}
        </div>
        <h2>${echapper(seq.titre)}</h2>
        <div class="plateau">
          <div class="colonne-demontage">
            <div class="carte-titre">Votre démontage <span id="compteur-etapes" class="compteur"></span></div>
            <div class="progression" id="progression"></div>
            <ol class="pistes" id="pistes"></ol>
          </div>
          <div class="colonne-choix">
            <div class="question-suivante" id="question-suivante">Quelle est la 1ʳᵉ étape ?</div>
            <div class="message-jeu" id="message-jeu" aria-live="polite"></div>
            <div class="reserve" id="reserve"></div>
          </div>
        </div>
        <div id="fin-sequence"></div>
      </div>`;
    rendre();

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
      }, () => terminerSequence(true));
      $("hud-chrono").textContent = duree;
      $("chrono-barre").firstElementChild.style.width = "100%";
      $("chrono-barre").classList.remove("moyen", "urgent");
      chrono.demarrer();
    } else {
      chrono = null;
    }
  }

  /* Rangs encore attendus : la ou les cartes qu'on peut toucher maintenant */
  function cartesAttendues() {
    const c = partie.courant;
    const restantes = c.vraies.filter(v => !c.placees.includes(v));
    if (!restantes.length) return [];
    const rangMin = Math.min(...restantes.map(v => v.rang));
    return restantes.filter(v => v.rang === rangMin);
  }

  function rendre() {
    const c = partie.courant;
    const total = c.vraies.length;
    const n = c.placees.length;
    const attendues = c.fini ? [] : cartesAttendues();
    const indice = !c.fini && c.erreursDeSuite >= ERREURS_AVANT_INDICE;

    $("compteur-etapes").textContent = n + "/" + total;
    $("progression").innerHTML = `<div style="width:${(n / total) * 100}%"></div>`;

    // Pistes : étapes trouvées + case "?" pour la suivante + cases vides
    $("pistes").classList.toggle("complet", c.fini);
    $("pistes").innerHTML = c.vraies.map((_, i) => {
      if (i < n) {
        const p = c.placees[i];
        const regle = p.etape.regle ? ` <span class="badge badge-regle">🛡️ Règle ${p.etape.regle}</span>` : "";
        return `<li class="piste remplie${c.revelees.has(p.id) ? " revelee" : ""}${i === n - 1 && c.animer ? " derniere" : ""}${i === n - 1 ? " recente" : ""}"><span class="num">${i + 1}</span><span class="texte">${echapper(p.texte)}${regle}</span></li>`;
      }
      if (i === n && !c.fini) return `<li class="piste prochaine"><span class="num">${i + 1}</span><span class="texte">?</span></li>`;
      return `<li class="piste vide"><span class="num">${i + 1}</span><span class="texte"></span></li>`;
    }).join("");

    // Réserve : cartes à toucher (une lettre chacune)
    $("reserve").innerHTML = c.cartes.map(x => {
      if (c.placees.includes(x)) return "";
      const intrusTouche = c.intrusTouches.includes(x);
      const intrusEcarte = c.fini && !x.vrai && !intrusTouche;
      const classe = intrusTouche ? " intrus-touche" : intrusEcarte ? " intrus-ecarte" : (indice && attendues.includes(x)) ? " indice" : "";
      const desactive = c.fini || intrusTouche;
      return `<button class="carte-choix${classe}" type="button" data-id="${x.id}"${desactive ? " disabled" : ""}>
        <span class="lettre">${intrusTouche || intrusEcarte ? "✖" : x.lettre}</span>
        <span class="texte">${echapper(x.texte)}${intrusTouche ? '<span class="note-carte">Intrus !</span>' : intrusEcarte ? '<span class="note-carte ok">Intrus évité 👍</span>' : ""}</span>
      </button>`;
    }).join("");

    $("question-suivante").textContent = c.fini ? "Séquence terminée !" :
      n === 0 ? "Quelle est la 1ʳᵉ étape ?" : `Et ensuite ? Étape n°${n + 1}`;
    $("question-suivante").classList.toggle("cache", c.fini);
  }

  function message(html, type) {
    const m = $("message-jeu");
    m.className = "message-jeu " + (type || "");
    m.innerHTML = html;
    void m.offsetWidth;
    m.classList.add("visible");
  }

  /* ---------------- Toucher une carte ---------------- */
  function choisir(id) {
    const c = partie && partie.courant;
    if (!c || c.fini) return;
    if (chrono && chrono.enPause) return;
    const carte = c.cartes.find(x => x.id === id);
    if (!carte || c.placees.includes(carte) || c.intrusTouches.includes(carte)) return;

    const attendues = cartesAttendues();
    if (attendues.includes(carte)) {
      // ✅ Bonne étape
      c.placees.push(carte);
      c.animer = true;
      c.erreursDeSuite = 0;
      partie.serie++;
      partie.serieMax = Math.max(partie.serieMax, partie.serie);
      const gain = POINTS_ETAPE + BONUS_SERIE * Math.min(partie.serie - 1, SERIE_MAX);
      c.points += gain;
      partie.score += gain;
      sons.bon();
      const r = carte.etape.regle;
      message(r ? `🛡️ <b>Règle de sécurité n°${r} respectée !</b> +${gain}` :
        `✅ <b>${["Bien vu !", "Exact !", "Parfait !", "Oui !", "Bravo !"][c.placees.length % 5]}</b> +${gain}${partie.serie >= 3 ? ` · série ×${partie.serie} 🔥` : ""}`, "ok");
      rendre();
      majHud();
      if (c.placees.length === c.vraies.length) terminerSequence(false);
    } else {
      // ❌ Erreur
      c.erreursDeSuite++;
      c.animer = false;
      c.erreurs.push({ choisie: carte, attendue: attendues[0] });
      partie.serie = 0;
      sons.mauvais();
      if (!carte.vrai) {
        c.intrusTouches.push(carte);
        message(`✖ <b>Intrus !</b> ${echapper(carte.etape.pourquoi || "Cette étape ne fait pas partie d'une bonne réparation.")}`, "ko");
      } else {
        message(`❌ <b>Pas encore !</b> Cette étape vient plus tard.${c.erreursDeSuite >= ERREURS_AVANT_INDICE ? " 💡 Indice : la bonne carte clignote." : ""}`, "ko");
      }
      rendre();
      majHud();
      const bouton = document.querySelector(`.carte-choix[data-id="${id}"]`);
      if (bouton) { bouton.classList.add("secousse", "faux"); setTimeout(() => bouton.classList.remove("secousse", "faux"), 450); }
    }
  }

  /* ---------------- Fin d'une séquence ---------------- */
  function terminerSequence(tempsEcoule) {
    const c = partie.courant;
    if (!c || c.fini) return;
    c.fini = true;
    if (chrono) chrono.arreter();

    // Temps écoulé : on révèle les étapes manquantes
    if (tempsEcoule) {
      c.vraies.forEach(v => { if (!c.placees.includes(v)) { c.placees.push(v); c.revelees.add(v.id); c.reveles++; } });
      c.placees.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
      partie.serie = 0;
    }

    let bonusParfait = 0, bonusTemps = 0;
    if (!tempsEcoule && c.erreurs.length === 0) bonusParfait = BONUS_PARFAIT;
    if (!tempsEcoule && chrono) bonusTemps = Math.round(BONUS_TEMPS_MAX * (chrono.restant / dureeChrono(c.seq)));
    c.points += bonusParfait + bonusTemps;
    partie.score += bonusParfait + bonusTemps;
    const etoiles = etoilesPour(c.erreurs.length + c.reveles);

    partie.resultats.push({ seq: c.seq, erreurs: c.erreurs.slice(), reveles: c.reveles, points: c.points, etoiles, tempsEcoule });
    majHud();
    rendre();
    $("message-jeu").className = "message-jeu";
    if (tempsEcoule) sons.mauvais(); else sons.fin();

    const derniere = partie.index === partie.seqs.length - 1;
    const titre = tempsEcoule ? "⏰ Temps écoulé !" : c.erreurs.length === 0 ? "Sans aucune erreur !" :
      `Terminé avec ${c.erreurs.length} erreur${c.erreurs.length > 1 ? "s" : ""}`;
    const bonus = [bonusParfait ? `parfait +${bonusParfait}` : "", bonusTemps ? `rapidité +${bonusTemps}` : ""].filter(Boolean).join(" · ");
    $("fin-sequence").innerHTML = `
      <div class="carte centre pop espace-haut bilan-sequence">
        <div class="etoiles">${htmlEtoiles(etoiles)}</div>
        <h2>${titre}</h2>
        <p class="doux">+${c.points} pts${bonus ? " (" + bonus + ")" : ""}${tempsEcoule ? ` · ${c.reveles} étape${c.reveles > 1 ? "s" : ""} révélée${c.reveles > 1 ? "s" : ""}` : ""}</p>
        <div class="encadre" style="text-align:left"><strong>💡 À retenir</strong>${echapper(c.seq.explication)}</div>
        ${c.seq.vente ? `<div class="encadre encadre-vente" style="text-align:left"><strong>💬 Levier de vente</strong>${echapper(c.seq.vente)}</div>` : ""}
        <div class="ligne-boutons">
          <button class="btn btn-primaire btn-grand" id="btn-suivant" type="button">${derniere ? "Voir mon score 🏁" : "Séquence suivante →"}</button>
        </div>
      </div>`;
    $("btn-suivant").addEventListener("click", suivant);
    $("btn-suivant").focus({ preventScroll: true });
    $("fin-sequence").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function majHud() {
    $("hud-score").textContent = partie.score;
    $("hud-combo").textContent = "×" + partie.serie;
  }

  function suivant() {
    if (!partie || !partie.courant || !partie.courant.fini) return;
    if (partie.index < partie.seqs.length - 1) { partie.index++; afficherSequence(); }
    else terminer();
  }

  /* ---------------- Pause ---------------- */
  function basculerPause() {
    if (!partie || !chrono || partie.courant.fini) return;
    const voile = $("voile-pause");
    if (chrono.enPause) { chrono.reprendre(); voile.classList.add("cache"); }
    else { chrono.pause(); voile.classList.remove("cache"); $("btn-reprendre").focus(); }
  }

  /* ---------------- Fin de partie ---------------- */
  function terminer() {
    const r = partie.resultats;
    const totalEtoiles = r.reduce((s, x) => s + x.etoiles, 0);
    const ratio = r.length ? totalEtoiles / (3 * r.length) : 0;
    const etoiles = ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : ratio >= 0.3 ? 1 : 0;
    const titres = ["Encore un peu d'entraînement !", "Apprenti technicien", "Technicien confirmé", "Expert du démontage !"];
    const erreurs = r.reduce((s, x) => s + x.erreurs.length, 0);

    $("fin-etoiles").innerHTML = htmlEtoiles(etoiles);
    $("fin-titre").textContent = titres[etoiles];
    $("fin-score").textContent = partie.score + " pts";
    $("fin-detail").textContent = `${totalEtoiles} ⭐ sur ${3 * r.length} · ${erreurs} erreur${erreurs > 1 ? "s" : ""} · meilleure série ×${partie.serieMax}`;

    const cle = "demontage.record." + partie.niveau;
    const record = stockage.lire(cle, null);
    const nouveau = record === null || partie.score > record;
    if (nouveau) stockage.ecrire(cle, partie.score);
    $("fin-record").classList.toggle("cache", !(nouveau && partie.score > 0));

    $("fin-recap").innerHTML = r.map((x, i) => `
      <div class="recap-ligne">
        <span class="mini-etoiles">${htmlEtoiles(x.etoiles)}</span>
        <span class="titre">${i + 1}. ${echapper(x.seq.titre)} <span class="doux petit">· ${echapper(x.seq.modele)}${x.erreurs.length ? ` · ${x.erreurs.length} erreur${x.erreurs.length > 1 ? "s" : ""}` : ""}</span></span>
        <span class="pts">+${x.points}</span>
      </div>`).join("");

    sons.fin();
    afficher("ecran-fin");
    initAccueil();
  }

  /* ---------------- Bon ordre (correction et fiches) ---------------- */
  function htmlBonOrdre(seq) {
    const lignes = seq.etapes.map((e, i) => {
      const libre = i > 0 && e.interchangeableAvecPrecedente;
      const regle = e.regle ? `<span class="badge badge-regle" title="${echapper(window.CONTENU.regles[e.regle - 1])}">🛡️ Règle ${e.regle}</span>` : "";
      return `<li class="bon-ordre-ligne${libre ? " libre" : ""}">
        <span class="num">${i + 1}</span>
        <span class="texte">${echapper(e.texte)} ${regle}
          ${libre ? '<span class="note-libre">↕ peut se faire avant ou après l\'étape précédente</span>' : ""}
          ${e.pourquoi ? `<span class="pourquoi">${echapper(e.pourquoi)}</span>` : ""}
          ${e.aValider ? `<span class="pourquoi valider">⚠ À valider : ${echapper(e.aValider)}</span>` : ""}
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

    let bilan = "";
    if (r.erreurs) {
      const lignes = r.erreurs.map(e => e.choisie.vrai
        ? `<li>❌ Vous avez choisi « ${echapper(e.choisie.texte)} » (étape n°${e.choisie.rang + 1}) alors que c'était le tour de « ${echapper(e.attendue.texte)} » (étape n°${e.attendue.rang + 1}).</li>`
        : `<li>✖ Vous avez touché l'intrus « ${echapper(e.choisie.texte)} ».</li>`).join("");
      bilan = `<div class="carte">
          <div class="carte-titre">Votre partie</div>
          <div class="etoiles petites">${htmlEtoiles(r.etoiles)}</div>
          ${r.erreurs.length ? `<ul class="liste-erreurs">${lignes}</ul>` : '<p class="doux">Aucune erreur : séquence parfaite. 👏</p>'}
          ${r.reveles ? `<p class="doux">⏰ ${r.reveles} étape${r.reveles > 1 ? "s" : ""} révélée${r.reveles > 1 ? "s" : ""} à la fin du temps.</p>` : ""}
        </div>`;
    }

    $("zone-correction").innerHTML = `
      <div class="pop">
        <div class="entete-seq">
          <span class="badge">Niveau ${seq.niveau}</span>
          <span class="badge badge-modele">📱 ${echapper(seq.modele)}</span>
        </div>
        <h2>${echapper(seq.titre)}</h2>
        <div class="${bilan ? "grille-2" : ""}">
          <div class="carte">
            <div class="carte-titre">Le bon ordre</div>
            ${htmlBonOrdre(seq)}
          </div>
          ${bilan}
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

  /* ---------------- Clavier (pratique en projection : la salle annonce une lettre) ---------------- */
  function clavier(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const enJeu = !$("ecran-jeu").classList.contains("cache");
    const enCorr = !$("ecran-correction").classList.contains("cache");
    if (enJeu && partie && partie.courant) {
      const c = partie.courant;
      if (k === "p" && !c.fini) { basculerPause(); e.preventDefault(); return; }
      if (chrono && chrono.enPause) return;
      if (!c.fini && k.length === 1) {
        const carte = c.cartes.find(x => x.lettre.toLowerCase() === k);
        if (carte) { choisir(carte.id); e.preventDefault(); }
      } else if (c.fini && k === "enter" && document.activeElement && document.activeElement.id !== "btn-suivant") {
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
    $("zone-sequence").addEventListener("click", (e) => {
      const b = e.target.closest(".carte-choix");
      if (b && !b.disabled) choisir(b.dataset.id);
    });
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
