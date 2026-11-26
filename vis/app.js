/* =====================================================================
   LOGIQUE DE LA « CARTE DES VIS PAR MODÈLE »
   Mémo d'atelier, jeu en 3 niveaux (où va cette vis, quelle vis va
   ici, remontage complet), mode correction, éditeur de relevé à partir
   de photos, fiches à imprimer.
   Les données sont dans modeles.js (ne rien changer ici pour modifier
   le contenu).
   ===================================================================== */

(function () {
  const { melanger, echapper, stockage, Chrono, sons, htmlRegles } = window.Commun;
  const $ = (id) => document.getElementById(id);

  const NIVEAUX = [
    { num: 1, nom: "Où va cette vis ?", desc: "On vous montre une vis : touchez un trou où elle va.", chrono: 30 },
    { num: 2, nom: "Quelle vis va ici ?", desc: "Un trou clignote : choisissez la bonne vis. Attention aux vis longues !", chrono: 25 },
    { num: 3, nom: "Remontage complet", desc: "Remettez toutes les vis d'une vue. Une vis longue au mauvais endroit = dégât.", chrono: 90 }
  ];
  const NB_QUESTIONS = 8;
  const POINTS = 100, BONUS_TEMPS_MAX = 50, BONUS_COMBO = 20, POINTS_TROU = 20;
  const COULEURS = ["#2a56b5", "#1f9d55", "#c96a00", "#8e44ad", "#d0342c", "#0e8a8a", "#b7791f", "#5b6b8a", "#c2185b", "#455a64"];
  const EMPREINTES = ["Phillips", "Tri-point (Y)", "Pentalobe", "Torx", "Plate", "Autre"];
  const CLE_BROUILLONS = "vis.brouillons";

  /* ---------------- Données : modèles du fichier + brouillons ---------------- */
  let brouillons = stockage.lire(CLE_BROUILLONS, []);
  if (!Array.isArray(brouillons)) brouillons = [];

  function tousModeles() {
    return window.MODELES.map(m => ({ cle: "f:" + m.id, m, brouillon: false }))
      .concat(brouillons.map(m => ({ cle: "b:" + m.id, m, brouillon: true })));
  }
  function trouverModele(cle) { return tousModeles().find(x => x.cle === cle) || tousModeles()[0]; }
  function nomAffiche(x) { return (x.m.nom || "Sans nom") + (x.brouillon ? " — brouillon" : ""); }

  const fmtL = (l) => (l === null || l === undefined || l === "" || isNaN(l)) ? "longueur ?" : String(l).replace(".", ",") + " mm";
  const cleType = (v) => [v.longueur == null ? "?" : Number(v.longueur), v.empreinte || "?", (v.tete || "").trim().toLowerCase()].join("|");
  const nomType = (t) => [fmtL(t.longueur), t.empreinte, t.tete].filter(Boolean).join(" · ");

  /* Analyse d'un modèle : types de vis (interchangeables), couleurs, vis longues */
  function analyser(m) {
    const types = new Map();
    m.vis.forEach(v => {
      const c = cleType(v);
      if (!types.has(c)) types.set(c, { cle: c, longueur: v.longueur == null ? null : Number(v.longueur), empreinte: v.empreinte || "?", tete: v.tete || "", vis: [] });
      types.get(c).vis.push(v);
    });
    const liste = [...types.values()].sort((a, b) => (a.longueur ?? 99) - (b.longueur ?? 99) || a.empreinte.localeCompare(b.empreinte) || a.tete.localeCompare(b.tete));
    liste.forEach((t, i) => { t.couleur = COULEURS[i % COULEURS.length]; t.lettre = String.fromCharCode(65 + i); });
    // « Vis longue » = la plus longue de sa vue (si toutes les vis de la vue ne font pas la même longueur),
    // sauf si le fichier de données indique longue: true / false.
    const minParVue = {}, maxParVue = {};
    m.vis.forEach(v => {
      if (v.longueur == null) return;
      minParVue[v.vue] = Math.min(minParVue[v.vue] ?? 99, Number(v.longueur));
      maxParVue[v.vue] = Math.max(maxParVue[v.vue] ?? 0, Number(v.longueur));
    });
    const maxL = Math.max(0.5, ...m.vis.filter(v => v.longueur != null).map(v => Number(v.longueur)));
    return {
      types: liste,
      type: (v) => types.get(cleType(v)),
      longue: (v) => typeof v.longue === "boolean" ? v.longue
        : v.longueur != null && Number(v.longueur) >= maxParVue[v.vue] - 0.001 && maxParVue[v.vue] > minParVue[v.vue] + 0.001,
      maxL
    };
  }
  const visDeVue = (m, vueId) => m.vis.filter(v => v.vue === vueId).sort((a, b) => a.num - b.num);

  /* ---------------- Dessin d'une vis (profil + empreinte) ---------------- */
  function svgEmpreinte(emp, couleur) {
    const c = 'stroke="#1a1f2b" stroke-width="2.2" stroke-linecap="round"';
    let motif = "";
    if (emp === "Phillips") motif = `<path d="M12 6v12M6 12h12" ${c}/>`;
    else if (emp === "Tri-point (Y)") motif = `<path d="M12 12V5.5M12 12l5.6 3.3M12 12l-5.6 3.3" ${c}/>`;
    else if (emp === "Pentalobe") motif = [0, 72, 144, 216, 288].map(a => { const r = a * Math.PI / 180; return `<circle cx="${(12 + 4.6 * Math.sin(r)).toFixed(1)}" cy="${(12 - 4.6 * Math.cos(r)).toFixed(1)}" r="2" fill="#1a1f2b"/>`; }).join("") + '<circle cx="12" cy="12" r="2.6" fill="#1a1f2b"/>';
    else if (emp === "Torx") motif = `<polygon points="${[...Array(12)].map((_, i) => { const r = i * 30 * Math.PI / 180, d = i % 2 ? 3 : 6.2; return (12 + d * Math.sin(r)).toFixed(1) + "," + (12 - d * Math.cos(r)).toFixed(1); }).join(" ")}" fill="#1a1f2b"/>`;
    else if (emp === "Plate") motif = `<path d="M6 12h12" ${c}/>`;
    else motif = `<text x="12" y="16.5" text-anchor="middle" font-size="12" font-weight="800" fill="#1a1f2b">?</text>`;
    return `<svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#d9dee6" stroke="${couleur || "#8d99ab"}" stroke-width="2.5"/>${motif}</svg>`;
  }

  /* Vue de profil, longueur proportionnelle à la vis la plus longue du modèle */
  function svgVis(t, maxL, grand) {
    const k = grand ? 1.35 : 1;
    const tige = t.longueur == null ? 60 : Math.max(8, (t.longueur / maxL) * 100);
    const large = /large|épaul|epaul/i.test(t.tete);
    const teteL = (large ? 30 : 22), teteH = 8;
    const W = tige + teteH + 8, H = teteL + 14;
    const y0 = H / 2 - 4;
    const filets = [];
    for (let x = teteH + 4; x < teteH + tige - 2; x += 4) filets.push(`<path d="M${x} ${y0 - 5}l2 10" stroke="#7d8798" stroke-width="1"/>`);
    const metal = /noir/i.test(t.tete) ? "#3a3f4a" : "#b9c1cd";
    const svg = `<svg width="${W * k}" height="${H * k}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <rect x="${teteH}" y="${y0 - 5}" width="${tige}" height="10" rx="2" fill="${metal}" stroke="#5d6676" ${t.longueur == null ? 'stroke-dasharray="3 2"' : ""}/>
      ${filets.join("")}
      <rect x="2" y="${y0 - teteL / 2}" width="${teteH}" height="${teteL}" rx="3" fill="${metal}" stroke="${t.couleur || "#5d6676"}" stroke-width="2.5"/>
      <path d="M${teteH} ${y0 + 11}h${tige}" stroke="#4f5b73" stroke-width="1"/>
      <path d="M${teteH} ${y0 + 8}v6M${teteH + tige} ${y0 + 8}v6" stroke="#4f5b73" stroke-width="1"/>
      <text x="${teteH + tige / 2}" y="${H - 1}" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor">${echapper(fmtL(t.longueur))}</text>
    </svg>`;
    return `<span class="vis-dessin">${svgEmpreinte(t.empreinte, t.couleur)}${svg}</span>`;
  }

  /* ---------------- Plan : photo ou schéma + pastilles ---------------- */
  /* opts.pastille(v) -> { classes, label, disabled, couleur, titre } */
  function htmlPlan(m, vue, opts) {
    const o = opts || {};
    const ratio = Number(vue.ratio) || 0.75;
    const fond = vue.photo
      ? `<img src="${echapper(vue.photo)}" alt="${echapper(vue.nom)}" draggable="false">`
      : (vue.schema || []).map(f => `<div class="forme forme-${echapper(f.style || "composant")}" style="left:${f.x}%;top:${f.y}%;width:${f.l}%;height:${f.h}%">${echapper(f.texte || "")}</div>`).join("");
    const vide = !vue.photo && !(vue.schema || []).length;
    const pastilles = visDeVue(m, vue.id).map(v => {
      const p = o.pastille ? o.pastille(v) : {};
      return `<button type="button" class="pastille ${p.classes || ""}" data-num="${v.num}" style="left:${v.x}%;top:${v.y}%;--pc:${p.couleur || "#5b6b8a"}"
        ${p.disabled ? "disabled" : ""} title="${echapper(p.titre || "Vis n°" + v.num)}" aria-label="${echapper(p.titre || "Vis n°" + v.num)}">${p.label === undefined ? v.num : p.label}</button>`;
    }).join("");
    const hMax = o.hauteurMax || "64vh";
    return `<div class="plan${vide ? " vide" : ""}${o.cliquable ? " cliquable" : ""}" data-vue="${echapper(vue.id)}" data-ratio="${vue.ratio ? 1 : 0}"
      style="aspect-ratio:${ratio};max-width:calc(${hMax} * ${ratio})">${fond}${vide ? `<span>${echapper(o.texteVide || "Pas de photo")}</span>` : ""}${pastilles}</div>`;
  }
  /* Photo sans ratio indiqué : on le prend sur l'image une fois chargée */
  function fixerRatios(racine) {
    racine.querySelectorAll('.plan[data-ratio="0"] img').forEach(img => {
      const appliquer = () => {
        if (!img.naturalWidth) return;
        const r = img.naturalWidth / img.naturalHeight;
        const plan = img.parentElement;
        plan.style.aspectRatio = r;
        plan.style.maxWidth = `calc(64vh * ${r})`;
      };
      if (img.complete) appliquer(); else img.addEventListener("load", appliquer);
    });
  }

  function htmlBandeau(m) {
    let h = "";
    if (m.fictif) h += `<div class="bandeau-fictif">⚠ MODÈLE FICTIF — données inventées pour montrer l'outil. Ne pas utiliser en atelier : à remplacer par vos relevés.</div>`;
    else if (m.aValider) h += `<div class="encadre encadre-valider"><strong>⚠ À valider</strong>${echapper(m.aValider)}</div>`;
    return h;
  }

  /* ---------------- Navigation ---------------- */
  const ECRANS = ["ecran-accueil", "ecran-memo", "ecran-jeu", "ecran-fin", "ecran-correction", "ecran-editeur", "ecran-fiches"];
  function afficher(ecran) {
    ECRANS.forEach(id => $(id).classList.toggle("cache", id !== ecran));
    window.scrollTo({ top: 0 });
  }
  function retourAccueil() {
    if (chrono) chrono.arreter();
    initAccueil();
    afficher("ecran-accueil");
  }

  /* ---------------- Accueil ---------------- */
  let cleModele = stockage.lire("vis.modele", null);
  function modeleChoisi() { const x = trouverModele(cleModele); cleModele = x.cle; return x; }

  function initAccueil() {
    const sel = $("choix-modele");
    sel.innerHTML = tousModeles().map(x => `<option value="${echapper(x.cle)}">${echapper(nomAffiche(x))}${x.m.fictif ? " ⚠ FICTIF" : ""}</option>`).join("");
    sel.value = modeleChoisi().cle;
    const m = modeleChoisi().m;
    $("accueil-alerte-modele").innerHTML = htmlBandeau(m) + `<p class="petit doux">${m.vis.length} vis · ${m.vues.length} vue${m.vues.length > 1 ? "s" : ""}${m.source ? " · Source : " + echapper(m.source) : ""}</p>`;
    const a = analyser(m);
    const niveaux = NIVEAUX.concat([{ num: 0, nom: "Parcours complet", desc: "Les trois épreuves à la suite." }]);
    $("liste-niveaux").innerHTML = niveaux.map(n => {
      const record = stockage.lire("vis.record." + cleModele + "." + n.num, null);
      const possible = a.types.length >= 2 && m.vis.length >= 2;
      return `<button class="niveau-carte" type="button" data-niveau="${n.num}" ${possible ? "" : "disabled"}>
        <span class="nom">${n.num ? "Niveau " + n.num + " · " : "★ "}${echapper(n.nom)}</span>
        <span class="desc">${echapper(n.desc)}</span>
        ${record !== null ? `<span class="desc" style="display:block;margin-top:6px">Record : ${record} pts</span>` : ""}
        ${possible ? "" : '<span class="desc" style="display:block;margin-top:6px">Il faut au moins 2 sortes de vis dans ce modèle.</span>'}
      </button>`;
    }).join("");
  }

  /* ================= MÉMO D'ATELIER ================= */
  let memo = null;
  function ouvrirMemo() {
    const m = modeleChoisi().m;
    memo = { m, a: analyser(m), vueId: m.vues[0] && m.vues[0].id, num: null, typeCle: null };
    $("memo-titre").textContent = "🗺️ " + (m.nom || "Sans nom");
    $("memo-alerte").innerHTML = htmlBandeau(m);
    afficher("ecran-memo");
    rendreMemo();
  }
  function rendreMemo() {
    const { m, a } = memo;
    const vue = m.vues.find(v => v.id === memo.vueId);
    $("memo-onglets").innerHTML = m.vues.map(v => `<button type="button" class="onglet" role="tab" aria-selected="${v.id === memo.vueId}" data-vue="${echapper(v.id)}">${echapper(v.nom)} (${visDeVue(m, v.id).length})</button>`).join("");
    if (!vue) { $("memo-plan").innerHTML = '<p class="doux">Ce modèle n\'a pas encore de vue.</p>'; $("memo-legende").innerHTML = ""; $("memo-fiche").innerHTML = ""; return; }
    const sel = memo.num != null ? m.vis.find(v => v.num === memo.num) : null;
    const typeSel = sel ? a.type(sel).cle : memo.typeCle;
    $("memo-plan").innerHTML = htmlPlan(m, vue, {
      pastille: (v) => {
        const t = a.type(v);
        const cls = [a.longue(v) ? "longue" : "", sel && sel.num === v.num ? "choisie" : "", typeSel && t.cle !== typeSel ? "estompe" : ""].join(" ");
        return { classes: cls, couleur: t.couleur, titre: `Vis n°${v.num} : ${nomType(t)}` };
      }
    });
    fixerRatios($("memo-plan"));

    // Légende : les sortes de vis de cette vue
    const typesVue = a.types.filter(t => t.vis.some(v => v.vue === vue.id));
    $("memo-legende").innerHTML = `<ul class="legende">${typesVue.map(t => {
      const nums = t.vis.filter(v => v.vue === vue.id).map(v => v.num);
      const longue = t.vis.some(v => v.vue === vue.id && a.longue(v));
      return `<li><button type="button" data-type="${echapper(t.cle)}" class="${typeSel === t.cle ? "actif" : ""}" style="--pc:${t.couleur}">
        <span class="puce"></span>
        <span class="txt"><b>${echapper(nomType(t))}</b>${longue ? ' <span class="badge badge-ko">⚠ longue</span>' : ""}<br><span class="nums">n° ${nums.join(", ")} · ${nums.length} vis</span></span>
        ${svgVis(t, a.maxL)}
      </button></li>`;
    }).join("")}</ul>`;

    // Fiche
    if (sel) {
      const t = a.type(sel);
      const autres = t.vis.filter(v => v !== sel).map(v => v.num + (v.vue !== sel.vue ? " (" + (m.vues.find(x => x.id === v.vue) || {}).nom + ")" : ""));
      $("memo-fiche").innerHTML = `<div class="fiche-vis">
        <h3><span class="num-rond" style="--pc:${t.couleur}">${sel.num}</span> Vis n°${sel.num}</h3>
        <div class="vis-a-placer">${svgVis(t, a.maxL, true)}</div>
        <dl>
          <dt>Longueur</dt><dd>${echapper(fmtL(sel.longueur))}</dd>
          <dt>Empreinte</dt><dd>${echapper(sel.empreinte || "?")}</dd>
          ${sel.tete ? `<dt>Tête</dt><dd>${echapper(sel.tete)}</dd>` : ""}
          ${sel.dessous ? `<dt>Dessous</dt><dd>${echapper(sel.dessous)}</dd>` : ""}
          <dt>Identique à</dt><dd>${autres.length ? "n° " + echapper(autres.join(", ")) : "aucune autre vis"}</dd>
        </dl>
        ${a.longue(sel) ? `<div class="encadre encadre-ko"><strong>⚠ Vis longue</strong>C'est la plus longue de cette vue. Remise dans un trou prévu pour une vis courte, elle peut traverser et abîmer ce qu'il y a dessous. Rangez-la à part sur le tapis.</div>` : ""}
        ${sel.note ? `<div class="encadre"><strong>Conseil</strong>${echapper(sel.note)}</div>` : ""}
        ${sel.aValider ? `<div class="encadre encadre-valider"><strong>⚠ À valider</strong>${echapper(sel.aValider)}</div>` : ""}
      </div>`;
    } else {
      $("memo-fiche").innerHTML = `<div class="carte-titre">Mode d'emploi</div>
        <p>Touchez une vis sur la carte, ou une ligne de la liste, pour voir sa fiche. Les vis de la même couleur sont identiques et interchangeables. Le <b style="color:var(--c-ko)">!</b> rouge signale une vis longue.</p>
        <div class="encadre encadre-securite"><strong>🛡️ Sécurité</strong>Batterie débranchée dès que possible, avant de travailler près des connecteurs.</div>
        <div class="encadre"><strong>Au démontage</strong>Posez les vis sur le tapis dans la même disposition que sur la plaque, une vue après l'autre.</div>
        <div class="encadre encadre-vente"><strong>💬 Garantie à vie (hors casse et oxydation)</strong>Un remontage propre, chaque vis à sa place, c'est ce qui permet de garantir la réparation sans retour client.</div>`;
    }
  }
  function clicMemo(e) {
    const onglet = e.target.closest("[data-vue].onglet");
    if (onglet) { memo.vueId = onglet.dataset.vue; memo.num = null; memo.typeCle = null; rendreMemo(); return; }
    const p = e.target.closest(".pastille");
    if (p) { const n = Number(p.dataset.num); memo.num = memo.num === n ? null : n; memo.typeCle = null; rendreMemo(); sons.tic(); return; }
    const t = e.target.closest("[data-type]");
    if (t) { memo.typeCle = memo.typeCle === t.dataset.type ? null : t.dataset.type; memo.num = null; rendreMemo(); return; }
  }

  /* ================= JEU ================= */
  let partie = null, chrono = null, correction = null;

  function genererQuestions(m, a, niveau) {
    const vuesUtiles = m.vues.filter(vue => new Set(visDeVue(m, vue.id).map(cleType)).size >= 2);
    const visPossibles = m.vis.filter(v => vuesUtiles.some(x => x.id === v.vue));
    // On prend d'abord une vis de chaque sorte, puis le reste au hasard
    function tirer(liste, n) {
      const parType = new Map();
      melanger(liste).forEach(v => { const c = v.vue + cleType(v); if (!parType.has(c)) parType.set(c, []); parType.get(c).push(v); });
      const res = [];
      while (res.length < n && [...parType.values()].some(l => l.length)) {
        melanger([...parType.values()]).forEach(l => { if (l.length && res.length < n) res.push(l.shift()); });
      }
      return res;
    }
    if (niveau === 1) return tirer(visPossibles.length ? visPossibles : m.vis, NB_QUESTIONS).map(v => ({ niveau: 1, vis: v }));
    if (niveau === 2) return tirer(m.vis, NB_QUESTIONS).map(v => {
      const bonne = a.type(v);
      const autres = melanger(a.types.filter(t => t !== bonne)).sort((x, y) => Math.abs((x.longueur ?? 9) - (bonne.longueur ?? 9)) - Math.abs((y.longueur ?? 9) - (bonne.longueur ?? 9))).slice(0, 3);
      const options = autres.concat([bonne]).sort((x, y) => (x.longueur ?? 99) - (y.longueur ?? 99));
      return { niveau: 2, vis: v, options };
    });
    if (niveau === 3) return melanger(m.vues.filter(vue => visDeVue(m, vue.id).length >= 2)).map(vue => ({ niveau: 3, vue }));
    const q1 = genererQuestions(m, a, 1).slice(0, 4), q2 = genererQuestions(m, a, 2).slice(0, 4), q3 = genererQuestions(m, a, 3);
    return q1.concat(q2, q3);
  }

  function demarrer(niveau) {
    const x = modeleChoisi();
    const a = analyser(x.m);
    partie = {
      niveau, cle: x.cle, m: x.m, a, questions: genererQuestions(x.m, a, niveau),
      index: 0, score: 0, combo: 0, comboMax: 0, degats: 0, bons: 0, total: 0,
      avecChrono: $("opt-chrono").checked, resultats: []
    };
    if (!partie.questions.length) { alert("Pas assez de vis dans ce modèle pour ce niveau."); return; }
    $("hud-bloc-chrono").classList.toggle("cache", !partie.avecChrono);
    $("chrono-barre").classList.toggle("cache", !partie.avecChrono);
    $("jeu-alerte").innerHTML = htmlBandeau(x.m);
    afficher("ecran-jeu");
    afficherQuestion();
  }

  function majHud() {
    $("hud-question").textContent = (partie.index + 1) + "/" + partie.questions.length;
    $("hud-score").textContent = partie.score;
    $("hud-combo").textContent = "×" + partie.combo;
  }

  function lancerChrono(q) {
    if (chrono) chrono.arreter();
    if (!partie.avecChrono) return;
    const duree = NIVEAUX[q.niveau - 1].chrono + (q.niveau === 3 ? visDeVue(partie.m, q.vue.id).length * 5 : 0);
    partie.courant.duree = duree;
    const barre = $("chrono-barre");
    let dernierTic = null;
    chrono = Chrono(duree, (reste, total) => {
      $("hud-chrono").textContent = Math.ceil(reste);
      const r = reste / total;
      barre.firstElementChild.style.width = (r * 100) + "%";
      barre.classList.toggle("moyen", r < .5 && r >= .2);
      barre.classList.toggle("urgent", r < .2);
      const s = Math.ceil(reste);
      if (s <= 5 && s > 0 && s !== dernierTic) { dernierTic = s; sons.tic(); }
    }, () => repondre(null, true));
    chrono.demarrer();
  }
  const ratioTemps = () => (partie.avecChrono && chrono) ? chrono.restant / (partie.courant.duree || 30) : 0.5;

  function afficherQuestion() {
    const q = partie.questions[partie.index];
    partie.courant = { q, fini: false, pose: new Map(), actif: null };
    majHud();
    rendreQuestion();
    lancerChrono(q);
  }

  function nomVue(m, id) { return (m.vues.find(v => v.id === id) || {}).nom || ""; }

  /* Rendu d'une question (en jeu ou en correction) */
  function htmlQuestion(m, a, q, r) {
    const fini = !!r;
    if (q.niveau === 1) {
      const t = a.type(q.vis), vue = m.vues.find(x => x.id === q.vis.vue);
      const plan = htmlPlan(m, vue, {
        pastille: (v) => {
          if (!fini) return { classes: "neutre", label: "", titre: "Trou" };
          const bon = a.type(v) === t;
          const clique = r.num === v.num;
          return { classes: bon ? "attendue" : clique ? "ko choisie" : "neutre estompe", label: v.num, disabled: true, titre: "Vis n°" + v.num };
        }
      });
      return `<div class="question-grille"><div class="carte carte-plan">${plan}</div><div class="carte">
        <div class="carte-titre">Niveau 1 · ${echapper(vue.nom)}</div>
        <div class="consigne">Où va cette vis ?</div>
        <div class="vis-a-placer">${svgVis(t, a.maxL, true)}<span class="etiq">${echapper(nomType(t))}</span></div>
        <p class="petit doux">Touchez un trou où elle va (s'il y en a plusieurs, n'importe lequel compte).</p>
        ${fini ? htmlRetour(m, a, q, r) : ""}
      </div></div>`;
    }
    if (q.niveau === 2) {
      const t = a.type(q.vis), vue = m.vues.find(x => x.id === q.vis.vue);
      const plan = htmlPlan(m, vue, {
        pastille: (v) => v === q.vis
          ? { classes: fini ? (r.juste ? "ok" : "ko") : "cible", label: fini ? v.num : "?", disabled: true, titre: "Ce trou" }
          : { classes: "neutre estompe", label: "", disabled: true, titre: "Autre trou" }
      });
      const options = q.options.map((o, i) => {
        let cls = "";
        if (fini) cls = o === t ? " bonne" : (r.choix === i ? " mauvaise" : " estompe");
        return `<button class="choix${cls}" type="button" data-choix="${i}" ${fini ? "disabled" : ""} style="--pc:${o.couleur}">
          <span class="touche">${i + 1}</span>${svgVis(o, a.maxL)}<span class="etiq">${echapper(nomType(o))}</span></button>`;
      }).join("");
      return `<div class="question-grille"><div class="carte carte-plan">${plan}</div><div class="carte">
        <div class="carte-titre">Niveau 2 · ${echapper(vue.nom)}</div>
        <div class="consigne">Quelle vis va dans le trou orange ?</div>
        <div class="choix-vis">${options}</div>
        ${fini ? htmlRetour(m, a, q, r) : ""}
      </div></div>`;
    }
    // Niveau 3 : remontage complet
    const vue = q.vue;
    const visVue = visDeVue(m, vue.id);
    const typesVue = a.types.filter(t => visVue.some(v => a.type(v) === t));
    const pose = fini ? r.pose : partie.courant.pose;
    const plan = htmlPlan(m, vue, {
      pastille: (v) => {
        const tp = pose.get(v.num);
        if (!fini) return tp ? { classes: "", couleur: tp.couleur, label: typesVue.indexOf(tp) + 1, titre: "Vis posée : " + nomType(tp) + " (toucher pour retirer)" } : { classes: "neutre", label: "", titre: "Trou vide" };
        const bon = tp === a.type(v);
        return { classes: bon ? "ok" : "ko", label: bon ? "✓" : (tp ? typesVue.indexOf(tp) + 1 : "–"), disabled: true, titre: bon ? "Juste" : "Attendu : " + nomType(a.type(v)) };
      }
    });
    const restant = (t) => visVue.filter(v => a.type(v) === t).length - [...pose.values()].filter(x => x === t).length;
    const bac = typesVue.map((t, i) => `<button type="button" class="bac-vis${!fini && partie.courant.actif === t ? " actif" : ""}" data-bac="${i}" ${fini || restant(t) <= 0 ? "disabled" : ""}>
        <span class="touche-bac" style="background:${t.couleur}">${i + 1}</span>${svgVis(t, a.maxL)}<span class="petit">${echapper(nomType(t))}</span><span class="reste">×${restant(t)}</span></button>`).join("");
    return `<div class="question-grille"><div class="carte carte-plan">${plan}</div><div class="carte">
      <div class="carte-titre">Niveau 3 · ${echapper(vue.nom)}</div>
      <div class="consigne">Remontez toutes les vis</div>
      <p class="petit doux">Choisissez une vis dans le bac (touches 1 à ${typesVue.length}), puis touchez son trou. Touchez une vis posée pour la retirer.</p>
      <div class="bac">${bac}</div>
      ${fini ? htmlRetour(m, a, q, r) : `<div class="ligne-boutons"><button class="btn btn-primaire btn-grand" type="button" id="btn-valider-remontage">✔ Valider le remontage</button></div>`}
    </div></div>`;
  }

  function htmlRetour(m, a, q, r) {
    let h = "";
    if (q.niveau === 3) {
      const ko = visDeVue(m, q.vue.id).filter(v => r.pose.get(v.num) !== a.type(v));
      h += r.juste ? `<div class="encadre encadre-ok retour"><strong>✔ Remontage parfait !</strong>${r.bons}/${r.total} vis à leur place.</div>`
        : `<div class="encadre encadre-ko retour"><strong>${r.temps ? "⏱ Temps écoulé · " : ""}${r.bons}/${r.total} vis à leur place</strong>${ko.map(v => `n°${v.num} : ${echapper(nomType(a.type(v)))}${r.pose.get(v.num) ? " (posée : " + echapper(nomType(r.pose.get(v.num))) + ")" : " (trou vide)"}`).join("<br>")}</div>`;
      if (r.degats) h += `<div class="encadre encadre-ko"><strong>💥 ${r.degats} vis trop longue${r.degats > 1 ? "s" : ""} au mauvais endroit</strong>En vrai, une vis longue dans un trou prévu pour une vis courte peut traverser et abîmer ce qu'il y a dessous.</div>`;
      return h;
    }
    const t = a.type(q.vis);
    if (r.juste) h += `<div class="encadre encadre-ok retour"><strong>✔ Bonne réponse !</strong>Vis n°${q.vis.num} : ${echapper(nomType(t))}.</div>`;
    else {
      let pourquoi = "";
      if (r.temps) pourquoi = "Temps écoulé.";
      else {
        const posee = q.niveau === 1 ? t : q.options[r.choix];
        const trou = q.niveau === 1 ? a.type(m.vis.find(v => v.num === r.num)) : t;
        if (posee.longueur != null && trou.longueur != null && posee.longueur > trou.longueur) pourquoi = `Vis de ${fmtL(posee.longueur)} dans un trou de ${fmtL(trou.longueur)} : trop longue.`;
        else if (posee.longueur != null && trou.longueur != null && posee.longueur < trou.longueur) pourquoi = `Vis de ${fmtL(posee.longueur)} dans un trou de ${fmtL(trou.longueur)} : trop courte, elle risque de mal tenir.`;
        else pourquoi = `Même longueur mais pas la même vis (empreinte ou tête différente).`;
      }
      const ou = q.niveau === 1 ? "Elle va en n° " + t.vis.filter(v => v.vue === q.vis.vue).map(v => v.num).join(", ") + "." : `Il fallait : ${echapper(nomType(t))}.`;
      h += `<div class="encadre encadre-ko retour"><strong>✖ ${echapper(pourquoi)}</strong>${ou}</div>`;
      if (r.degat) h += `<div class="encadre encadre-ko"><strong>💥 Dégât !</strong>En vrai, une vis longue dans un trou prévu pour une vis courte peut traverser et abîmer ce qu'il y a dessous${q.vis.dessous && q.niveau === 2 ? " (" + echapper(q.vis.dessous) + ")" : ""}.</div>`;
    }
    if (q.vis.note) h += `<div class="encadre"><strong>Conseil</strong>${echapper(q.vis.note)}</div>`;
    if (q.vis.aValider) h += `<div class="encadre encadre-valider"><strong>⚠ À valider</strong>${echapper(q.vis.aValider)}</div>`;
    return h;
  }

  function rendreQuestion() {
    const c = partie.courant;
    $("zone-question").innerHTML = htmlQuestion(partie.m, partie.a, c.q, c.fini ? c.r : null)
      + (c.fini ? `<div class="ligne-boutons"><button class="btn btn-primaire btn-grand" id="btn-suivant" type="button">${partie.index + 1 < partie.questions.length ? "Question suivante →" : "Voir le résultat"}</button></div>` : "");
    fixerRatios($("zone-question"));
    if (c.fini) $("btn-suivant").focus();
  }

  function clicJeu(e) {
    const c = partie && partie.courant;
    if (!c || document.body.classList.contains("en-pause")) return;
    if (e.target.closest("#btn-suivant")) return suivant();
    if (c.fini) return;
    const q = c.q;
    const p = e.target.closest(".pastille");
    const choix = e.target.closest("[data-choix]");
    const bac = e.target.closest("[data-bac]");
    if (q.niveau === 1 && p) return repondre({ num: Number(p.dataset.num) });
    if (q.niveau === 2 && choix) return repondre({ choix: Number(choix.dataset.choix) });
    if (q.niveau === 3) {
      if (bac) { choisirBac(Number(bac.dataset.bac)); return; }
      if (p) {
        const n = Number(p.dataset.num);
        if (c.pose.has(n)) { c.pose.delete(n); sons.tic(); }
        else if (c.actif) {
          c.pose.set(n, c.actif); sons.tic();
          const visVue = visDeVue(partie.m, q.vue.id);
          if (visVue.filter(v => partie.a.type(v) === c.actif).length <= [...c.pose.values()].filter(x => x === c.actif).length) c.actif = null;
        }
        rendreQuestion();
        return;
      }
      if (e.target.closest("#btn-valider-remontage")) repondre({});
    }
  }
  function choisirBac(i) {
    const c = partie.courant;
    const visVue = visDeVue(partie.m, c.q.vue.id);
    const types = partie.a.types.filter(t => visVue.some(v => partie.a.type(v) === t));
    const t = types[i];
    if (!t) return;
    const reste = visVue.filter(v => partie.a.type(v) === t).length - [...c.pose.values()].filter(x => x === t).length;
    if (reste <= 0) return;
    c.actif = c.actif === t ? null : t;
    rendreQuestion();
  }

  function repondre(rep, temps) {
    const c = partie.courant;
    if (c.fini) return;
    if (chrono) chrono.arreter();
    const { m, a } = partie;
    const q = c.q;
    const ratio = Math.max(0, Math.min(1, ratioTemps()));
    let r;
    if (q.niveau === 3) {
      const visVue = visDeVue(m, q.vue.id);
      let bons = 0, degats = 0;
      visVue.forEach(v => {
        const tp = c.pose.get(v.num);
        if (tp === a.type(v)) bons++;
        else if (tp && tp.longueur != null && v.longueur != null && tp.longueur > Number(v.longueur)) degats++;
      });
      const juste = bons === visVue.length;
      let points = bons * POINTS_TROU - degats * POINTS_TROU;
      if (juste) { partie.combo++; points += Math.round(BONUS_TEMPS_MAX * 2 * ratio) + partie.combo * BONUS_COMBO; }
      else partie.combo = 0;
      points = Math.max(0, points);
      r = { pose: new Map(c.pose), bons, total: visVue.length, degats, juste, points, temps: !!temps };
      partie.bons += bons; partie.total += visVue.length; partie.degats += degats;
    } else {
      const t = a.type(q.vis);
      let juste = false, degat = false;
      if (!temps && q.niveau === 1) {
        const trou = a.type(m.vis.find(v => v.num === rep.num));
        juste = trou === t;
        degat = !juste && t.longueur != null && trou.longueur != null && t.longueur > trou.longueur;
      } else if (!temps && q.niveau === 2) {
        const o = q.options[rep.choix];
        juste = o === t;
        degat = !juste && o.longueur != null && t.longueur != null && o.longueur > t.longueur;
      }
      let points = 0;
      if (juste) { partie.combo++; points = POINTS + Math.round(BONUS_TEMPS_MAX * ratio) + (partie.combo - 1) * BONUS_COMBO; }
      else partie.combo = 0;
      r = Object.assign({ juste, degat, points, temps: !!temps }, rep || {});
      partie.total++; if (juste) partie.bons++; if (degat) partie.degats++;
    }
    partie.comboMax = Math.max(partie.comboMax, partie.combo);
    partie.score += r.points;
    c.r = r; c.fini = true;
    partie.resultats.push({ q, r });
    if (r.juste) sons.bon(); else sons.mauvais();
    majHud();
    rendreQuestion();
    if (!r.juste) { const z = $("zone-question").querySelector(".carte-plan"); if (z) z.classList.add("secousse"); }
  }

  function suivant() {
    partie.index++;
    if (partie.index < partie.questions.length) afficherQuestion();
    else terminer();
  }

  function basculerPause() {
    if (!partie || $("ecran-jeu").classList.contains("cache") || partie.courant.fini) return;
    const enPause = !document.body.classList.contains("en-pause");
    document.body.classList.toggle("en-pause", enPause);
    $("voile-pause").classList.toggle("cache", !enPause);
    if (chrono) { if (enPause) chrono.pause(); else chrono.reprendre(); }
    if (!enPause) $("btn-pause").focus(); else $("btn-reprendre").focus();
  }

  function terminer() {
    if (chrono) chrono.arreter();
    const ratio = partie.total ? partie.bons / partie.total : 0;
    const etoiles = ratio >= 0.9 && !partie.degats ? 3 : ratio >= 0.7 ? 2 : ratio >= 0.4 ? 1 : 0;
    const titres = ["À retravailler", "Pas mal !", "Bien joué !", "Bravo, technicien rigoureux !"];
    $("fin-etoiles").innerHTML = [0, 1, 2].map(i => `<span class="${i < etoiles ? "" : "eteinte"}">⭐</span>`).join("");
    $("fin-titre").textContent = titres[etoiles];
    $("fin-score").textContent = partie.score + " pts";
    $("fin-detail").textContent = `${partie.bons}/${partie.total} vis bien placées · meilleur combo ×${partie.comboMax}`;
    $("fin-degats").classList.toggle("cache", !partie.degats);
    $("fin-degats").textContent = `💥 ${partie.degats} vis trop longue${partie.degats > 1 ? "s" : ""} au mauvais endroit`;
    const cle = "vis.record." + partie.cle + "." + partie.niveau;
    const record = stockage.lire(cle, null);
    const nouveau = (record === null || partie.score > record) && partie.score > 0;
    if (nouveau) stockage.ecrire(cle, partie.score);
    $("fin-record").classList.toggle("cache", !nouveau);
    sons.fin();
    afficher("ecran-fin");
  }

  /* ---------------- Mode correction ---------------- */
  function ouvrirCorrection() {
    correction = { index: 0 };
    afficher("ecran-correction");
    afficherCorrection();
  }
  function afficherCorrection() {
    const el = partie.resultats[correction.index];
    $("corr-position").textContent = (correction.index + 1) + "/" + partie.resultats.length;
    $("corr-prec").disabled = correction.index === 0;
    $("corr-suiv").disabled = correction.index === partie.resultats.length - 1;
    $("zone-correction").innerHTML = htmlBandeau(partie.m) + htmlQuestion(partie.m, partie.a, el.q, el.r)
      + `<p class="centre doux petit">${el.r.points} pts</p>`;
    fixerRatios($("zone-correction"));
  }
  function naviguerCorrection(d) {
    const n = correction.index + d;
    if (n < 0 || n >= partie.resultats.length) return;
    correction.index = n;
    afficherCorrection();
  }

  /* ================= ÉDITEUR (RELEVÉ D'UN MODÈLE) ================= */
  let ed = { b: null, vueId: null, num: null, deplacer: false, derniere: null };

  function sauverBrouillons() {
    try { localStorage.setItem(CLE_BROUILLONS, JSON.stringify(brouillons)); return true; }
    catch (e) { message("Impossible d'enregistrer sur cet appareil (photos trop lourdes ou navigation privée). Téléchargez le fichier pour ne rien perdre.", false); return false; }
  }
  function message(txt, ok) {
    const el = $("ed-message");
    el.textContent = txt;
    el.className = "petit " + (ok ? "ed-message-ok" : "ed-message-ko");
  }
  function slug(t) {
    return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "modele";
  }

  function ouvrirEditeur() {
    ed.b = brouillons[0] || null;
    ed.vueId = ed.b && ed.b.vues[0] ? ed.b.vues[0].id : null;
    ed.num = null;
    $("ed-copier-modele").innerHTML = `<option value="">Choisir…</option>` + window.MODELES.map(m => `<option value="${echapper(m.id)}">${echapper(m.nom)}${m.fictif ? " (fictif)" : ""}</option>`).join("");
    $("ed-code").classList.add("cache");
    message("", true);
    afficher("ecran-editeur");
    rendreEditeur();
  }
  function nouveauBrouillon(base) {
    const b = base ? JSON.parse(JSON.stringify(base)) : { id: "nouveau-" + Date.now().toString(36), nom: "", source: "", vues: [{ id: "vue-1", nom: "Vue 1", photo: "", ratio: 0.75 }], vis: [] };
    if (base) { b.copieDe = base.id; delete b.fictif; }
    brouillons.unshift(b);
    sauverBrouillons();
    ed.b = b; ed.vueId = b.vues[0] && b.vues[0].id; ed.num = null;
    rendreEditeur();
  }

  function rendreEditeur() {
    $("ed-brouillon").innerHTML = brouillons.length
      ? brouillons.map((b, i) => `<option value="${i}" ${b === ed.b ? "selected" : ""}>${echapper(b.nom || "Sans nom")} (${b.vis.length} vis)</option>`).join("")
      : `<option value="">Aucun brouillon</option>`;
    const b = ed.b;
    $("ed-corps").classList.toggle("cache", !b);
    $("ed-zone").classList.toggle("cache", !b);
    $("ed-supprimer-modele").classList.toggle("cache", !b);
    $("ed-export").classList.toggle("cache", !b);
    if (!b) return;
    $("ed-nom").value = b.nom || "";
    $("ed-source").value = b.source || "";
    const vue = b.vues.find(v => v.id === ed.vueId);
    $("ed-onglets").innerHTML = b.vues.map(v => `<button type="button" class="onglet" role="tab" aria-selected="${v.id === ed.vueId}" data-vue="${echapper(v.id)}">${echapper(v.nom || "Vue")} (${visDeVue(b, v.id).length})</button>`).join("")
      + `<button type="button" class="onglet ajout" id="ed-ajout-vue">➕ Ajouter une vue</button>`;
    if (!vue) { $("ed-plan").innerHTML = ""; $("ed-fiche").innerHTML = ""; return; }
    $("ed-vue-nom").value = vue.nom || "";
    rendreEdPlan();
    rendreEdFiche();
  }
  function rendreEdPlan() {
    const b = ed.b, vue = b.vues.find(v => v.id === ed.vueId);
    const a = analyser(b);
    $("ed-plan").innerHTML = htmlPlan(b, vue, {
      cliquable: true, hauteurMax: "72vh", texteVide: "Chargez une photo (ou cliquez quand même pour placer les vis sur la grille)",
      pastille: (v) => ({ classes: (a.longue(v) ? "longue " : "") + (v.num === ed.num ? "choisie" : ""), couleur: a.type(v).couleur, titre: "Vis n°" + v.num + " : " + nomType(a.type(v)) })
    });
    fixerRatios($("ed-plan"));
    $("ed-aide").innerHTML = ed.deplacer
      ? "<b>Déplacement :</b> cliquez sur la nouvelle position de la vis n°" + ed.num + "."
      : "Cliquez sur la photo à l'endroit de chaque vis pour l'ajouter (elle reprend la longueur et l'empreinte de la précédente). Cliquez sur une pastille pour modifier sa fiche.";
  }
  function rendreEdFiche() {
    const b = ed.b;
    const v = b.vis.find(x => x.num === ed.num && x.vue === ed.vueId);
    if (!v) {
      $("ed-fiche").innerHTML = `<div class="carte-titre">Fiche de la vis</div><p class="doux">Cliquez sur la photo pour ajouter une vis, ou sur une pastille pour la modifier.</p>
        <p class="petit doux">Conseil : mesurez chaque vis au pied à coulisse en la sortant, et notez-la tout de suite. Une longueur pas mesurée ? Laissez vide : elle s'affichera « longueur ? ».</p>`;
      return;
    }
    const opt = EMPREINTES.map(e => `<option ${v.empreinte === e ? "selected" : ""}>${e}</option>`).join("");
    $("ed-fiche").innerHTML = `<div class="carte-titre">Fiche de la vis</div>
      <div class="ed-ligne">
        <label class="ed-champ">N° <input type="number" min="1" step="1" data-champ="num" value="${v.num}"></label>
        <label class="ed-champ">Longueur (mm) <input type="number" min="0" step="0.1" inputmode="decimal" data-champ="longueur" value="${v.longueur == null ? "" : v.longueur}" placeholder="ex. 1.2"></label>
      </div>
      <div class="ed-ligne">
        <label class="ed-champ">Empreinte <select data-champ="empreinte">${opt}</select></label>
        <label class="ed-champ">Tête (facultatif) <input type="text" data-champ="tete" value="${echapper(v.tete || "")}" placeholder="tête large, noire, entretoise…"></label>
      </div>
      <div class="ed-ligne"><label class="ed-champ large">Ce qu'il y a dessous <input type="text" data-champ="dessous" value="${echapper(v.dessous || "")}" placeholder="ex. connecteur batterie"></label></div>
      <div class="ed-ligne"><label class="ed-champ large">Conseil d'atelier <input type="text" data-champ="note" value="${echapper(v.note || "")}"></label></div>
      <div class="ed-ligne"><label class="ed-champ large">⚠ À vérifier (laisser vide si sûr) <input type="text" data-champ="aValider" value="${echapper(v.aValider || "")}"></label></div>
      <div class="ligne-boutons" style="justify-content:flex-start">
        <button class="btn" type="button" id="ed-deplacer">${ed.deplacer ? "Annuler le déplacement" : "↔ Déplacer"}</button>
        <button class="btn btn-ko" type="button" id="ed-supprimer-vis">🗑 Supprimer</button>
        <button class="btn" type="button" id="ed-fermer-vis">✔ Terminé</button>
      </div>`;
  }
  function majChampVis(e) {
    const champ = e.target.dataset.champ;
    if (!champ) return;
    const v = ed.b.vis.find(x => x.num === ed.num && x.vue === ed.vueId);
    if (!v) return;
    let val = e.target.value;
    if (champ === "num") {
      const n = parseInt(val, 10);
      if (!n || ed.b.vis.some(x => x !== v && x.num === n)) { message("Ce numéro est déjà pris.", false); return; }
      v.num = n; ed.num = n;
    } else if (champ === "longueur") {
      val = String(val).replace(",", ".");
      v.longueur = val === "" || isNaN(Number(val)) ? null : Number(val);
    } else {
      if (val.trim()) v[champ] = val; else delete v[champ];
    }
    ed.derniere = { longueur: v.longueur, empreinte: v.empreinte, tete: v.tete };
    sauverBrouillons();
    rendreEdPlan();
    majOnglets();
  }
  function majOnglets() {
    $("ed-onglets").querySelectorAll("[data-vue]").forEach(o => { const vue = ed.b.vues.find(v => v.id === o.dataset.vue); o.textContent = (vue.nom || "Vue") + " (" + visDeVue(ed.b, vue.id).length + ")"; });
    const opt = $("ed-brouillon").selectedOptions[0];
    if (opt) opt.textContent = (ed.b.nom || "Sans nom") + " (" + ed.b.vis.length + " vis)";
  }
  function clicPlanEditeur(e) {
    const plan = e.target.closest(".plan");
    if (!plan) return;
    const p = e.target.closest(".pastille");
    if (p && !ed.deplacer) { ed.num = Number(p.dataset.num); rendreEdPlan(); rendreEdFiche(); return; }
    const rect = plan.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
    if (x < 0 || x > 100 || y < 0 || y > 100) return;
    if (ed.deplacer) {
      const v = ed.b.vis.find(z => z.num === ed.num && z.vue === ed.vueId);
      if (v) { v.x = x; v.y = y; }
      ed.deplacer = false;
    } else {
      const num = ed.b.vis.reduce((mx, v) => Math.max(mx, v.num), 0) + 1;
      const d = ed.derniere || { longueur: null, empreinte: "Phillips" };
      const v = { num, vue: ed.vueId, x, y, longueur: d.longueur ?? null, empreinte: d.empreinte || "Phillips" };
      if (d.tete) v.tete = d.tete;
      ed.b.vis.push(v);
      ed.num = num;
      sons.tic();
    }
    sauverBrouillons();
    rendreEdPlan(); rendreEdFiche(); majOnglets();
  }

  /* Photo : réduite à 1600 px et compressée pour rester légère */
  function chargerPhoto(fichier) {
    if (!fichier) return;
    const lecteur = new FileReader();
    lecteur.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1600;
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        const vue = ed.b.vues.find(v => v.id === ed.vueId);
        vue.photo = cv.toDataURL("image/jpeg", 0.82);
        vue.ratio = Math.round((cv.width / cv.height) * 1000) / 1000;
        delete vue.schema;
        if (sauverBrouillons()) message("Photo chargée (" + Math.round(vue.photo.length / 1024) + " Ko).", true);
        rendreEdPlan();
      };
      img.onerror = () => message("Cette image n'a pas pu être lue.", false);
      img.src = lecteur.result;
    };
    lecteur.readAsDataURL(fichier);
  }

  /* ---------------- Export du fichier modeles.js ---------------- */
  function nettoyer(m) {
    const c = JSON.parse(JSON.stringify(m));
    if (!c.copieDe && /^nouveau-/.test(c.id)) c.id = slug(c.nom);
    delete c.copieDe;
    c.vis.sort((a, b) => a.num - b.num);
    return c;
  }
  function codeModele(m) { return JSON.stringify(nettoyer(m), null, 2); }
  function fichierComplet() {
    const remplaces = new Set(brouillons.map(b => b.copieDe || nettoyer(b).id));
    const liste = window.MODELES.filter(m => !remplaces.has(m.id)).concat(brouillons.map(nettoyer));
    return `/* =====================================================================
   DONNÉES DE LA « CARTE DES VIS PAR MODÈLE »
   Fichier généré par l'outil (bouton « Télécharger modeles.js »)
   le ${new Date().toLocaleDateString("fr-FR")}.

   Format d'un modèle : { id, nom, fictif, source, aValider, vues, vis }
     vues : { id, nom, photo, ratio, schema }
     vis  : { num, vue, x, y, longueur (mm ou null), empreinte,
              tete, dessous, note, aValider }
   x et y sont en % de la largeur et de la hauteur de la photo.
   ⚠ Les longueurs doivent venir de relevés d'atelier.
   ===================================================================== */

window.MODELES = ${JSON.stringify(liste, null, 2)};
`;
  }
  function telecharger() {
    const texte = fichierComplet();
    try {
      const url = URL.createObjectURL(new Blob([texte], { type: "text/javascript" }));
      const lien = document.createElement("a");
      lien.href = url; lien.download = "modeles.js";
      document.body.appendChild(lien); lien.click(); lien.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      message("Fichier modeles.js téléchargé (" + Math.round(texte.length / 1024) + " Ko). Si rien ne se passe, utilisez « Voir le code ».", true);
    } catch (e) {
      montrerCode(texte);
    }
  }
  function montrerCode(texte) {
    const zone = $("ed-code");
    zone.value = texte;
    zone.classList.remove("cache");
    zone.focus(); zone.select();
    message("Code sélectionné : copiez-le (Ctrl+C) dans le tableau window.MODELES de modeles.js.", true);
  }

  function clicEditeur(e) {
    const t = e.target;
    if (t.closest("#ed-nouveau")) return nouveauBrouillon();
    if (t.closest("#ed-ajout-vue")) {
      const n = ed.b.vues.length + 1;
      let id = "vue-" + n; while (ed.b.vues.some(v => v.id === id)) id += "b";
      ed.b.vues.push({ id, nom: "Vue " + n, photo: "", ratio: 0.75 });
      ed.vueId = id; ed.num = null; sauverBrouillons(); rendreEditeur(); return;
    }
    const onglet = t.closest("#ed-onglets [data-vue]");
    if (onglet) { ed.vueId = onglet.dataset.vue; ed.num = null; ed.deplacer = false; rendreEditeur(); return; }
    if (t.closest("#ed-plan")) return clicPlanEditeur(e);
    if (t.closest("#ed-deplacer")) { ed.deplacer = !ed.deplacer; rendreEdPlan(); rendreEdFiche(); return; }
    if (t.closest("#ed-fermer-vis")) { ed.num = null; ed.deplacer = false; rendreEdPlan(); rendreEdFiche(); return; }
    if (t.closest("#ed-supprimer-vis")) {
      ed.b.vis = ed.b.vis.filter(v => !(v.num === ed.num && v.vue === ed.vueId));
      ed.num = null; ed.deplacer = false; sauverBrouillons(); rendreEdPlan(); rendreEdFiche(); majOnglets(); return;
    }
    const conf = t.closest("#ed-supprimer-vue, #ed-supprimer-modele");
    if (conf) {
      if (!conf.dataset.confirmer) {
        conf.dataset.confirmer = "1"; conf.dataset.texte = conf.textContent; conf.textContent = "Confirmer la suppression ?";
        setTimeout(() => { if (conf.dataset.confirmer) { delete conf.dataset.confirmer; conf.textContent = conf.dataset.texte; } }, 4000);
        return;
      }
      delete conf.dataset.confirmer; conf.textContent = conf.dataset.texte;
      if (conf.id === "ed-supprimer-vue") {
        ed.b.vis = ed.b.vis.filter(v => v.vue !== ed.vueId);
        ed.b.vues = ed.b.vues.filter(v => v.id !== ed.vueId);
        ed.vueId = ed.b.vues[0] && ed.b.vues[0].id;
      } else {
        brouillons = brouillons.filter(b => b !== ed.b);
        ed.b = brouillons[0] || null; ed.vueId = ed.b && ed.b.vues[0] && ed.b.vues[0].id;
        if (cleModele && cleModele.startsWith("b:")) cleModele = null;
      }
      ed.num = null; sauverBrouillons(); rendreEditeur(); return;
    }
    if (t.closest("#ed-telecharger")) return telecharger();
    if (t.closest("#ed-voir-code")) return montrerCode(fichierComplet());
  }

  /* ================= FICHES À IMPRIMER ================= */
  function ouvrirFiches() {
    $("zone-fiches").innerHTML = tousModeles().map(x => {
      const m = x.m, a = analyser(m);
      const vues = m.vues.map(vue => `<figure>${htmlPlan(m, vue, { hauteurMax: "50vh", pastille: (v) => ({ classes: a.longue(v) ? "longue" : "", couleur: a.type(v).couleur, disabled: true }) })}<figcaption>${echapper(vue.nom)}</figcaption></figure>`).join("");
      const lignes = m.vis.slice().sort((p, q) => p.num - q.num).map(v => {
        const t = a.type(v);
        return `<tr><td class="num"><span class="num-rond" style="--pc:${t.couleur}">${v.num}</span></td><td>${echapper(nomVue(m, v.vue))}</td>
          <td><b>${echapper(fmtL(v.longueur))}</b>${a.longue(v) ? ' <span class="badge badge-ko">⚠ longue</span>' : ""}</td><td>${echapper(v.empreinte || "?")}${v.tete ? " · " + echapper(v.tete) : ""}</td>
          <td>${echapper(v.dessous || "")}${v.note ? `<br><span class="petit doux">${echapper(v.note)}</span>` : ""}${v.aValider ? `<br><span class="petit" style="color:var(--c-alerte)">⚠ ${echapper(v.aValider)}</span>` : ""}</td></tr>`;
      }).join("");
      return `<div class="carte fiche-modele">
        <h2>🔩 ${echapper(nomAffiche(x))}</h2>
        ${htmlBandeau(m)}
        ${m.source ? `<p class="petit doux">Source : ${echapper(m.source)}</p>` : ""}
        <div class="fiche-vues">${vues}</div>
        <table class="table-vis"><thead><tr><th>N°</th><th>Vue</th><th>Longueur</th><th>Empreinte / tête</th><th>Dessous · conseil</th></tr></thead><tbody>${lignes}</tbody></table>
      </div>`;
    }).join("");
    fixerRatios($("zone-fiches"));
    afficher("ecran-fiches");
  }

  /* ================= CLAVIER ================= */
  function clavier(e) {
    if (e.target.matches("input, textarea, select")) return;
    if (!$("ecran-jeu").classList.contains("cache") && partie) {
      const c = partie.courant;
      if (e.key === "p" || e.key === "P") { basculerPause(); e.preventDefault(); return; }
      if (document.body.classList.contains("en-pause")) return;
      if (c.fini && e.key === "Enter") { suivant(); e.preventDefault(); return; }
      if (c.fini) return;
      const n = parseInt(e.key, 10);
      if (c.q.niveau === 2 && n >= 1 && n <= c.q.options.length) repondre({ choix: n - 1 });
      if (c.q.niveau === 3 && n >= 1) choisirBac(n - 1);
      if (c.q.niveau === 3 && e.key === "Enter") repondre({});
      return;
    }
    if (!$("ecran-correction").classList.contains("cache")) {
      if (e.key === "ArrowLeft") naviguerCorrection(-1);
      if (e.key === "ArrowRight") naviguerCorrection(1);
    }
  }

  /* ================= INITIALISATION ================= */
  function init() {
    Commun.initBarre();
    $("accueil-regles").innerHTML = htmlRegles();
    initAccueil();
    $("choix-modele").addEventListener("change", (e) => { cleModele = e.target.value; stockage.ecrire("vis.modele", cleModele); initAccueil(); });
    $("btn-memo").addEventListener("click", ouvrirMemo);
    $("liste-niveaux").addEventListener("click", (e) => { const b = e.target.closest("[data-niveau]"); if (b && !b.disabled) demarrer(Number(b.dataset.niveau)); });
    $("btn-editeur").addEventListener("click", ouvrirEditeur);
    $("btn-fiches").addEventListener("click", ouvrirFiches);
    document.querySelectorAll("[data-retour]").forEach(b => b.addEventListener("click", retourAccueil));

    $("ecran-memo").addEventListener("click", clicMemo);
    $("zone-question").addEventListener("click", clicJeu);
    $("btn-pause").addEventListener("click", basculerPause);
    $("btn-reprendre").addEventListener("click", basculerPause);
    $("btn-correction").addEventListener("click", ouvrirCorrection);
    $("btn-rejouer").addEventListener("click", () => demarrer(partie.niveau));
    $("corr-prec").addEventListener("click", () => naviguerCorrection(-1));
    $("corr-suiv").addEventListener("click", () => naviguerCorrection(1));
    $("corr-quitter").addEventListener("click", () => afficher("ecran-fin"));

    $("ecran-editeur").addEventListener("click", clicEditeur);
    $("ed-fiche").addEventListener("input", majChampVis);
    // (pas d'écoute de « change » : en quittant un champ, elle redessinerait la photo
    //  pendant le clic et le clic suivant serait perdu)
    $("ed-brouillon").addEventListener("change", (e) => { ed.b = brouillons[Number(e.target.value)] || null; ed.vueId = ed.b && ed.b.vues[0] && ed.b.vues[0].id; ed.num = null; rendreEditeur(); });
    $("ed-copier-modele").addEventListener("change", (e) => { const m = window.MODELES.find(x => x.id === e.target.value); if (m) nouveauBrouillon(m); e.target.value = ""; });
    $("ed-nom").addEventListener("input", (e) => { ed.b.nom = e.target.value; sauverBrouillons(); majOnglets(); });
    $("ed-source").addEventListener("input", (e) => { ed.b.source = e.target.value; sauverBrouillons(); });
    $("ed-vue-nom").addEventListener("input", (e) => { const vue = ed.b.vues.find(v => v.id === ed.vueId); vue.nom = e.target.value; sauverBrouillons(); majOnglets(); });
    $("ed-photo").addEventListener("change", (e) => { chargerPhoto(e.target.files[0]); e.target.value = ""; });

    document.addEventListener("keydown", clavier);
  }
  init();
})();
