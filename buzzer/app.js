/* =====================================================================
   LOGIQUE DU QUIZ BUZZER EN ÉQUIPES
   Réglages des équipes et des touches, manches, lecture, buzzers,
   rebond, chrono, score, série, intermèdes, podium, mode correction
   et fiches formateur.
   Le contenu est dans questions.js (ne rien changer ici pour
   modifier les questions).
   ===================================================================== */

(function () {
  const { melanger, echapper, stockage, Chrono, sons, bip } = window.Commun;
  const $ = (id) => document.getElementById(id);

  const LETTRES = ["A", "B", "C", "D"];
  const SEUIL_SERIE = 3;          // série à partir de laquelle le bonus s'applique
  const BONUS_SERIE = 50;
  const AJUSTEMENT = 50;          // pas des boutons −/+ du formateur
  const TOUCHES_RESERVEES = ["1", "2", "3", "4", "P", "R", "O", "X", " ", "ENTER", "ESCAPE", "TAB"];

  const EQUIPES_DEFAUT = [
    { nom: "Équipe Rouge",     couleur: "#d0342c", touche: "A" },
    { nom: "Équipe Bleue",     couleur: "#2a56b5", touche: "L" },
    { nom: "Équipe Verte",     couleur: "#1f9d55", touche: "V" },
    { nom: "Équipe Orange",    couleur: "#e07800", touche: "N" },
    { nom: "Équipe Violette",  couleur: "#7b3fbf", touche: "G" },
    { nom: "Équipe Turquoise", couleur: "#0f8b8d", touche: "K" }
  ];
  const FREQ_BUZZ = [523, 659, 784, 440, 587, 880];

  /* ---------------- Réglages (mémorisés sur l'appareil) ---------------- */
  const config = stockage.lire("buzzer.config", null) || {};
  config.nbEquipes = config.nbEquipes || 3;
  config.equipes = EQUIPES_DEFAUT.map((d, i) => Object.assign({}, d, (config.equipes || [])[i] || {}, { couleur: d.couleur }));
  config.manches = config.manches || window.MANCHES.map(m => m.num);
  config.themes = config.themes || Object.keys(window.THEMES);

  let partie = null;
  let courant = null;
  let chronoBuzz = null;
  let chronoRep = null;
  let minuterieLecture = null;
  let captureTouche = null;   // index de l'équipe dont on change la touche
  let correction = null;
  let ecranAvantFiches = "ecran-accueil";

  const manche = (num) => window.MANCHES.find(m => m.num === num);
  const theme = (cle) => window.THEMES[cle] || { nom: cle, icone: "❔" };
  const nomTouche = (t) => t === " " ? "Espace" : t;

  function sauverConfig() {
    stockage.ecrire("buzzer.config", {
      nbEquipes: config.nbEquipes,
      equipes: config.equipes.map(e => ({ nom: e.nom, touche: e.touche })),
      manches: config.manches, themes: config.themes,
      parManche: $("opt-par-manche").value, lecture: $("opt-lecture").value,
      chronoBuzz: $("opt-chrono-buzz").value, chronoReponse: $("opt-chrono-reponse").value,
      penalite: $("opt-penalite").checked
    });
  }

  /* ---------------- Navigation entre écrans ---------------- */
  const ECRANS = ["ecran-accueil", "ecran-jeu", "ecran-manche", "ecran-fin", "ecran-correction", "ecran-fiches"];
  function afficher(ecran) {
    ECRANS.forEach(id => $(id).classList.toggle("cache", id !== ecran));
    $("toast").classList.add("cache");
    window.scrollTo({ top: 0 });
  }
  const ecranActif = () => ECRANS.find(id => !$(id).classList.contains("cache"));

  let idToast = null;
  function toast(html, couleur) {
    const t = $("toast");
    t.innerHTML = html;
    t.style.background = couleur || "";
    t.classList.remove("cache");
    clearTimeout(idToast);
    idToast = setTimeout(() => t.classList.add("cache"), 1800);
  }

  /* ================= ACCUEIL ================= */
  function initAccueil() {
    // Nombre d'équipes
    $("nb-equipes").innerHTML = [2, 3, 4, 5, 6].map(n =>
      `<button type="button" class="btn" data-nb="${n}" aria-pressed="${n === config.nbEquipes}">${n}</button>`).join("");
    $("nb-equipes").querySelectorAll("[data-nb]").forEach(b => b.addEventListener("click", () => {
      config.nbEquipes = Number(b.dataset.nb);
      $("nb-equipes").querySelectorAll("[data-nb]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      dessinerEquipes(); sauverConfig();
    }));
    dessinerEquipes();

    // Manches
    $("liste-manches").innerHTML = window.MANCHES.map(m =>
      `<label class="interrupteur"><input type="checkbox" data-manche="${m.num}" ${config.manches.includes(m.num) ? "checked" : ""}>
        <span><b>Manche ${m.num} · ${echapper(m.nom)}</b> <span class="badge">${m.points} pts</span><br><span class="petit doux">${echapper(m.desc)}</span></span></label>`).join("");
    // Thèmes
    $("liste-themes").innerHTML = Object.keys(window.THEMES).map(k =>
      `<label class="interrupteur"><input type="checkbox" data-theme="${k}" ${config.themes.includes(k) ? "checked" : ""}> ${theme(k).icone} ${echapper(theme(k).nom)}</label>`).join("");

    const majCoches = () => {
      config.manches = [...document.querySelectorAll("[data-manche]:checked")].map(c => Number(c.dataset.manche));
      config.themes = [...document.querySelectorAll("[data-theme]:checked")].map(c => c.dataset.theme);
      sauverConfig(); majInfoQuestions();
    };
    document.querySelectorAll("[data-manche], [data-theme]").forEach(c => c.addEventListener("change", majCoches));

    // Réglages mémorisés
    const memo = stockage.lire("buzzer.config", {}) || {};
    [["opt-par-manche", "parManche"], ["opt-lecture", "lecture"], ["opt-chrono-buzz", "chronoBuzz"], ["opt-chrono-reponse", "chronoReponse"]].forEach(([id, cle]) => {
      if (memo[cle] !== undefined && [...$(id).options].some(o => o.value === String(memo[cle]))) $(id).value = String(memo[cle]);
      $(id).addEventListener("change", () => { sauverConfig(); majInfoQuestions(); });
    });
    if (memo.penalite !== undefined) $("opt-penalite").checked = !!memo.penalite;
    $("opt-penalite").addEventListener("change", sauverConfig);
    majInfoQuestions();
  }

  function dessinerEquipes() {
    $("liste-equipes").innerHTML = config.equipes.slice(0, config.nbEquipes).map((e, i) => `
      <div class="ligne-equipe" style="--equipe:${e.couleur}">
        <span class="pastille-equipe" aria-hidden="true"></span>
        <input type="text" maxlength="24" value="${echapper(e.nom)}" data-nom="${i}" aria-label="Nom de l'équipe ${i + 1}">
        <button type="button" class="btn btn-touche${captureTouche === i ? " capture" : ""}" data-touche="${i}" title="Changer la touche de cette équipe">
          ${captureTouche === i ? "Appuyez sur une touche…" : "Touche <kbd>" + echapper(nomTouche(e.touche)) + "</kbd>"}
        </button>
      </div>`).join("");
    $("liste-equipes").querySelectorAll("[data-nom]").forEach(inp => inp.addEventListener("input", () => {
      config.equipes[Number(inp.dataset.nom)].nom = inp.value.trim() || EQUIPES_DEFAUT[Number(inp.dataset.nom)].nom;
      sauverConfig();
    }));
    $("liste-equipes").querySelectorAll("[data-touche]").forEach(b => b.addEventListener("click", () => {
      const i = Number(b.dataset.touche);
      captureTouche = captureTouche === i ? null : i;
      dessinerEquipes();
    }));
  }

  function capturerTouche(e) {
    const i = captureTouche;
    if (e.key === "Escape") { captureTouche = null; dessinerEquipes(); return; }
    const t = e.key.length === 1 ? e.key.toUpperCase() : null;
    if (!t || !/^[A-Z0-9ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜ]$/.test(t)) { toast("Choisissez une lettre ou un chiffre."); return; }
    if (TOUCHES_RESERVEES.includes(t) || /^[1-4]$/.test(t)) { toast(`La touche ${echapper(t)} est réservée au formateur.`); return; }
    const autre = config.equipes.slice(0, config.nbEquipes).findIndex((x, j) => j !== i && x.touche === t);
    if (autre >= 0) { toast(`La touche ${echapper(t)} est déjà prise par ${echapper(config.equipes[autre].nom)}.`); return; }
    config.equipes[i].touche = t;
    captureTouche = null;
    dessinerEquipes(); sauverConfig();
  }

  /* Questions retenues pour une manche : mélangées, en alternant les thèmes */
  function tirerQuestions(num) {
    const pool = window.QUESTIONS.filter(q => q.niveau === num && config.themes.includes(q.theme));
    const parTheme = {};
    melanger(pool).forEach(q => (parTheme[q.theme] = parTheme[q.theme] || []).push(q));
    const files = melanger(Object.values(parTheme));
    const ordre = [];
    while (files.some(f => f.length)) files.forEach(f => { if (f.length) ordre.push(f.shift()); });
    const n = Number($("opt-par-manche").value);
    return n ? ordre.slice(0, n) : ordre;
  }

  function majInfoQuestions() {
    const n = Number($("opt-par-manche").value);
    const total = config.manches.reduce((s, num) => {
      const dispo = window.QUESTIONS.filter(q => q.niveau === num && config.themes.includes(q.theme)).length;
      return s + (n ? Math.min(n, dispo) : dispo);
    }, 0);
    $("info-questions").textContent = total ? `${total} question${total > 1 ? "s" : ""} au total, sur ${window.QUESTIONS.length} dans la banque.` : "Aucune question : cochez au moins une manche et un thème.";
    $("btn-commencer").disabled = !total;
  }

  /* ================= DÉMARRAGE ================= */
  function demarrer() {
    const manches = config.manches.slice().sort().map(num => ({ num, questions: tirerQuestions(num) })).filter(m => m.questions.length);
    if (!manches.length) return;
    sauverConfig();
    partie = {
      equipes: config.equipes.slice(0, config.nbEquipes).map(e => ({ nom: e.nom, couleur: e.couleur, touche: e.touche, score: 0, serie: 0, serieMax: 0, bonnes: 0, erreurs: 0, buzz: 0 })),
      manches, iManche: 0, iQuestion: 0,
      lecture: Number($("opt-lecture").value),
      dureeBuzz: Number($("opt-chrono-buzz").value),
      dureeRep: Number($("opt-chrono-reponse").value),
      penalite: $("opt-penalite").checked,
      historique: []
    };
    dessinerBuzzers();
    afficher("ecran-jeu");
    afficherQuestion();
  }

  /* ================= TABLEAU DES SCORES ET BUZZERS ================= */
  function dessinerScores(animer) {
    const meilleur = Math.max(...partie.equipes.map(e => e.score));
    $("tableau-scores").innerHTML = partie.equipes.map((e, i) => {
      const etat = !courant ? "" : courant.equipe === i && courant.etat === "reponse" ? " a-la-main" : courant.bloquees.has(i) ? " bloquee" : "";
      return `<div class="score-equipe${etat}${animer === i ? " pop" : ""}" style="--equipe:${e.couleur}">
        <div class="nom">${echapper(e.nom)}${e.score === meilleur && meilleur > 0 ? " 👑" : ""}</div>
        <div class="points">${e.score}</div>
        <div class="serie">${e.serie >= 2 ? "🔥 ×" + e.serie : "&nbsp;"}</div>
      </div>`;
    }).join("");
  }

  function dessinerBuzzers() {
    $("buzzers").innerHTML = partie.equipes.map((e, i) =>
      `<button type="button" class="buzzer" data-buzz="${i}" style="--equipe:${e.couleur}">
        <span class="buzzer-nom">${echapper(e.nom)}</span><span class="buzzer-touche">touche ${echapper(nomTouche(e.touche))}</span></button>`).join("");
    $("buzzers").querySelectorAll("[data-buzz]").forEach(b => b.addEventListener("pointerdown", (ev) => { ev.preventDefault(); buzz(Number(b.dataset.buzz)); }));
  }

  function majBuzzers() {
    $("buzzers").classList.toggle("repos", !!(courant && courant.etat === "revele"));
    $("buzzers").querySelectorAll("[data-buzz]").forEach(b => {
      const i = Number(b.dataset.buzz);
      const ouvert = courant && courant.etat === "ouvert" && !courant.bloquees.has(i);
      b.classList.toggle("ouvert", !!ouvert);
      b.classList.toggle("bloque", !!(courant && courant.bloquees.has(i)));
      b.classList.toggle("gagnant", !!(courant && courant.etat === "reponse" && courant.equipe === i));
    });
  }

  /* ================= UNE QUESTION ================= */
  function optionsDe(q) {
    if (q.type === "vraifaux") return [{ texte: "Vrai", correcte: q.reponse === true }, { texte: "Faux", correcte: q.reponse === false }];
    if (q.type === "ouverte") return null;
    const rep = q.reponses.map(r => ({ texte: r.texte, correcte: !!r.correcte }));
    return q.ordreFixe ? rep : melanger(rep);
  }

  function afficherQuestion() {
    arreterChronos();
    const m = partie.manches[partie.iManche];
    const q = m.questions[partie.iQuestion];
    const entree = { q, manche: m.num, options: optionsDe(q), tentatives: [], gagnant: null, points: manche(m.num).points };
    partie.historique.push(entree);
    courant = { q, entree, options: entree.options, etat: "lecture", equipe: null, bloquees: new Set(), eliminees: new Set() };

    $("hud-manche").innerHTML = m.num + `<span class="nom-manche"> · ${echapper(manche(m.num).nom)}</span>`;
    $("hud-question").textContent = (partie.iQuestion + 1) + "/" + m.questions.length;
    $("hud-points").textContent = entree.points;
    $("hud-bloc-chrono").classList.toggle("cache", !partie.dureeBuzz);
    $("chrono-barre").classList.toggle("cache", !partie.dureeBuzz);
    $("chrono-barre").firstElementChild.style.width = "100%";
    $("chrono-barre").classList.remove("moyen", "urgent");
    $("hud-chrono").textContent = partie.dureeBuzz || "";

    const th = theme(q.theme);
    let corps = "";
    if (q.type === "ouverte") {
      corps = `<div class="ouverte-info doux">Question ouverte : l'équipe répond à l'oral, le formateur juge.</div>
        <div class="ligne-boutons juge cache" id="juge">
          <button class="btn btn-grand btn-juste" type="button" data-juge="juste">✓ Juste <span class="petit">(O)</span></button>
          <button class="btn btn-grand btn-faux" type="button" data-juge="faux">✗ Faux <span class="petit">(X)</span></button>
        </div>`;
    } else {
      corps = `<div class="choix-liste reponses${q.type === "vraifaux" ? " vraifaux" : ""}" id="reponses">` + courant.options.map((o, i) =>
        `<button class="choix" type="button" data-rep="${i}" disabled><span class="touche">${q.type === "vraifaux" ? i + 1 : LETTRES[i]}</span><span>${echapper(o.texte)}</span></button>`).join("") + "</div>";
    }
    $("zone-question").innerHTML = `
      <div class="carte question-carte pop">
        <div class="entete-question">
          <span class="badge">${th.icone} ${echapper(th.nom)}</span>
          ${q.type === "vraifaux" ? '<span class="badge badge-accent">Vrai ou faux ?</span>' : ""}
          ${q.type === "ouverte" ? '<span class="badge badge-accent">Question ouverte</span>' : ""}
        </div>
        <h2 class="question-texte">${echapper(q.question)}</h2>
        <div class="bandeau" id="bandeau"></div>
        ${corps}
        <div id="revelation"></div>
      </div>`;

    if (courant.options) $("reponses").querySelectorAll("[data-rep]").forEach(b => b.addEventListener("click", () => repondreChoix(Number(b.dataset.rep))));
    else $("juge").querySelectorAll("[data-juge]").forEach(b => b.addEventListener("click", () => juger(b.dataset.juge === "juste")));

    dessinerScores(); majBuzzers();
    if (partie.lecture > 0) lancerLecture(); else ouvrirBuzzers(true);
  }

  function lancerLecture() {
    let reste = partie.lecture;
    const maj = () => { $("bandeau").innerHTML = `<div class="bandeau-lecture">📖 Lisez la question… buzzers ouverts dans <b>${reste}</b> <span class="petit doux">(Entrée pour ouvrir tout de suite)</span></div>`; };
    maj();
    minuterieLecture = setInterval(() => {
      if ($("voile-pause").classList.contains("cache") === false) return; // en pause
      reste--;
      if (reste <= 0) { clearInterval(minuterieLecture); minuterieLecture = null; ouvrirBuzzers(true); }
      else { maj(); sons.tic(); }
    }, 1000);
  }

  function ouvrirBuzzers(premiereFois) {
    if (minuterieLecture) { clearInterval(minuterieLecture); minuterieLecture = null; }
    courant.etat = "ouvert";
    courant.equipe = null;
    const restantes = partie.equipes.length - courant.bloquees.size;
    $("bandeau").innerHTML = premiereFois
      ? `<div class="bandeau-ouvert">🔔 Buzzers ouverts !</div>`
      : `<div class="bandeau-ouvert rebond">↪ Rebond : ${restantes > 1 ? "les autres équipes peuvent" : "l'autre équipe peut"} buzzer !</div>`;
    if (premiereFois) bip(988, .12, "triangle", .12);
    majBoutonsReponse();
    const rev = $("revelation");
    rev.innerHTML = `<div class="ligne-boutons formateur"><button class="btn" type="button" id="btn-reveler">Personne ne trouve : révéler (R)</button></div>`;
    $("btn-reveler").addEventListener("click", () => reveler());
    if (partie.dureeBuzz) {
      if (!chronoBuzz) {
        chronoBuzz = Chrono(partie.dureeBuzz, majChronoBuzz, () => { if (courant && courant.etat === "ouvert") reveler(); });
      }
      if (chronoBuzz.enPause) chronoBuzz.reprendre(); else chronoBuzz.demarrer();
    }
    dessinerScores(); majBuzzers();
  }

  let dernierTic = null;
  function majChronoBuzz(restant, total) {
    $("hud-chrono").textContent = Math.ceil(restant);
    const ratio = restant / total;
    const barre = $("chrono-barre");
    barre.firstElementChild.style.width = (ratio * 100) + "%";
    barre.classList.toggle("moyen", ratio <= 0.5 && ratio > 0.2);
    barre.classList.toggle("urgent", ratio <= 0.2);
    const entier = Math.ceil(restant);
    if (entier !== dernierTic && entier <= 5 && entier > 0) sons.tic();
    dernierTic = entier;
  }

  function majBoutonsReponse() {
    if (courant.options) {
      $("reponses").querySelectorAll("[data-rep]").forEach(b => {
        const i = Number(b.dataset.rep);
        b.disabled = courant.etat !== "reponse" || courant.eliminees.has(i);
      });
    } else {
      $("juge").classList.toggle("cache", courant.etat !== "reponse");
    }
  }

  /* ---------- Une équipe buzze ---------- */
  function buzz(i) {
    if (!courant || !partie || i >= partie.equipes.length) return;
    if (!$("voile-pause").classList.contains("cache")) return;
    const e = partie.equipes[i];
    if (courant.etat === "lecture") { toast(`${echapper(e.nom)} : trop tôt !`, e.couleur); return; }
    if (courant.etat !== "ouvert" || courant.bloquees.has(i)) return;

    courant.etat = "reponse";
    courant.equipe = i;
    e.buzz++;
    if (chronoBuzz) chronoBuzz.pause();
    bip(FREQ_BUZZ[i % FREQ_BUZZ.length], .35, "square", .12);
    bip(FREQ_BUZZ[i % FREQ_BUZZ.length] * 1.5, .25, "square", .08, .12);

    const consigne = courant.options
      ? (courant.q.type === "vraifaux" ? "Le formateur clique sur la réponse annoncée (1 = Vrai, 2 = Faux)" : "Le formateur clique sur la réponse annoncée (touches 1 à 4)")
      : "Le formateur juge la réponse : O = juste, X = faux";
    $("bandeau").innerHTML = `<div class="bandeau-equipe pop" style="--equipe:${e.couleur}">
        <div class="bandeau-nom">🔔 ${echapper(e.nom)}</div>
        <div class="petit">${consigne}</div>
        ${partie.dureeRep ? '<div class="mini-chrono"><div id="mini-chrono-barre"></div></div>' : ""}
      </div>`;
    $("revelation").innerHTML = "";
    majBoutonsReponse(); dessinerScores(); majBuzzers();

    if (partie.dureeRep) {
      chronoRep = Chrono(partie.dureeRep, (restant, total) => {
        const b = $("mini-chrono-barre");
        if (b) b.style.width = (restant / total * 100) + "%";
      }, () => { if (courant && courant.etat === "reponse") enregistrer(false, "temps"); });
      chronoRep.demarrer();
    }
  }

  /* ---------- Le formateur valide la réponse de l'équipe ---------- */
  function repondreChoix(i) {
    if (!courant || courant.etat !== "reponse" || courant.eliminees.has(i)) return;
    const juste = courant.options[i].correcte;
    if (!juste) courant.eliminees.add(i);
    enregistrer(juste, i);
  }
  function juger(juste) {
    if (!courant || courant.etat !== "reponse" || courant.options) return;
    enregistrer(juste, juste ? "juste" : "faux");
  }

  function enregistrer(juste, choix) {
    if (chronoRep) { chronoRep.arreter(); chronoRep = null; }
    const i = courant.equipe;
    const e = partie.equipes[i];
    const base = courant.entree.points;
    let points = 0;
    if (juste) {
      e.serie++; e.serieMax = Math.max(e.serieMax, e.serie); e.bonnes++;
      const bonus = e.serie >= SEUIL_SERIE ? BONUS_SERIE : 0;
      points = base + bonus;
      e.score += points;
      courant.entree.gagnant = i;
      courant.entree.tentatives.push({ equipe: i, choix, juste: true, points, bonus });
      sons.bon();
      reveler(bonus ? `🔥 Série de ${e.serie} : +${bonus} de bonus !` : "");
      dessinerScores(i);
      return;
    }
    e.serie = 0; e.erreurs++;
    points = partie.penalite ? -Math.round(base / 2) : 0;
    e.score += points;
    courant.entree.tentatives.push({ equipe: i, choix, juste: false, points });
    courant.bloquees.add(i);
    sons.mauvais();
    if (courant.options && typeof choix === "number") {
      const b = $("reponses").querySelector(`[data-rep="${choix}"]`);
      if (b) { b.classList.add("mauvaise", "secousse"); }
    }
    toast(`${echapper(e.nom)} : ${choix === "temps" ? "temps écoulé" : "mauvaise réponse"}${points ? " (" + points + ")" : ""}`, e.couleur);
    const optionsRestantes = courant.options ? courant.options.length - courant.eliminees.size : 2;
    const equipesRestantes = partie.equipes.length - courant.bloquees.size;
    if (equipesRestantes > 0 && optionsRestantes > 1) ouvrirBuzzers(false);
    else reveler();
  }

  /* ---------- Réponse révélée ---------- */
  function reveler(message) {
    if (!courant || courant.etat === "revele") return;
    if (courant.etat === "lecture" && minuterieLecture) { clearInterval(minuterieLecture); minuterieLecture = null; }
    arreterChronos();
    courant.etat = "revele";
    const q = courant.q;
    const entree = courant.entree;
    if (courant.options) {
      $("reponses").querySelectorAll("[data-rep]").forEach(b => {
        const i = Number(b.dataset.rep);
        b.disabled = true;
        if (courant.options[i].correcte) b.classList.add("bonne");
        else if (!courant.eliminees.has(i)) b.classList.add("estompe");
      });
    } else {
      $("juge").classList.add("cache");
    }
    const g = entree.gagnant;
    $("bandeau").innerHTML = g !== null
      ? `<div class="bandeau-equipe gagne pop" style="--equipe:${partie.equipes[g].couleur}"><div class="bandeau-nom">✅ ${echapper(partie.equipes[g].nom)} : +${entree.tentatives[entree.tentatives.length - 1].points}</div>${message ? `<div>${message}</div>` : ""}</div>`
      : `<div class="bandeau-personne">${entree.tentatives.length ? "Personne n'a trouvé." : "Personne n'a buzzé."}</div>`;
    $("revelation").innerHTML = htmlExplication(q, entree) +
      `<div class="ligne-boutons"><button class="btn btn-primaire btn-grand" type="button" id="btn-suivante">${estDerniereQuestion() ? (estDerniereManche() ? "Voir le podium" : "Fin de la manche") : "Question suivante"} → <span class="petit">(Entrée)</span></button></div>`;
    $("btn-suivante").addEventListener("click", suivante);
    dessinerScores(g !== null ? g : undefined); majBuzzers();
  }

  function htmlExplication(q, entree) {
    let h = "";
    if (q.type === "ouverte") h += `<div class="encadre encadre-ok"><strong>Réponse attendue</strong>${echapper(q.attendu)}</div>`;
    else if (q.type === "vraifaux") h += `<div class="encadre encadre-ok"><strong>Réponse : ${q.reponse ? "VRAI" : "FAUX"}</strong>${echapper(q.explication)}</div>`;
    if (q.type !== "vraifaux") h += `<div class="encadre"><strong>À retenir</strong>${echapper(q.explication)}</div>`;
    if (q.securite) h += `<div class="encadre encadre-securite"><strong>🛡️ Sécurité</strong>${echapper(q.securite)}</div>`;
    if (q.vente) h += `<div class="encadre encadre-vente"><strong>💬 Vente</strong>${echapper(q.vente)}</div>`;
    return h;
  }

  const estDerniereQuestion = () => partie.iQuestion >= partie.manches[partie.iManche].questions.length - 1;
  const estDerniereManche = () => partie.iManche >= partie.manches.length - 1;

  function suivante() {
    if (!courant || courant.etat !== "revele") return;
    if (!estDerniereQuestion()) { partie.iQuestion++; afficherQuestion(); return; }
    courant = null;
    if (estDerniereManche()) finPartie(); else intermede();
  }

  function arreterChronos() {
    if (chronoBuzz) { chronoBuzz.arreter(); chronoBuzz = null; }
    if (chronoRep) { chronoRep.arreter(); chronoRep = null; }
    if (minuterieLecture) { clearInterval(minuterieLecture); minuterieLecture = null; }
    dernierTic = null;
  }

  /* ================= PAUSE ================= */
  function basculerPause() {
    if (ecranActif() !== "ecran-jeu" || !courant || courant.etat === "revele") return;
    const voile = $("voile-pause");
    const enPause = !voile.classList.contains("cache");
    if (enPause) {
      voile.classList.add("cache");
      if (chronoBuzz && courant.etat === "ouvert") chronoBuzz.reprendre();
      if (chronoRep && courant.etat === "reponse") chronoRep.reprendre();
    } else {
      voile.classList.remove("cache");
      if (chronoBuzz) chronoBuzz.pause();
      if (chronoRep) chronoRep.pause();
      $("btn-reprendre").focus();
    }
  }

  /* ================= CLASSEMENTS ================= */
  function classement() {
    return partie.equipes.map((e, i) => Object.assign({ i }, e)).sort((a, b) => b.score - a.score || b.bonnes - a.bonnes);
  }
  function rangs(liste) {
    let rang = 0, prec = null;
    return liste.map((e, k) => { if (e.score !== prec) { rang = k + 1; prec = e.score; } return rang; });
  }

  function htmlClassement() {
    const liste = classement();
    const r = rangs(liste);
    const max = Math.max(1, ...liste.map(e => Math.abs(e.score)));
    return liste.map((e, k) => `
      <div class="ligne-classement" style="--equipe:${e.couleur}">
        <span class="rang">${r[k]}</span>
        <span class="nom">${echapper(e.nom)}</span>
        <span class="jauge"><span style="width:${Math.max(0, e.score) / max * 100}%"></span></span>
        <span class="pts">${e.score}</span>
      </div>`).join("");
  }

  function htmlAjuster() {
    return `<div class="ajuster-liste">` + partie.equipes.map((e, i) => `
      <div class="ajuster-ligne" style="--equipe:${e.couleur}">
        <span class="nom">${echapper(e.nom)}</span>
        <button class="btn" type="button" data-ajuster="${i}" data-delta="-${AJUSTEMENT}">−${AJUSTEMENT}</button>
        <span class="pts">${e.score}</span>
        <button class="btn" type="button" data-ajuster="${i}" data-delta="${AJUSTEMENT}">+${AJUSTEMENT}</button>
      </div>`).join("") + "</div>";
  }
  function brancherAjuster(conteneur, apres) {
    conteneur.querySelectorAll("[data-ajuster]").forEach(b => b.addEventListener("click", () => {
      partie.equipes[Number(b.dataset.ajuster)].score += Number(b.dataset.delta);
      apres();
    }));
  }

  function intermede() {
    const m = partie.manches[partie.iManche];
    const suiv = partie.manches[partie.iManche + 1];
    const dessiner = () => {
      $("manche-classement").innerHTML = htmlClassement();
      $("manche-ajuster").innerHTML = htmlAjuster();
      brancherAjuster($("manche-ajuster"), dessiner);
    };
    $("manche-sur-titre").textContent = `Fin de la manche ${m.num} · ${manche(m.num).nom}`;
    $("manche-titre").textContent = "Classement provisoire";
    $("manche-suivante").innerHTML = `Prochaine manche : <b>${suiv.num} · ${echapper(manche(suiv.num).nom)}</b>, ${manche(suiv.num).points} points par bonne réponse.`;
    dessiner();
    sons.fin();
    afficher("ecran-manche");
    $("btn-manche-suivante").focus();
  }

  function mancheSuivante() {
    partie.iManche++;
    partie.iQuestion = 0;
    afficher("ecran-jeu");
    afficherQuestion();
  }

  /* ================= FIN DE PARTIE ================= */
  function finPartie() {
    arreterChronos();
    const liste = classement();
    const r = rangs(liste);
    const premiers = liste.filter((e, k) => r[k] === 1);
    $("fin-titre").textContent = premiers.length > 1 ? "🤝 Égalité en tête !" : `🏆 ${premiers[0].nom} gagne !`;
    const medailles = ["🥇", "🥈", "🥉"];
    $("fin-podium").innerHTML = liste.map((e, k) => `
      <div class="marche rang-${Math.min(r[k], 4)}" style="--equipe:${e.couleur}">
        <div class="medaille">${medailles[r[k] - 1] || r[k] + "e"}</div>
        <div class="nom">${echapper(e.nom)}</div>
        <div class="pts">${e.score} pts</div>
      </div>`).join("");
    $("fin-stats").innerHTML = `<table class="tableau-stats"><thead><tr><th>Équipe</th><th>Points</th><th>Bonnes réponses</th><th>Erreurs</th><th>Buzz</th><th>Meilleure série</th></tr></thead><tbody>` +
      liste.map(e => `<tr><td><span class="pastille-equipe" style="--equipe:${e.couleur}"></span> ${echapper(e.nom)}</td><td><b>${e.score}</b></td><td>${e.bonnes}</td><td>${e.erreurs}</td><td>${e.buzz}</td><td>${e.serieMax}</td></tr>`).join("") +
      "</tbody></table>";
    const aRevoir = partie.historique.filter(h => h.gagnant === null);
    $("fin-a-revoir-carte").classList.toggle("cache", !aRevoir.length);
    $("fin-a-revoir").innerHTML = "<ul>" + aRevoir.map(h => `<li>${theme(h.q.theme).icone} ${echapper(h.q.question)}</li>`).join("") + "</ul>";
    sons.fin();
    afficher("ecran-fin");
  }

  /* ================= MODE CORRECTION ================= */
  function texteChoix(h, t) {
    if (t.choix === "temps") return "temps écoulé";
    if (t.choix === "juste") return "réponse juste";
    if (t.choix === "faux") return "réponse fausse";
    const o = h.options[t.choix];
    return o ? (h.q.type === "vraifaux" ? o.texte : LETTRES[t.choix] + ". " + o.texte) : "";
  }

  function htmlFicheQuestion(q, h) {
    const th = theme(q.theme);
    const m = manche(q.niveau);
    const options = h ? h.options : optionsDe(Object.assign({}, q, { ordreFixe: true }));
    let reps = "";
    if (options) {
      reps = `<div class="choix-liste reponses${q.type === "vraifaux" ? " vraifaux" : ""}">` + options.map((o, i) => {
        const tent = h ? h.tentatives.filter(t => t.choix === i) : [];
        const etiquettes = tent.map(t => `<span class="etiquette-equipe" style="--equipe:${partie.equipes[t.equipe].couleur}">${echapper(partie.equipes[t.equipe].nom)}</span>`).join("");
        return `<div class="choix ${o.correcte ? "bonne" : tent.length ? "mauvaise" : "estompe"}"><span class="touche">${q.type === "vraifaux" ? i + 1 : LETTRES[i]}</span><span>${echapper(o.texte)} ${etiquettes}</span></div>`;
      }).join("") + "</div>";
    }
    let deroule = "";
    if (h) {
      deroule = h.tentatives.length
        ? "<ul class='deroule'>" + h.tentatives.map(t => `<li><span class="etiquette-equipe" style="--equipe:${partie.equipes[t.equipe].couleur}">${echapper(partie.equipes[t.equipe].nom)}</span> ${t.juste ? "✅" : "❌"} ${echapper(texteChoix(h, t))} <b>${t.points > 0 ? "+" : ""}${t.points}</b></li>`).join("") + "</ul>"
        : "<p class='doux'>Personne n'a buzzé.</p>";
    }
    return `
      <div class="entete-question">
        <span class="badge">Manche ${q.niveau}${m ? " · " + echapper(m.nom) : ""}</span>
        <span class="badge">${th.icone} ${echapper(th.nom)}</span>
        ${q.type === "vraifaux" ? '<span class="badge badge-accent">Vrai ou faux</span>' : ""}
        ${q.type === "ouverte" ? '<span class="badge badge-accent">Question ouverte</span>' : ""}
      </div>
      <h2 class="question-texte">${echapper(q.question)}</h2>
      ${reps}
      ${deroule}
      ${htmlExplication(q, h)}
      ${q.aValider ? `<div class="encadre encadre-valider"><strong>⚠ À valider par le formateur</strong>${echapper(q.aValider)}</div>` : ""}`;
  }

  function ouvrirCorrection() {
    correction = { index: 0 };
    afficher("ecran-correction");
    afficherCorrection();
  }
  function afficherCorrection() {
    const h = partie.historique[correction.index];
    $("corr-position").textContent = (correction.index + 1) + "/" + partie.historique.length;
    $("corr-prec").disabled = correction.index === 0;
    $("corr-suiv").disabled = correction.index >= partie.historique.length - 1;
    $("zone-correction").innerHTML = `<div class="carte question-carte pop">${htmlFicheQuestion(h.q, h)}</div>`;
  }
  function deplacerCorrection(d) {
    if (!correction) return;
    const n = correction.index + d;
    if (n < 0 || n >= partie.historique.length) return;
    correction.index = n;
    afficherCorrection();
    window.scrollTo({ top: 0 });
  }

  /* ================= FICHES FORMATEUR ================= */
  const filtreFiches = { manche: 0, theme: "" };
  function ouvrirFiches() {
    ecranAvantFiches = ecranActif();
    afficher("ecran-fiches");
    dessinerFiches();
  }
  function dessinerFiches() {
    const nbValider = window.QUESTIONS.filter(q => q.aValider).length;
    $("fiches-filtres").innerHTML =
      `<div class="segment">` + [{ num: 0, nom: "Toutes" }].concat(window.MANCHES).map(m =>
        `<button type="button" class="btn" data-f-manche="${m.num}" aria-pressed="${filtreFiches.manche === m.num}">${m.num ? "Manche " + m.num : "Toutes les manches"}</button>`).join("") + "</div>" +
      `<div class="segment">` + [["", "Tous les thèmes"]].concat(Object.keys(window.THEMES).map(k => [k, theme(k).icone + " " + theme(k).nom])).map(([k, n]) =>
        `<button type="button" class="btn" data-f-theme="${k}" aria-pressed="${filtreFiches.theme === k}">${echapper(n)}</button>`).join("") +
      `<button type="button" class="btn" data-f-theme="⚠" aria-pressed="${filtreFiches.theme === "⚠"}">⚠ À valider (${nbValider})</button></div>`;
    $("fiches-filtres").querySelectorAll("[data-f-manche]").forEach(b => b.addEventListener("click", () => { filtreFiches.manche = Number(b.dataset.fManche); dessinerFiches(); }));
    $("fiches-filtres").querySelectorAll("[data-f-theme]").forEach(b => b.addEventListener("click", () => { filtreFiches.theme = b.dataset.fTheme; dessinerFiches(); }));

    const liste = window.QUESTIONS.filter(q =>
      (!filtreFiches.manche || q.niveau === filtreFiches.manche) &&
      (!filtreFiches.theme || (filtreFiches.theme === "⚠" ? !!q.aValider : q.theme === filtreFiches.theme)));
    $("fiches-liste").innerHTML = liste.length
      ? liste.map((q, k) => `<div class="carte fiche espace-haut"><div class="carte-titre">Fiche ${k + 1}/${liste.length}</div>${htmlFicheQuestion(q, null)}</div>`).join("")
      : `<div class="carte espace-haut doux">Aucune question pour ce filtre.</div>`;
  }

  /* ================= CLAVIER ================= */
  function surTouche(e) {
    if (captureTouche !== null) { e.preventDefault(); capturerTouche(e); return; }
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const ecran = ecranActif();
    const k = e.key.length === 1 ? e.key.toUpperCase() : e.key.toUpperCase();
    const chiffre = /^(Digit|Numpad)([1-4])$/.exec(e.code || "");

    if (ecran === "ecran-jeu" && courant) {
      if (k === "ENTER" || k === " ") e.preventDefault();   // évite de « cliquer » un bouton resté sélectionné
      if (k === "P") { e.preventDefault(); basculerPause(); return; }
      if (!$("voile-pause").classList.contains("cache")) return;
      if (e.repeat) return;
      // Buzzer d'une équipe
      const iEquipe = partie.equipes.findIndex(x => x.touche === k);
      if (iEquipe >= 0 && !chiffre) { e.preventDefault(); buzz(iEquipe); return; }
      if (courant.etat === "reponse") {
        if (chiffre && courant.options) {
          const i = Number(chiffre[2]) - 1;
          if (i < courant.options.length) { e.preventDefault(); repondreChoix(i); }
          return;
        }
        if (!courant.options && (k === "O" || k === "X")) { e.preventDefault(); juger(k === "O"); return; }
      }
      if (k === "R" && (courant.etat === "ouvert" || courant.etat === "lecture")) { e.preventDefault(); reveler(); return; }
      if (k === "ENTER") {
        if (courant.etat === "lecture") { e.preventDefault(); ouvrirBuzzers(true); return; }
        if (courant.etat === "revele") { e.preventDefault(); suivante(); return; }
      }
      return;
    }
    if (ecran === "ecran-correction") {
      if (e.key === "ArrowRight") deplacerCorrection(1);
      if (e.key === "ArrowLeft") deplacerCorrection(-1);
    }
  }

  /* ================= INITIALISATION ================= */
  function init() {
    window.Commun.initBarre();
    initAccueil();
    $("btn-commencer").addEventListener("click", demarrer);
    $("btn-pause").addEventListener("click", basculerPause);
    $("btn-reprendre").addEventListener("click", basculerPause);
    $("btn-manche-suivante").addEventListener("click", mancheSuivante);
    $("btn-correction").addEventListener("click", ouvrirCorrection);
    $("btn-rejouer").addEventListener("click", demarrer);
    $("btn-accueil").addEventListener("click", () => { initAccueil(); afficher("ecran-accueil"); });
    $("corr-prec").addEventListener("click", () => deplacerCorrection(-1));
    $("corr-suiv").addEventListener("click", () => deplacerCorrection(1));
    $("corr-quitter").addEventListener("click", () => afficher("ecran-fin"));
    $("btn-fiches").addEventListener("click", ouvrirFiches);
    $("fiches-retour").addEventListener("click", () => afficher(ecranAvantFiches));
    $("fiches-imprimer").addEventListener("click", () => window.print());
    document.addEventListener("keydown", surTouche);
  }

  init();
})();
