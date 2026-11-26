/* =====================================================================
   LOGIQUE DU JEU : niveaux, chrono, score, combo, fin de partie,
   mode correction et fiches formateur.
   Les questions sont dans scenarios.js (ne rien changer ici pour
   modifier le contenu).
   ===================================================================== */

(function () {
  const { melanger, echapper, stockage, Chrono, sons, htmlRegles, htmlEntonnoir } = window.Commun;
  const $ = (id) => document.getElementById(id);
  const LETTRES = ["A", "B", "C", "D"];

  const POINTS_BONNE = 100;
  const BONUS_TEMPS_MAX = 50;
  const BONUS_COMBO = 20;

  /* État de la partie */
  let partie = null;
  let chrono = null;
  let appareil = null;
  let correction = null;

  /* ---------------- Navigation entre écrans ---------------- */
  function afficher(ecran) {
    ["ecran-accueil", "ecran-jeu", "ecran-fin", "ecran-correction"].forEach(id => $(id).classList.toggle("cache", id !== ecran));
    window.scrollTo({ top: 0 });
  }
  function arreterAppareil() { if (appareil) { appareil.debrancher(); appareil = null; } }

  /* ---------------- Accueil ---------------- */
  function initAccueil() {
    const liste = $("liste-niveaux");
    const niveaux = window.NIVEAUX.slice();
    niveaux.push({ num: 0, nom: "Parcours complet", desc: "Tous les cas, du débutant à l'expert.", chrono: null });
    liste.innerHTML = niveaux.map(n => {
      const nb = window.SCENARIOS.filter(s => n.num === 0 || s.niveau === n.num).length;
      const record = stockage.lire("ampermetre.record." + n.num, null);
      return `<button class="niveau-carte" type="button" data-niveau="${n.num}">
        <span class="nom">${n.num ? "Niveau " + n.num + " · " : "★ "}${echapper(n.nom)}</span>
        <span class="desc">${echapper(n.desc)}</span>
        <span class="desc" style="display:block;margin-top:6px">${nb} cas${record !== null ? " · record : " + record + " pts" : ""}</span>
      </button>`;
    }).join("");
    liste.querySelectorAll("[data-niveau]").forEach(b => b.addEventListener("click", () => demarrer(Number(b.dataset.niveau))));
    $("accueil-regles").innerHTML = htmlRegles();
    $("accueil-entonnoir").innerHTML = htmlEntonnoir(-1);
  }

  /* ---------------- Démarrage d'une partie ---------------- */
  function demarrer(niveau) {
    let cas = window.SCENARIOS.filter(s => niveau === 0 || s.niveau === niveau);
    if ($("opt-melange").checked) {
      // Mélange à l'intérieur de chaque niveau pour garder une progression en parcours complet
      cas = [1, 2, 3].flatMap(n => melanger(cas.filter(s => s.niveau === n)));
    }
    partie = {
      niveau,
      cas,
      index: 0,
      score: 0,
      combo: 0,
      comboMax: 0,
      avecChrono: $("opt-chrono").checked,
      reponses: [] // { scenario, ordre, choisie (index dans ordre ou -1), correcte, points }
    };
    $("hud-bloc-chrono").classList.toggle("cache", !partie.avecChrono);
    $("chrono-barre").classList.toggle("cache", !partie.avecChrono);
    afficher("ecran-jeu");
    afficherQuestion();
  }

  function dureeChrono(scenario) {
    const n = window.NIVEAUX.find(x => x.num === scenario.niveau);
    return n ? n.chrono : 40;
  }

  /* ---------------- Rendu d'un cas (partagé jeu / correction) ---------------- */
  function htmlCas(s) {
    const fiche = `
      <div class="carte">
        <div class="carte-titre">Le client dit</div>
        <div class="bulle-client">${echapper(s.client)}</div>
        <div class="carte-titre">Vous constatez</div>
        <ul class="constats">${s.constats.map(c => `<li>${echapper(c)}</li>`).join("")}</ul>
      </div>`;
    if (!s.mesure) return `<div>${fiche}</div>`;
    return `<div class="grille-2">${fiche}<div class="zone-appareil"></div></div>`;
  }

  function brancherAppareil(conteneurParent, s) {
    arreterAppareil();
    const zone = conteneurParent.querySelector(".zone-appareil");
    if (zone && s.mesure) {
      appareil = window.Amperemetre(zone);
      appareil.brancher(s.mesure);
    }
  }

  /* ---------------- Question en cours ---------------- */
  function afficherQuestion() {
    const s = partie.cas[partie.index];
    const ordre = melanger(s.reponses.map((_, i) => i));
    partie.courant = { scenario: s, ordre, repondu: false };

    $("hud-question").textContent = (partie.index + 1) + "/" + partie.cas.length;
    majHud();

    const zone = $("zone-cas");
    zone.innerHTML = `
      <div class="pop">
        <div style="margin-bottom:10px"><span class="badge">Niveau ${s.niveau}</span> <span class="badge">Cas ${partie.index + 1}</span></div>
        ${htmlCas(s)}
        <div class="question-texte">${echapper(s.question)}</div>
        <div class="choix-liste" id="choix-liste">
          ${ordre.map((iRep, pos) => `<button class="choix" type="button" data-pos="${pos}">
              <span class="touche">${LETTRES[pos]}</span><span>${echapper(s.reponses[iRep].texte)}</span></button>`).join("")}
        </div>
        <div class="retour" id="retour"></div>
      </div>`;
    brancherAppareil(zone, s);
    zone.querySelectorAll("#choix-liste .choix").forEach(b => b.addEventListener("click", () => repondre(Number(b.dataset.pos))));

    if (chrono) chrono.arreter();
    if (partie.avecChrono) {
      const duree = dureeChrono(s);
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
      }, () => repondre(-1));
      $("hud-chrono").textContent = duree;
      $("chrono-barre").firstElementChild.style.width = "100%";
      $("chrono-barre").classList.remove("moyen", "urgent");
      chrono.demarrer();
    } else {
      chrono = null;
    }
  }

  function majHud() {
    $("hud-score").textContent = partie.score;
    $("hud-combo").textContent = "×" + partie.combo;
  }

  function repondre(pos) {
    const c = partie.courant;
    if (!c || c.repondu) return;
    if (chrono && chrono.enPause) return;
    c.repondu = true;
    if (chrono) chrono.arreter();

    const s = c.scenario;
    const correcte = pos >= 0 && s.reponses[c.ordre[pos]].correcte;
    let points = 0;
    if (correcte) {
      partie.combo++;
      partie.comboMax = Math.max(partie.comboMax, partie.combo);
      const bonusTemps = chrono ? Math.round(BONUS_TEMPS_MAX * (chrono.restant / dureeChrono(s))) : 0;
      const bonusCombo = partie.combo > 1 ? BONUS_COMBO * (partie.combo - 1) : 0;
      points = POINTS_BONNE + bonusTemps + bonusCombo;
      partie.score += points;
      sons.bon();
    } else {
      partie.combo = 0;
      sons.mauvais();
    }
    partie.reponses.push({ scenario: s, ordre: c.ordre, choisie: pos, correcte, points });
    majHud();

    // Affichage des bonnes / mauvaises réponses
    const boutons = document.querySelectorAll("#choix-liste .choix");
    boutons.forEach((b, p) => {
      b.disabled = true;
      const juste = s.reponses[c.ordre[p]].correcte;
      if (juste) b.classList.add("bonne");
      else if (p === pos) b.classList.add("mauvaise");
      else b.classList.add("estompe");
    });
    if (!correcte) $("choix-liste").classList.add("secousse");

    const bonne = s.reponses.find(r => r.correcte);
    const choisie = pos >= 0 ? s.reponses[c.ordre[pos]] : null;
    const derniere = partie.index === partie.cas.length - 1;
    $("retour").innerHTML = `
      <div class="encadre ${correcte ? "encadre-ok" : "encadre-ko"} pop">
        <strong>${correcte ? "✅ Bonne réponse ! +" + points + " pts" : pos < 0 ? "⏰ Temps écoulé !" : "❌ Pas tout à fait…"}</strong>
        ${echapper(correcte ? bonne.pourquoi : (choisie ? choisie.pourquoi + " " : "") + "Bonne réponse : " + bonne.texte)}
      </div>
      ${s.securite ? `<div class="encadre encadre-securite"><strong>🛡️ Sécurité</strong>${echapper(s.securite)}</div>` : ""}
      <div class="ligne-boutons">
        <button class="btn btn-primaire btn-grand" id="btn-suivant" type="button">${derniere ? "Voir mon score 🏁" : "Cas suivant →"}</button>
      </div>`;
    $("btn-suivant").addEventListener("click", suivant);
    $("btn-suivant").focus({ preventScroll: true });
    $("retour").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function suivant() {
    if (!partie || !partie.courant || !partie.courant.repondu) return;
    if (partie.index < partie.cas.length - 1) {
      partie.index++;
      afficherQuestion();
    } else {
      terminer();
    }
  }

  /* ---------------- Pause ---------------- */
  function basculerPause() {
    if (!partie || !chrono || partie.courant.repondu) return;
    const voile = $("voile-pause");
    if (chrono.enPause) { chrono.reprendre(); voile.classList.add("cache"); }
    else { chrono.pause(); voile.classList.remove("cache"); $("btn-reprendre").focus(); }
  }

  /* ---------------- Fin de partie ---------------- */
  function terminer() {
    arreterAppareil();
    const nbBonnes = partie.reponses.filter(r => r.correcte).length;
    const total = partie.cas.length;
    const ratio = nbBonnes / total;
    const etoiles = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : ratio >= 0.3 ? 1 : 0;
    const titres = ["Encore un peu d'entraînement !", "Apprenti diagnostiqueur", "Technicien confirmé", "Expert du diagnostic !"];

    $("fin-etoiles").innerHTML = [0, 1, 2].map(i => `<span class="${i < etoiles ? "" : "eteinte"}">⭐</span>`).join("");
    $("fin-titre").textContent = titres[etoiles];
    $("fin-score").textContent = partie.score + " pts";
    $("fin-detail").textContent = `${nbBonnes} bonne${nbBonnes > 1 ? "s" : ""} réponse${nbBonnes > 1 ? "s" : ""} sur ${total} · meilleur combo ×${partie.comboMax}`;

    const cle = "ampermetre.record." + partie.niveau;
    const record = stockage.lire(cle, null);
    const nouveau = record === null || partie.score > record;
    if (nouveau) stockage.ecrire(cle, partie.score);
    $("fin-record").classList.toggle("cache", !(nouveau && partie.score > 0));

    $("fin-recap").innerHTML = partie.reponses.map((r, i) => `
      <div class="recap-ligne">
        <span>${r.correcte ? "✅" : r.choisie < 0 ? "⏰" : "❌"}</span>
        <span class="titre">${i + 1}. ${echapper(r.scenario.titre)}</span>
        <span class="pts">${r.points ? "+" + r.points : "0"}</span>
      </div>`).join("");

    sons.fin();
    afficher("ecran-fin");
    initAccueil(); // met à jour les records affichés
  }

  /* ---------------- Mode correction / fiches formateur ---------------- */
  function ouvrirCorrection(elements) {
    correction = { elements, index: 0 };
    afficher("ecran-correction");
    afficherCorrection();
  }

  function afficherCorrection() {
    const { elements, index } = correction;
    const r = elements[index];
    const s = r.scenario;
    const ordre = r.ordre || s.reponses.map((_, i) => i);
    $("corr-position").textContent = (index + 1) + "/" + elements.length;
    $("corr-prec").disabled = index === 0;
    $("corr-suiv").textContent = index === elements.length - 1 ? "Terminer ✓" : "Suivant →";

    const statut = r.choisie === undefined ? "" :
      r.correcte ? '<span class="badge badge-ok">✅ Réussi</span>' :
      r.choisie < 0 ? '<span class="badge badge-ko">⏰ Temps écoulé</span>' : '<span class="badge badge-ko">❌ Raté</span>';

    const zone = $("zone-correction");
    zone.innerHTML = `
      <div class="pop">
        <div style="margin-bottom:10px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <span class="badge">Niveau ${s.niveau}</span> ${statut}
        </div>
        <h2>${echapper(s.titre)}</h2>
        ${htmlCas(s)}
        <div class="question-texte">${echapper(s.question)}</div>
        <div class="corr-reponse">
          ${ordre.map((iRep, pos) => {
            const rep = s.reponses[iRep];
            const choisie = r.choisie === pos;
            const classe = rep.correcte ? "bonne" : choisie ? "mauvaise" : "estompe";
            const etiquette = rep.correcte ? "Bonne réponse" : choisie ? "Votre réponse" : "";
            return `<div class="choix ${classe}"><span class="touche">${LETTRES[pos]}</span>
              <span>${echapper(rep.texte)}<span class="pourquoi">${echapper(rep.pourquoi)}</span></span>
              ${etiquette ? `<span class="corr-etiquette">${etiquette}</span>` : ""}</div>`;
          }).join("")}
        </div>

        <div class="grille-2 espace-haut">
          <div>
            <div class="encadre"><strong>💡 À retenir</strong>${echapper(s.explication)}</div>
            ${s.securite ? `<div class="encadre encadre-securite"><strong>🛡️ Sécurité</strong>${echapper(s.securite)}</div>` : ""}
            ${s.vente ? `<div class="encadre encadre-vente"><strong>💬 Levier de vente</strong>${echapper(s.vente)}</div>` : ""}
            ${s.aValider ? `<div class="encadre encadre-valider"><strong>⚠ Pour le formateur — à valider</strong>${echapper(s.aValider)}</div>` : ""}
          </div>
          <div class="carte">
            <div class="carte-titre">Étape de l'entonnoir</div>
            ${htmlEntonnoir(s.entonnoir)}
          </div>
        </div>
        ${s.mesure ? '<p class="petit doux centre espace-haut">Les valeurs de courant sont indicatives : elles varient selon le modèle, la batterie, le chargeur et l\'ampèremètre.</p>' : ""}
      </div>`;
    brancherAppareil(zone, s);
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
    arreterAppareil();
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
      if (!partie.courant.repondu) {
        const pos = ["1", "2", "3", "4"].indexOf(k) >= 0 ? ["1", "2", "3", "4"].indexOf(k) : ["a", "b", "c", "d"].indexOf(k);
        if (pos >= 0 && pos < partie.courant.ordre.length) { repondre(pos); e.preventDefault(); }
      } else if (k === "enter" && document.activeElement && document.activeElement.id !== "btn-suivant") {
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
    $("btn-pause").addEventListener("click", basculerPause);
    $("btn-reprendre").addEventListener("click", basculerPause);
    $("btn-rejouer").addEventListener("click", () => demarrer(partie.niveau));
    $("btn-accueil").addEventListener("click", () => afficher("ecran-accueil"));
    $("btn-correction").addEventListener("click", () => {
      ouvrirCorrection(partie.reponses);
      correction.depuisPartie = true;
    });
    $("btn-fiches").addEventListener("click", () => {
      ouvrirCorrection(window.SCENARIOS.slice().sort((a, b) => a.niveau - b.niveau).map(s => ({ scenario: s })));
    });
    $("corr-prec").addEventListener("click", () => correctionNaviguer(-1));
    $("corr-suiv").addEventListener("click", () => correctionNaviguer(1));
    $("corr-quitter").addEventListener("click", quitterCorrection);
    document.addEventListener("keydown", clavier);
  }

  init();
})();
