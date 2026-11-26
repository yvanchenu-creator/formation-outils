/* =====================================================================
   LOGIQUE DU JEU « BONNE OU MAUVAISE SOUDURE »
   Niveaux, chrono, verdict puis défaut, score, combo, fin de partie,
   mode correction, fiches formateur et catalogue des défauts.
   Le contenu est dans cas.js, les dessins dans dessins.js (ne rien
   changer ici pour modifier le contenu).
   ===================================================================== */

(function () {
  const { melanger, echapper, stockage, Chrono, sons, htmlRegles, htmlEntonnoir } = window.Commun;
  const $ = (id) => document.getElementById(id);
  const DEFAUTS = window.DEFAUTS;

  const POINTS_VERDICT = 50;     // bonne / mauvaise juste
  const POINTS_DEFAUT = 50;      // bon défaut trouvé (ou soudure bonne reconnue)
  const BONUS_TEMPS_MAX = 30;    // si tout est juste, selon le temps restant
  const BONUS_COMBO = 10;        // par réponse parfaite enchaînée
  const LETTRES = ["A", "B", "C", "D"];

  let partie = null;
  let chrono = null;
  let correction = null;

  const nomDefaut = (cle) => (DEFAUTS[cle] ? DEFAUTS[cle].nom : cle);

  /* ---------------- Navigation entre écrans ---------------- */
  function afficher(ecran) {
    ["ecran-accueil", "ecran-jeu", "ecran-fin", "ecran-correction"].forEach(id => $(id).classList.toggle("cache", id !== ecran));
    window.scrollTo({ top: 0 });
  }

  /* ---------------- Accueil ---------------- */
  function initAccueil() {
    const niveaux = window.NIVEAUX.slice();
    niveaux.push({ num: 0, nom: "Parcours complet", desc: "Toutes les soudures, du débutant à l'expert." });
    $("liste-niveaux").innerHTML = niveaux.map(n => {
      const nb = window.CAS.filter(c => n.num === 0 || c.niveau === n.num).length;
      const record = stockage.lire("soudure.record." + n.num, null);
      const chronoTxt = n.chrono ? ` · ${n.chrono} s par soudure` : "";
      return `<button class="niveau-carte" type="button" data-niveau="${n.num}">
        <span class="nom">${n.num ? "Niveau " + n.num + " · " : "★ "}${echapper(n.nom)}</span>
        <span class="desc">${echapper(n.desc)}</span>
        <span class="desc" style="display:block;margin-top:6px">${nb} soudure${nb > 1 ? "s" : ""}${chronoTxt}${record !== null ? " · record : " + record + " pts" : ""}</span>
      </button>`;
    }).join("");
    $("liste-niveaux").querySelectorAll("[data-niveau]").forEach(b => b.addEventListener("click", () => demarrer(Number(b.dataset.niveau))));
    $("accueil-regles").innerHTML = htmlRegles();
    $("accueil-leviers").innerHTML = window.CONTENU.leviers.map(l => `<li>${echapper(l)}</li>`).join("");
    $("accueil-entonnoir").innerHTML = htmlEntonnoir(window.CONTENU.entonnoir.length - 1);
  }

  /* ---------------- Démarrage d'une partie ---------------- */
  function demarrer(niveau) {
    let liste = window.CAS.filter(c => niveau === 0 || c.niveau === niveau);
    if ($("opt-melange").checked) liste = [1, 2, 3].flatMap(n => melanger(liste.filter(c => c.niveau === n)));
    partie = {
      niveau, liste, index: 0, score: 0, combo: 0, comboMax: 0,
      avecChrono: $("opt-chrono").checked,
      resultats: [] // { cas, verdict, choixDefaut, options, eval, points, tempsEcoule }
    };
    $("hud-bloc-chrono").classList.toggle("cache", !partie.avecChrono);
    $("chrono-barre").classList.toggle("cache", !partie.avecChrono);
    afficher("ecran-jeu");
    afficherCas();
  }

  function dureeChrono(cas) {
    const n = window.NIVEAUX.find(x => x.num === cas.niveau);
    return n ? n.chrono : 30;
  }

  /* ---------------- Une soudure à juger ---------------- */
  function htmlLoupe(cas, annoter) {
    return `<div class="loupe">${window.Dessins.rendre(cas, { annoter })}<span class="marque-vue">🔍 ${echapper(window.Dessins.NOMS_VUES[cas.vue] || "")}</span></div>`;
  }

  function afficherCas() {
    const cas = partie.liste[partie.index];
    // Réponses proposées pour le défaut : le bon + les leurres, mélangés
    const options = melanger([cas.defaut].concat(cas.leurres || []).filter(k => k !== "bonne"));
    partie.courant = { cas, etape: "verdict", verdict: null, choixDefaut: null, options, fini: false };

    $("hud-question").textContent = (partie.index + 1) + "/" + partie.liste.length;
    majHud();

    $("zone-cas").innerHTML = `
      <div class="pop">
        <div class="entete-cas">
          <span class="badge">Niveau ${cas.niveau}</span>
          <span class="badge badge-vue">${echapper(window.Dessins.NOMS_VUES[cas.vue] || "")}</span>
        </div>
        <h2 class="cas-titre">${echapper(cas.titre)}</h2>
        <p class="doux cas-contexte">${echapper(cas.contexte || "")}</p>
        <div id="zone-loupe">${htmlLoupe(cas, false)}</div>
        <div class="verdict" id="verdict">
          <button class="btn-verdict bonne-soudure" type="button" data-verdict="bonne"><span class="icone">👍</span>Bonne<span class="touche-txt">touche B</span></button>
          <button class="btn-verdict mauvaise-soudure" type="button" data-verdict="mauvaise"><span class="icone">👎</span>Mauvaise<span class="touche-txt">touche M</span></button>
        </div>
        <div id="zone-defaut"></div>
        <div class="retour" id="retour"></div>
      </div>`;
    $("verdict").querySelectorAll("[data-verdict]").forEach(b => b.addEventListener("click", () => choisirVerdict(b.dataset.verdict)));

    if (chrono) chrono.arreter();
    if (partie.avecChrono) {
      const duree = dureeChrono(cas);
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
      }, () => terminerCas(true));
      $("hud-chrono").textContent = duree;
      $("chrono-barre").firstElementChild.style.width = "100%";
      $("chrono-barre").classList.remove("moyen", "urgent");
      chrono.demarrer();
    } else {
      chrono = null;
    }
  }

  function bloque() {
    return !partie || !partie.courant || partie.courant.fini || (chrono && chrono.enPause);
  }

  /* Étape 1 : bonne ou mauvaise */
  function choisirVerdict(v) {
    const c = partie && partie.courant;
    if (bloque() || c.etape !== "verdict") return;
    c.verdict = v;
    $("verdict").querySelectorAll("[data-verdict]").forEach(b => {
      b.disabled = true;
      b.classList.toggle("choisi", b.dataset.verdict === v);
    });
    // Si la soudure est réellement mauvaise et qu'on l'a vu : on demande le défaut
    if (v === "mauvaise" && c.cas.defaut !== "bonne") {
      c.etape = "defaut";
      $("zone-defaut").innerHTML = `
        <div class="question-defaut pop">
          <h3>Bien vu ! Quel est le défaut ?</h3>
          <div class="choix-liste">${c.options.map((k, i) => `
            <button class="choix" type="button" data-defaut="${k}"><span class="touche">${LETTRES[i]}</span><span>${echapper(nomDefaut(k))}</span></button>`).join("")}
          </div>
        </div>`;
      $("zone-defaut").querySelectorAll("[data-defaut]").forEach(b => b.addEventListener("click", () => choisirDefaut(b.dataset.defaut)));
      sons.tic();
      const premier = $("zone-defaut").querySelector("[data-defaut]");
      if (premier) premier.focus({ preventScroll: true });
      $("zone-defaut").scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      terminerCas(false);
    }
  }

  /* Étape 2 : quel défaut */
  function choisirDefaut(k) {
    const c = partie && partie.courant;
    if (bloque() || c.etape !== "defaut") return;
    c.choixDefaut = k;
    terminerCas(false);
  }

  /* Évalue une réponse */
  function evaluer(cas, verdict, choixDefaut) {
    const estBonne = cas.defaut === "bonne";
    const verdictJuste = verdict !== null && (verdict === "bonne") === estBonne;
    const defautJuste = estBonne ? verdictJuste : (verdictJuste && choixDefaut === cas.defaut);
    return { estBonne, verdictJuste, defautJuste, parfait: verdictJuste && defautJuste };
  }

  function terminerCas(tempsEcoule) {
    const c = partie.courant;
    if (!c || c.fini) return;
    if (!tempsEcoule && chrono && chrono.enPause) return;
    c.fini = true;
    if (chrono) chrono.arreter();

    const res = evaluer(c.cas, c.verdict, c.choixDefaut);
    let points = (res.verdictJuste ? POINTS_VERDICT : 0) + (res.defautJuste ? POINTS_DEFAUT : 0);
    let bonusTemps = 0, bonusCombo = 0;
    if (res.parfait) {
      partie.combo++;
      partie.comboMax = Math.max(partie.comboMax, partie.combo);
      bonusTemps = chrono ? Math.round(BONUS_TEMPS_MAX * (chrono.restant / dureeChrono(c.cas))) : 0;
      bonusCombo = partie.combo > 1 ? BONUS_COMBO * (partie.combo - 1) : 0;
      points += bonusTemps + bonusCombo;
      sons.bon();
    } else {
      partie.combo = 0;
      sons.mauvais();
    }
    partie.score += points;
    partie.resultats.push({ cas: c.cas, verdict: c.verdict, choixDefaut: c.choixDefaut, options: c.options, eval: res, points, tempsEcoule });
    majHud();

    // Verrouille les boutons et colore les réponses
    $("verdict").querySelectorAll("[data-verdict]").forEach(b => {
      b.disabled = true;
      b.classList.toggle("choisi", b.dataset.verdict === c.verdict);
    });
    $("zone-defaut").querySelectorAll("[data-defaut]").forEach(b => {
      b.disabled = true;
      if (b.dataset.defaut === c.cas.defaut) b.classList.add("bonne");
      else if (b.dataset.defaut === c.choixDefaut) b.classList.add("mauvaise");
      else b.classList.add("estompe");
    });

    // Le dessin passe en mode correction (repères)
    $("zone-loupe").innerHTML = htmlLoupe(c.cas, true);
    if (!res.parfait) $("zone-loupe").classList.add("secousse");

    const bonneReponse = res.estBonne ? "C'était une bonne soudure." : "Défaut : " + nomDefaut(c.cas.defaut) + ".";
    let titre;
    if (res.parfait) titre = `✅ ${res.estBonne ? "Oui, bonne soudure !" : "Bien vu : " + nomDefaut(c.cas.defaut).toLowerCase() + " !"} +${points} pts`;
    else if (tempsEcoule && c.verdict === null) titre = `⏰ Temps écoulé ! ${bonneReponse}`;
    else if (tempsEcoule) titre = `⏰ Temps écoulé ! Bon verdict, mais il fallait trouver le défaut. +${points} pts`;
    else if (res.verdictJuste) titre = `🟠 Bon verdict, mauvais défaut. ${bonneReponse} +${points} pts`;
    else titre = `❌ ${res.estBonne ? "Non, cette soudure était bonne." : "Non, elle était mauvaise. " + bonneReponse}`;
    const detail = res.parfait
      ? `Verdict : ${POINTS_VERDICT} · défaut : ${POINTS_DEFAUT} · rapidité : +${bonusTemps}${bonusCombo ? " · combo : +" + bonusCombo : ""}`
      : "Les repères sur l'image montrent ce qu'il fallait voir.";
    const fiche = DEFAUTS[c.cas.defaut];
    const derniere = partie.index === partie.liste.length - 1;

    $("retour").innerHTML = `
      <div class="encadre ${res.parfait ? "encadre-ok" : "encadre-ko"} pop">
        <strong>${echapper(titre)}</strong>${echapper(detail)}
      </div>
      <div class="encadre"><strong>💡 À retenir</strong>${echapper(c.cas.explication)}</div>
      ${fiche && !res.estBonne ? `<div class="encadre"><strong>⚡ Risque pour le téléphone</strong>${echapper(fiche.risque)}</div>` : ""}
      <div class="ligne-boutons">
        <button class="btn btn-primaire btn-grand" id="btn-suivant" type="button">${derniere ? "Voir mon score 🏁" : "Soudure suivante →"}</button>
      </div>`;
    $("btn-suivant").addEventListener("click", suivant);
    $("btn-suivant").focus({ preventScroll: true });
    $("zone-loupe").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function majHud() {
    $("hud-score").textContent = partie.score;
    $("hud-combo").textContent = "×" + partie.combo;
  }

  function suivant() {
    if (!partie || !partie.courant || !partie.courant.fini) return;
    if (partie.index < partie.liste.length - 1) { partie.index++; afficherCas(); }
    else terminer();
  }

  /* ---------------- Pause (masque la soudure) ---------------- */
  function basculerPause() {
    if (!partie || !chrono || partie.courant.fini) return;
    const voile = $("voile-pause");
    const loupe = document.querySelector("#zone-loupe .loupe");
    if (chrono.enPause) { chrono.reprendre(); voile.classList.add("cache"); if (loupe) loupe.classList.remove("masquee"); }
    else { chrono.pause(); voile.classList.remove("cache"); if (loupe) loupe.classList.add("masquee"); $("btn-reprendre").focus(); }
  }

  /* ---------------- Fin de partie ---------------- */
  function terminer() {
    const n = partie.resultats.length;
    const parfaits = partie.resultats.filter(r => r.eval.parfait).length;
    const verdicts = partie.resultats.filter(r => r.eval.verdictJuste).length;
    const ratio = n ? parfaits / n : 0;
    const etoiles = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : ratio >= 0.4 ? 1 : 0;
    const titres = ["Encore un peu d'entraînement !", "Apprenti soudeur", "Œil de technicien", "Œil d'expert en micro-soudure !"];

    $("fin-etoiles").innerHTML = [0, 1, 2].map(i => `<span class="${i < etoiles ? "" : "eteinte"}">⭐</span>`).join("");
    $("fin-titre").textContent = titres[etoiles];
    $("fin-score").textContent = partie.score + " pts";
    $("fin-detail").textContent = `${parfaits} réponse${parfaits > 1 ? "s" : ""} parfaite${parfaits > 1 ? "s" : ""} sur ${n} · ${verdicts} bon${verdicts > 1 ? "s" : ""} verdict${verdicts > 1 ? "s" : ""} · meilleur combo ×${partie.comboMax}`;

    const cle = "soudure.record." + partie.niveau;
    const record = stockage.lire(cle, null);
    const nouveau = record === null || partie.score > record;
    if (nouveau) stockage.ecrire(cle, partie.score);
    $("fin-record").classList.toggle("cache", !(nouveau && partie.score > 0));

    // Défauts ratés (une seule fois chacun)
    const rates = [...new Set(partie.resultats.filter(r => !r.eval.parfait).map(r => r.cas.defaut))];
    $("fin-a-revoir-carte").classList.toggle("cache", rates.length === 0);
    $("fin-a-revoir").innerHTML = `<div class="a-revoir">${rates.map(k => `<span class="badge badge-ko">${echapper(nomDefaut(k))}</span>`).join("")}</div>
      <p class="petit doux espace-haut">Le mode correction reprend chaque soudure avec la fiche du défaut.</p>`;

    $("fin-recap").innerHTML = partie.resultats.map((r, i) => `
      <div class="recap-ligne">
        <span>${r.eval.parfait ? "✅" : r.tempsEcoule ? "⏰" : r.eval.verdictJuste ? "🟠" : "❌"}</span>
        <span class="titre">${i + 1}. ${echapper(r.cas.titre)} <span class="doux petit">· ${echapper(nomDefaut(r.cas.defaut))}</span></span>
        <span class="pts">+${r.points}</span>
      </div>`).join("");

    sons.fin();
    afficher("ecran-fin");
    initAccueil();
  }

  /* ---------------- Fiche d'un défaut ---------------- */
  function htmlFiche(cle) {
    const f = DEFAUTS[cle];
    if (!f) return "";
    return `<dl class="fiche-defaut">
      <dt>${cle === "bonne" ? "Ce qu'on voit" : "Comment le reconnaître"}</dt><dd>${echapper(f.signes)}</dd>
      ${cle === "bonne" ? "" : `<dt>Causes</dt><dd>${echapper(f.causes)}</dd>`}
      <dt>Risque</dt><dd>${echapper(f.risque)}</dd>
      <dt>${cle === "bonne" ? "Ensuite" : "Comment corriger"}</dt><dd>${echapper(f.remede)}</dd>
    </dl>`;
  }

  function htmlEncadres(securite, vente, aValider) {
    return `${securite ? `<div class="encadre encadre-securite"><strong>🛡️ Sécurité</strong>${echapper(securite)}</div>` : ""}
      ${vente ? `<div class="encadre encadre-vente"><strong>💬 Levier de vente</strong>${echapper(vente)}</div>` : ""}
      ${aValider.filter(Boolean).map(v => `<div class="encadre encadre-valider"><strong>⚠ Pour le formateur — à valider</strong>${echapper(v)}</div>`).join("")}`;
  }

  /* ---------------- Mode correction / fiches / catalogue ---------------- */
  function ouvrirCorrection(elements, mode) {
    correction = { elements, index: 0, mode };
    $("corr-etiquette").textContent = mode === "catalogue" ? "Catalogue" : mode === "fiches" ? "Fiches" : "Correction";
    afficher("ecran-correction");
    afficherCorrection();
  }

  function afficherCorrection() {
    const { elements, index, mode } = correction;
    const r = elements[index];
    $("corr-position").textContent = (index + 1) + "/" + elements.length;
    $("corr-prec").disabled = index === 0;
    $("corr-suiv").textContent = index === elements.length - 1 ? "Terminer ✓" : "Suivant →";

    if (mode === "catalogue") {
      const f = DEFAUTS[r.cle];
      $("zone-correction").innerHTML = `
        <div class="pop">
          <div class="entete-cas"><span class="badge ${r.cle === "bonne" ? "badge-ok" : "badge-ko"}">${r.cle === "bonne" ? "👍 Le modèle" : "👎 Défaut"}</span>
            ${r.cas ? `<span class="badge badge-vue">Exemple : ${echapper(r.cas.titre)}</span>` : ""}</div>
          <h2>${echapper(f.nom)}</h2>
          <div class="grille-2">
            <div>${r.cas ? htmlLoupe(r.cas, true) : ""}</div>
            <div class="carte">${htmlFiche(r.cle)}</div>
          </div>
          <div class="espace-haut">${htmlEncadres(f.securite, f.vente, [f.aValider])}</div>
        </div>`;
      return;
    }

    const cas = r.cas;
    const f = DEFAUTS[cas.defaut] || {};
    let statut = "";
    let reponses = "";
    if (r.eval) {
      statut = r.eval.parfait ? '<span class="badge badge-ok">✅ Parfait</span>'
        : `<span class="badge badge-ko">${r.tempsEcoule ? "⏰ " : ""}${r.eval.verdictJuste ? "Bon verdict, défaut raté" : "Mauvais verdict"}</span>`;
      const votreTxt = r.verdict === null ? "Pas de réponse"
        : r.verdict === "bonne" ? "👍 Bonne"
        : "👎 Mauvaise" + (r.choixDefaut ? " · " + nomDefaut(r.choixDefaut) : (r.eval.estBonne ? "" : " · défaut non choisi"));
      reponses = `<div class="reponses">
        <div class="reponse-bloc ${r.eval.parfait ? "juste" : "faux"}"><div class="etiquette">Votre réponse</div><div class="val">${echapper(votreTxt)}</div></div>
        <div class="reponse-bloc juste"><div class="etiquette">Bonne réponse</div><div class="val">${r.eval.estBonne ? "👍 Bonne soudure" : "👎 " + echapper(nomDefaut(cas.defaut))}</div></div>
      </div>`;
    } else {
      reponses = `<div class="reponses"><div class="reponse-bloc juste" style="grid-column:1/-1"><div class="etiquette">Bonne réponse</div><div class="val">${cas.defaut === "bonne" ? "👍 Bonne soudure" : "👎 " + echapper(nomDefaut(cas.defaut))}${cas.leurres ? ` <span class="doux petit">· autres choix proposés : ${cas.leurres.map(k => echapper(nomDefaut(k))).join(", ")}</span>` : ""}</div></div></div>`;
    }

    $("zone-correction").innerHTML = `
      <div class="pop">
        <div class="entete-cas">
          <span class="badge">Niveau ${cas.niveau}</span>
          <span class="badge badge-vue">${echapper(window.Dessins.NOMS_VUES[cas.vue] || "")}</span> ${statut}
        </div>
        <h2 class="cas-titre">${echapper(cas.titre)}</h2>
        <p class="doux cas-contexte">${echapper(cas.contexte || "")}</p>
        ${reponses}
        <div class="grille-2">
          <div>${htmlLoupe(cas, true)}</div>
          <div class="carte"><div class="carte-titre">${echapper(f.nom || "")}</div>${htmlFiche(cas.defaut)}</div>
        </div>
        <div class="espace-haut">
          <div class="encadre"><strong>💡 À retenir</strong>${echapper(cas.explication)}</div>
          ${htmlEncadres(cas.securite || f.securite, cas.vente || f.vente, [cas.aValider, f.aValider])}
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
    window.scrollTo({ top: 0 });
  }

  function quitterCorrection() {
    const mode = correction && correction.mode;
    correction = null;
    afficher(mode === "partie" ? "ecran-fin" : "ecran-accueil");
  }

  function ouvrirCatalogue() {
    const elements = Object.keys(DEFAUTS).map(cle => ({ cle, cas: window.CAS.find(c => c.defaut === cle) || null }));
    ouvrirCorrection(elements, "catalogue");
  }

  /* ---------------- Clavier (pratique en projection) ---------------- */
  function clavier(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const enJeu = !$("ecran-jeu").classList.contains("cache");
    const enCorr = !$("ecran-correction").classList.contains("cache");
    if (enJeu && partie && partie.courant) {
      const c = partie.courant;
      if (k === "p") { basculerPause(); e.preventDefault(); return; }
      if (chrono && chrono.enPause) return;
      if (c.fini) {
        if (k === "enter" && document.activeElement && document.activeElement.id !== "btn-suivant") { suivant(); e.preventDefault(); }
        return;
      }
      if (c.etape === "verdict") {
        if (k === "b" || k === "1") { choisirVerdict("bonne"); e.preventDefault(); }
        if (k === "m" || k === "2") { choisirVerdict("mauvaise"); e.preventDefault(); }
      } else if (c.etape === "defaut") {
        let i = ["a", "b", "c", "d"].indexOf(k);
        if (i < 0) i = ["1", "2", "3", "4"].indexOf(k);
        if (i >= 0 && i < c.options.length) { choisirDefaut(c.options[i]); e.preventDefault(); }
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
    $("btn-correction").addEventListener("click", () => ouvrirCorrection(partie.resultats, "partie"));
    $("btn-fiches").addEventListener("click", () => {
      ouvrirCorrection(window.CAS.slice().sort((a, b) => a.niveau - b.niveau).map(cas => ({ cas })), "fiches");
    });
    $("btn-catalogue").addEventListener("click", ouvrirCatalogue);
    $("corr-prec").addEventListener("click", () => correctionNaviguer(-1));
    $("corr-suiv").addEventListener("click", () => correctionNaviguer(1));
    $("corr-quitter").addEventListener("click", quitterCorrection);
    document.addEventListener("keydown", clavier);
  }

  init();
})();
