/* =====================================================================
   LOGIQUE DE L'ESCAPE GAME DE FIN DE FORMATION
   Missions, salles (qcm, choix multiples, ordre, association, enquête
   en entonnoir, cadenas), chrono global, indices, score, dossier de
   réparation, fin de partie, mode correction et fiches formateur.
   Le contenu est dans missions.js (ne rien changer ici pour le modifier).
   ===================================================================== */

(function () {
  const { melanger, echapper, stockage, sons, bip, htmlRegles, htmlEntonnoir } = window.Commun;
  const R = window.ESCAPE_REGLAGES;
  const $ = (id) => document.getElementById(id);
  const LETTRES = "123456789";

  let missionChoisie = null;
  let partie = null;
  let tick = null;
  let appareil = null;
  let correctionIndex = 0;

  /* ---------------- Utilitaires ---------------- */
  function afficher(ecran) {
    ["ecran-accueil", "ecran-briefing", "ecran-jeu", "ecran-fin", "ecran-correction", "ecran-fiches"]
      .forEach(id => $(id).classList.toggle("cache", id !== ecran));
    window.scrollTo({ top: 0 });
  }

  let toastId = null;
  function toast(texte, duree) {
    const t = $("toast");
    t.textContent = texte;
    t.classList.remove("cache");
    clearTimeout(toastId);
    toastId = setTimeout(() => t.classList.add("cache"), duree || 2200);
  }

  function mmss(sec) {
    const s = Math.max(0, Math.floor(sec));
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }

  function arreterAppareil() { if (appareil) { appareil.debrancher(); appareil = null; } }

  function pointsSalle(etat) {
    return Math.max(R.minimumSalle, R.pointsSalle - R.malusErreur * etat.erreurs - R.malusIndice * etat.indices);
  }
  function salleSuivante(ep, mission) { return mission.epreuves.find(e => e.id === ep); }
  function codeCadenas(mission, cad) {
    return cad.ordre.map(id => salleSuivante(id, mission).chiffre).join("");
  }
  function badgeValider(texte) {
    return texte ? `<div class="encadre encadre-valider"><strong>⚠ À valider par le formateur</strong>${echapper(texte)}</div>` : "";
  }

  /* ---------------- Accueil ---------------- */
  function initAccueil() {
    $("liste-missions").innerHTML = window.MISSIONS.map(m => {
      const record = stockage.lire("escape.record." + m.id, null);
      return `<button class="niveau-carte mission-carte" type="button" data-mission="${echapper(m.id)}" aria-pressed="false">
        <span class="nom">${echapper(m.titre)}</span>
        <span class="desc">${echapper(m.resume)}</span>
        <span class="mission-meta"><span class="badge">${echapper(m.niveau)}</span><span class="badge">⏱ ${m.duree} min</span><span class="badge">${m.epreuves.length} salles</span>${record !== null ? `<span class="badge badge-accent">Record ${record}</span>` : ""}</span>
      </button>`;
    }).join("");
    $("liste-missions").querySelectorAll(".mission-carte").forEach(b => b.addEventListener("click", () => {
      missionChoisie = window.MISSIONS.find(m => m.id === b.dataset.mission);
      $("liste-missions").querySelectorAll(".mission-carte").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      $("btn-commencer").disabled = false;
    }));

    $("regles-jeu").innerHTML = [
      "Les salles s'enchaînent : réussir une salle ouvre la suivante et donne un <b>chiffre</b>.",
      `Une salle réussie rapporte <b>${R.pointsSalle} points</b>.`,
      `Erreur : <b>−${R.penaliteErreurSec} s</b> au chrono et −${R.malusErreur} points.`,
      `Indice : <b>−${Math.round(R.penaliteIndiceSec / 60)} min</b> au chrono et −${R.malusIndice} points (3 indices par salle).`,
      `Bonus final : +${R.bonusParMinute} points par minute restante.`,
      "Temps écoulé ? Vous pouvez finir, mais sans bonus de temps."
    ].map(t => `<li>${t}</li>`).join("");

    $("opt-equipe").value = stockage.lire("escape.equipe", "");
    $("btn-commencer").addEventListener("click", ouvrirBriefing);
    $("btn-fiches").addEventListener("click", () => ouvrirFiches(missionChoisie ? missionChoisie.id : window.MISSIONS[0].id));
  }

  /* ---------------- Briefing ---------------- */
  function dureeChoisie(m) {
    const v = $("opt-duree").value;
    return v === "mission" ? m.duree : Number(v);
  }

  function ouvrirBriefing() {
    if (!missionChoisie) return;
    const m = missionChoisie;
    const equipe = $("opt-equipe").value.trim();
    stockage.ecrire("escape.equipe", equipe);
    const duree = dureeChoisie(m);
    $("brief-sur-titre").textContent = "Mission · " + m.niveau + (equipe ? " · Équipe " + equipe : "");
    $("brief-titre").textContent = m.titre;
    $("brief-arrivee").textContent = m.client.arrivee;
    $("brief-phrase").textContent = m.client.phrase;
    $("brief-infos").innerHTML = `
      <div class="hud-bloc"><div class="etiquette">Temps</div><div class="valeur">${duree ? duree + " min" : "Libre"}</div></div>
      <div class="hud-bloc"><div class="etiquette">Salles</div><div class="valeur">${m.epreuves.length}</div></div>
      <div class="hud-bloc"><div class="etiquette">Cadenas</div><div class="valeur">${m.epreuves.length - 1} chiffres</div></div>`;
    afficher("ecran-briefing");
  }

  /* ---------------- Partie ---------------- */
  function demarrer(m) {
    const duree = dureeChoisie(m) * 60;
    partie = {
      mission: m,
      equipe: $("opt-equipe").value.trim(),
      duree,
      debutMs: performance.now(),
      pauseDebut: null,
      pauseCumulMs: 0,
      penaliteSec: 0,
      finMs: null,
      alerte5: false,
      alerteFin: false,
      index: 0,
      salles: m.epreuves.map(ep => ({
        ep, erreurs: 0, indices: 0, tentatives: [], reussi: false, points: 0,
        mauvais: new Set(), tests: [], sauts: [], ordreAffiche: null, selection: null
      }))
    };
    afficher("ecran-jeu");
    $("hud-bloc-chrono").classList.toggle("libre", !duree);
    majBandeau();
    majDossier();
    afficherSalle();
    clearInterval(tick);
    tick = setInterval(majChrono, 250);
    majChrono();
  }

  function enPause() { return partie && partie.pauseDebut !== null; }

  function tempsEcoule() {
    const ref = partie.finMs !== null ? partie.finMs : (enPause() ? partie.pauseDebut : performance.now());
    return (ref - partie.debutMs - partie.pauseCumulMs) / 1000 + partie.penaliteSec;
  }
  function tempsRestant() { return partie.duree - tempsEcoule(); }

  function majChrono() {
    if (!partie) return;
    const barre = $("chrono-barre");
    if (!partie.duree) {
      $("hud-chrono-etiquette").textContent = "Temps";
      $("hud-chrono").textContent = mmss(tempsEcoule());
      barre.classList.add("cache");
      return;
    }
    barre.classList.remove("cache");
    const r = tempsRestant();
    const bloc = $("hud-bloc-chrono");
    if (r >= 0) {
      $("hud-chrono-etiquette").textContent = "Temps restant";
      $("hud-chrono").textContent = mmss(r);
      bloc.classList.remove("depasse");
    } else {
      $("hud-chrono-etiquette").textContent = "Dépassement";
      $("hud-chrono").textContent = "+" + mmss(-r);
      bloc.classList.add("depasse");
    }
    const ratio = Math.max(0, r / partie.duree);
    barre.firstElementChild.style.width = (ratio * 100) + "%";
    barre.classList.toggle("moyen", ratio < 0.25 && ratio >= 0.1);
    barre.classList.toggle("urgent", ratio < 0.1);
    if (partie.finMs === null) {
      if (!partie.alerte5 && r <= 300 && partie.duree > 300) {
        partie.alerte5 = true;
        toast("⏳ Plus que 5 minutes !", 3000);
        bip(880, .15, "triangle", .12); bip(880, .15, "triangle", .12, .25);
      }
      if (!partie.alerteFin && r <= 0) {
        partie.alerteFin = true;
        toast("⏰ Temps écoulé ! Terminez quand même : plus de bonus de temps.", 4000);
        [440, 330, 220].forEach((f, i) => bip(f, .25, "square", .07, i * .2));
      }
    }
  }

  function penaliser(sec) {
    partie.penaliteSec += sec;
    majChrono();
  }

  function majScore() {
    $("hud-score").textContent = partie.salles.reduce((t, s) => t + s.points, 0);
  }

  function majBandeau() {
    const m = partie.mission;
    $("bandeau-code").innerHTML = '<span class="bandeau-titre">🔒</span>' + partie.salles
      .filter(s => s.ep.type !== "cadenas")
      .map(s => `<span class="puce-code${s.reussi ? " gagne" : ""}" title="${echapper(s.ep.salle)}"><span class="sym">${s.ep.icone}</span><span class="chf">${s.reussi ? s.ep.chiffre : "?"}</span></span>`)
      .join("");
  }

  function majDossier() {
    const m = partie.mission;
    const notes = partie.salles.filter(s => s.reussi && s.ep.dossier).map(s =>
      `<li class="pop"><span class="sym">${s.ep.icone}</span><span>${echapper(s.ep.dossier)}</span></li>`).join("");
    $("dossier-contenu").innerHTML = `
      <p class="petit"><b>Client :</b> ${echapper(m.client.nom)}${partie.equipe ? "<br><b>Équipe :</b> " + echapper(partie.equipe) : ""}</p>
      <p class="petit doux"><i>${echapper(m.client.phrase)}</i></p>
      ${notes ? `<ul class="notes-dossier">${notes}</ul>` : '<p class="petit doux">Les informations récoltées s\'afficheront ici.</p>'}`;
  }

  /* ---------------- Affichage d'une salle ---------------- */
  let vue = null; // { verifier(), lire(), apresReussite() , choixClavier(i) }

  function afficherSalle() {
    arreterAppareil();
    const etat = partie.salles[partie.index];
    const ep = etat.ep;
    const n = partie.salles.length;
    $("hud-salle").textContent = (partie.index + 1) + "/" + n;
    majScore();

    const zone = $("zone-salle");
    zone.innerHTML = `
      <div class="carte salle pop" id="carte-salle">
        <div class="salle-entete">
          <span class="salle-icone">${ep.icone}</span>
          <div><div class="carte-titre">Salle ${partie.index + 1} / ${n}</div><h2>${echapper(ep.salle)}</h2></div>
        </div>
        <p class="recit">${echapper(ep.recit)}</p>
        ${ep.client ? `<div class="bulle-client">${echapper(ep.client)}</div>` : ""}
        ${ep.constats ? `<ul class="constats">${ep.constats.map(c => `<li>${echapper(c)}</li>`).join("")}</ul>` : ""}
        ${ep.document ? htmlDocument(ep.document) : ""}
        <div class="question-texte">${echapper(ep.question)}</div>
        <div id="zone-type"></div>
        <div id="retour-salle" class="retour-salle" aria-live="polite"></div>
        <div id="liste-indices" class="liste-indices"></div>
        <div class="ligne-actions" id="ligne-actions">
          <button class="btn" id="btn-indice" type="button" title="Indice (touche I)"></button>
          <button class="btn btn-primaire btn-grand" id="btn-valider" type="button">Valider</button>
        </div>
      </div>`;

    const renderers = { qcm: vueQcm, multi: vueMulti, ordre: vueOrdre, associer: vueAssocier, enquete: vueEnquete, cadenas: vueCadenas };
    vue = renderers[ep.type](etat, $("zone-type"));

    majIndices(etat);
    $("btn-indice").addEventListener("click", () => demanderIndice(etat));
    $("btn-valider").addEventListener("click", () => valider(etat));
  }

  function htmlDocument(doc) {
    return `<div class="document">
      <div class="document-titre">📄 ${echapper(doc.titre)}</div>
      <div class="table-defile"><table>
        <thead><tr>${doc.colonnes.map(c => `<th>${echapper(c)}</th>`).join("")}</tr></thead>
        <tbody>${doc.lignes.map(l => `<tr>${l.map(c => `<td>${echapper(c)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>
      ${doc.note ? `<div class="petit doux">${echapper(doc.note)}</div>` : ""}
    </div>`;
  }

  /* ---------------- Indices ---------------- */
  let confirmIndice = null;
  function majIndices(etat) {
    const ep = etat.ep;
    const total = ep.indices.length;
    $("liste-indices").innerHTML = ep.indices.slice(0, etat.indices).map((t, i) =>
      `<div class="indice pop"><b>💡 Indice ${i + 1}</b> ${echapper(t)}</div>`).join("");
    const btn = $("btn-indice");
    btn.disabled = etat.indices >= total || etat.reussi;
    btn.classList.remove("confirmer");
    btn.innerHTML = etat.indices >= total ? "💡 Plus d'indice" : `💡 Indice <span class="petit">(${etat.indices}/${total})</span>`;
  }

  function demanderIndice(etat) {
    const btn = $("btn-indice");
    if (btn.disabled || enPause()) return;
    if (!btn.classList.contains("confirmer")) {
      btn.classList.add("confirmer");
      btn.innerHTML = `Confirmer ? −${Math.round(R.penaliteIndiceSec / 60)} min, −${R.malusIndice} pts`;
      clearTimeout(confirmIndice);
      confirmIndice = setTimeout(() => { if (partie && !etat.reussi) majIndices(etat); }, 4000);
      return;
    }
    clearTimeout(confirmIndice);
    etat.indices++;
    penaliser(R.penaliteIndiceSec);
    bip(520, .12, "sine", .12);
    majIndices(etat);
  }

  /* ---------------- Validation ---------------- */
  function valider(etat) {
    if (enPause()) return;
    if (etat.reussi) { suivante(); return; }
    const res = vue.verifier();
    if (res === null) return; // réponse incomplète : rien ne se passe
    if (res.ok) {
      reussir(etat);
    } else {
      etat.erreurs++;
      if (res.tentative) etat.tentatives.push(res.tentative);
      penaliser(R.penaliteErreurSec);
      sons.mauvais();
      const carte = $("carte-salle");
      carte.classList.remove("secousse"); void carte.offsetWidth; carte.classList.add("secousse");
      $("retour-salle").innerHTML = `<div class="encadre encadre-ko pop"><strong>❌ ${echapper(res.message)}</strong>${res.detail ? echapper(res.detail) : ""}<div class="petit doux">−${R.penaliteErreurSec} s au chrono</div></div>`;
    }
  }

  function reussir(etat) {
    const ep = etat.ep;
    etat.reussi = true;
    etat.points = pointsSalle(etat);
    majScore();
    if (vue.apresReussite) vue.apresReussite();
    majIndices(etat);
    if (ep.type === "cadenas") { terminer(); return; }
    sons.bon();
    majBandeau();
    majDossier();
    const derniere = partie.index >= partie.salles.length - 1;
    $("retour-salle").innerHTML = `
      <div class="encadre encadre-ok pop reussite">
        <div class="revelation"><span class="sym">${ep.icone}</span><span class="egal">=</span><span class="chf">${ep.chiffre}</span></div>
        <strong>✅ Salle réussie ! +${etat.points} points — le symbole ${ep.icone} vaut ${ep.chiffre}.</strong>
        ${echapper(ep.explication)}
      </div>
      ${ep.securite ? `<div class="encadre encadre-securite"><strong>🛡️ Sécurité</strong>${echapper(ep.securite)}</div>` : ""}
      ${ep.vente ? `<div class="encadre encadre-vente"><strong>💬 Levier de vente</strong>${echapper(ep.vente)}</div>` : ""}`;
    const btn = $("btn-valider");
    btn.textContent = derniere ? "Terminer →" : "Salle suivante →";
    btn.focus({ preventScroll: true });
    $("retour-salle").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function suivante() {
    if (partie.index < partie.salles.length - 1) {
      partie.index++;
      afficherSalle();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  /* ---------------- Types de salles ---------------- */

  /* Choix unique (aussi utilisé pour la conclusion de l'enquête) */
  function vueQcm(etat, zone, choixSource) {
    const choix = choixSource || etat.ep.choix;
    if (!etat.ordreAffiche) etat.ordreAffiche = melanger(choix.map((c, i) => i));
    etat.selection = null;
    const conteneur = document.createElement("div");
    conteneur.className = "choix-liste";
    conteneur.innerHTML = etat.ordreAffiche.map((ci, k) => {
      const c = choix[ci];
      const deja = etat.mauvais.has(ci);
      return `<button class="choix${deja ? " mauvaise estompe" : ""}" type="button" data-ci="${ci}"${deja ? " disabled" : ""}>
        <span class="touche">${LETTRES[k]}</span><span>${echapper(c.texte)}</span></button>`;
    }).join("");
    zone.appendChild(conteneur);
    const boutons = [...conteneur.querySelectorAll(".choix")];
    function choisir(b) {
      if (b.disabled || etat.reussi) return;
      boutons.forEach(x => x.classList.toggle("selection", x === b));
      etat.selection = Number(b.dataset.ci);
    }
    boutons.forEach(b => b.addEventListener("click", () => choisir(b)));
    return {
      choixClavier(i) { if (boutons[i]) choisir(boutons[i]); },
      verifier() {
        if (etat.selection === null) { toast("Choisissez une réponse"); return null; }
        const c = choix[etat.selection];
        if (c.correct) return { ok: true };
        etat.mauvais.add(etat.selection);
        const b = boutons.find(x => Number(x.dataset.ci) === etat.selection);
        b.classList.remove("selection"); b.classList.add("mauvaise", "estompe"); b.disabled = true;
        etat.selection = null;
        return { ok: false, message: "Ce n'est pas ça.", detail: c.pourquoi, tentative: c.texte };
      },
      apresReussite() {
        boutons.forEach(b => {
          const c = choix[Number(b.dataset.ci)];
          b.disabled = true;
          if (c.correct) { b.classList.remove("selection"); b.classList.add("bonne"); }
          else if (!b.classList.contains("mauvaise")) b.classList.add("estompe");
        });
      }
    };
  }

  /* Choix multiples : cocher toutes les bonnes réponses */
  function vueMulti(etat, zone) {
    const choix = etat.ep.choix;
    if (!etat.ordreAffiche) etat.ordreAffiche = melanger(choix.map((c, i) => i));
    const coches = new Set();
    zone.innerHTML = `<p class="petit doux">Plusieurs réponses possibles : cochez puis validez.</p><div class="choix-liste">${etat.ordreAffiche.map((ci, k) =>
      `<button class="choix case" type="button" data-ci="${ci}" aria-pressed="false"><span class="touche">${LETTRES[k]}</span><span class="coche" aria-hidden="true"></span><span>${echapper(choix[ci].texte)}</span></button>`).join("")}</div>`;
    const boutons = [...zone.querySelectorAll(".choix")];
    function basculer(b) {
      if (etat.reussi) return;
      const ci = Number(b.dataset.ci);
      if (coches.has(ci)) coches.delete(ci); else coches.add(ci);
      b.setAttribute("aria-pressed", String(coches.has(ci)));
      b.classList.toggle("selection", coches.has(ci));
    }
    boutons.forEach(b => b.addEventListener("click", () => basculer(b)));
    return {
      choixClavier(i) { if (boutons[i]) basculer(boutons[i]); },
      verifier() {
        if (!coches.size) { toast("Cochez au moins une réponse"); return null; }
        let fautes = 0;
        choix.forEach((c, i) => {
          if (c.correct !== coches.has(i)) fautes++;
          if (!c.correct && coches.has(i)) etat.mauvais.add(i);
          if (c.correct && !coches.has(i)) etat.mauvais.add("oubli-" + i);
        });
        if (!fautes) return { ok: true };
        return {
          ok: false,
          message: fautes === 1 ? "1 choix à revoir." : fautes + " choix à revoir.",
          detail: "Une case cochée à tort ou une case oubliée compte comme un choix à revoir.",
          tentative: [...coches].map(i => choix[i].texte).join(" · ")
        };
      },
      apresReussite() {
        boutons.forEach(b => {
          const c = choix[Number(b.dataset.ci)];
          b.disabled = true;
          b.classList.remove("selection");
          b.classList.add(c.correct ? "bonne" : "estompe");
        });
      }
    };
  }

  /* Remettre dans l'ordre (▲ ▼) */
  function rangs(etapes) {
    let rang = 0;
    return etapes.map((e, i) => { if (!(i > 0 && e.interchangeableAvecPrecedente)) rang = i; return rang; });
  }
  function evaluerOrdre(ordre, etapes) {
    const rg = rangs(etapes);
    const attendus = ordre.map(i => rg[i]).sort((a, b) => a - b);
    return ordre.map((i, p) => rg[i] === attendus[p]);
  }
  function vueOrdre(etat, zone) {
    const etapes = etat.ep.etapes;
    if (!etat.ordreAffiche) {
      let m;
      for (let k = 0; k < 20; k++) { m = melanger(etapes.map((e, i) => i)); if (!evaluerOrdre(m, etapes).every(Boolean)) break; }
      etat.ordreAffiche = m;
    }
    function dessiner(marquer) {
      const justes = marquer ? evaluerOrdre(etat.ordreAffiche, etapes) : null;
      zone.innerHTML = `<p class="petit doux">Utilisez ▲ ▼ pour déplacer les étapes, puis validez.</p><ol class="liste-ordre">${etat.ordreAffiche.map((i, p) => {
        const e = etapes[i];
        const cls = justes ? (justes[p] ? " bonne" : " mauvaise") : "";
        return `<li class="carte-ordre${cls}">
          <span class="pos">${p + 1}</span>
          <span class="txt">${echapper(e.texte)}${etat.reussi && e.regle ? ` <span class="badge badge-ko">🛡️ Règle ${e.regle}</span>` : ""}</span>
          ${etat.reussi ? "" : `<span class="fleches">
            <button class="btn-fleche" type="button" data-p="${p}" data-d="-1" aria-label="Monter"${p === 0 ? " disabled" : ""}>▲</button>
            <button class="btn-fleche" type="button" data-p="${p}" data-d="1" aria-label="Descendre"${p === etapes.length - 1 ? " disabled" : ""}>▼</button>
          </span>`}
        </li>`;
      }).join("")}</ol>`;
      zone.querySelectorAll(".btn-fleche").forEach(b => b.addEventListener("click", () => {
        const p = Number(b.dataset.p), d = Number(b.dataset.d);
        const o = etat.ordreAffiche;
        [o[p], o[p + d]] = [o[p + d], o[p]];
        dessiner(false);
        const cible = zone.querySelectorAll(".btn-fleche")[(p + d) * 2 + (d < 0 ? 0 : 1)];
        if (cible && !cible.disabled) cible.focus({ preventScroll: true });
      }));
    }
    dessiner(false);
    return {
      verifier() {
        const justes = evaluerOrdre(etat.ordreAffiche, etapes);
        const bons = justes.filter(Boolean).length;
        if (bons === etapes.length) return { ok: true };
        return {
          ok: false,
          message: `${bons} étape${bons > 1 ? "s" : ""} sur ${etapes.length} bien placée${bons > 1 ? "s" : ""}.`,
          detail: "Le jeu ne dit pas lesquelles : à vous de trouver !",
          tentative: etat.ordreAffiche.map(i => etapes[i].texte).join(" → ")
        };
      },
      apresReussite() { dessiner(true); }
    };
  }

  /* Associer une phrase à un levier */
  function vueAssocier(etat, zone) {
    const paires = etat.ep.paires;
    const options = etat.optionsAssocier || (etat.optionsAssocier = melanger(paires.map(p => p.droite).concat(etat.ep.intrus || [])));
    if (!etat.ordreAffiche) etat.ordreAffiche = melanger(paires.map((p, i) => i));
    zone.innerHTML = `<div class="liste-assoc">${etat.ordreAffiche.map(i => `
      <div class="assoc-ligne" data-i="${i}">
        <div class="assoc-gauche">${echapper(paires[i].gauche)}</div>
        <select aria-label="Levier pour : ${echapper(paires[i].gauche)}">
          <option value="">— Choisir un levier —</option>
          ${options.map(o => `<option value="${echapper(o)}">${echapper(o)}</option>`).join("")}
        </select>
      </div>`).join("")}</div>`;
    const lignes = [...zone.querySelectorAll(".assoc-ligne")];
    lignes.forEach(l => l.querySelector("select").addEventListener("change", () => {
      // signale un levier utilisé deux fois
      const vals = lignes.map(x => x.querySelector("select").value);
      lignes.forEach((x, k) => x.classList.toggle("doublon", vals[k] && vals.filter(v => v === vals[k]).length > 1));
    }));
    return {
      verifier() {
        const vals = lignes.map(l => l.querySelector("select").value);
        if (vals.some(v => !v)) { toast("Associez toutes les phrases"); return null; }
        const justes = lignes.filter((l, k) => paires[Number(l.dataset.i)].droite === vals[k]).length;
        if (justes === paires.length) return { ok: true };
        return {
          ok: false,
          message: `${justes} association${justes > 1 ? "s" : ""} juste${justes > 1 ? "s" : ""} sur ${paires.length}.`,
          detail: "Rappel : chaque levier ne sert qu'une fois.",
          tentative: lignes.map((l, k) => `${paires[Number(l.dataset.i)].gauche} → ${vals[k]}`).join(" · ")
        };
      },
      apresReussite() {
        lignes.forEach(l => {
          const p = paires[Number(l.dataset.i)];
          l.classList.add("bonne");
          l.querySelector("select").disabled = true;
          l.insertAdjacentHTML("beforeend", `<div class="petit doux assoc-pourquoi">${echapper(p.pourquoi)}</div>`);
        });
      }
    };
  }

  /* Enquête : lancer des tests en suivant l'entonnoir, puis conclure */
  function vueEnquete(etat, zone) {
    const tests = etat.ep.tests;
    if (!etat.ordreTests) etat.ordreTests = melanger(tests.map((t, i) => i));
    const etapes = window.CONTENU.entonnoir;
    zone.innerHTML = `
      <div class="enquete">
        <div class="enquete-tests">
          <div class="carte-titre">Tests disponibles</div>
          <div class="liste-tests" id="liste-tests"></div>
        </div>
        <details class="enquete-rappel">
          <summary>Rappel : la méthode en entonnoir</summary>
          <div id="rappel-entonnoir"></div>
        </details>
      </div>
      <div class="carte-titre espace-haut">Journal du banc</div>
      <div class="journal" id="journal"></div>
      <div class="carte-titre espace-haut">Votre conclusion</div>
      <div id="zone-conclusion"></div>`;

    function majTests() {
      $("liste-tests").innerHTML = etat.ordreTests.map(i => {
        const t = tests[i];
        const fait = etat.tests.includes(i);
        return `<button class="test${fait ? " fait" : ""}${fait && t.piege ? " piege" : ""}" type="button" data-i="${i}"${fait || etat.reussi ? " disabled" : ""}>
          <span class="test-ico">${fait ? (t.piege ? "⛔" : "✔") : "▶"}</span><span>${echapper(t.nom)}</span></button>`;
      }).join("");
      $("liste-tests").querySelectorAll(".test").forEach(b => b.addEventListener("click", () => lancer(Number(b.dataset.i))));
      const max = etat.tests.filter(i => !tests[i].piege).reduce((m, i) => Math.max(m, tests[i].entonnoir), -1);
      $("rappel-entonnoir").innerHTML = htmlEntonnoir(max);
    }

    function entreeJournal(i, saut) {
      const t = tests[i];
      const div = document.createElement("div");
      div.className = "entree pop" + (t.piege ? " piege" : "");
      div.innerHTML = `<div class="entree-nom">${t.piege ? "⛔" : "🔬"} ${echapper(t.nom)}</div>
        ${saut && !t.piege ? `<div class="entree-saut">⚠ Saut d'étape : « ${echapper(saut)} » n'a pas encore été fait.</div>` : ""}
        <div>${echapper(t.resultat)}</div>
        ${t.mesure ? '<div class="zone-appareil"></div>' : ""}`;
      return div;
    }

    function lancer(i) {
      if (enPause() || etat.reussi || etat.tests.includes(i)) return;
      const t = tests[i];
      // saut d'étape : un test (hors piège) d'une étape plus haute n'a pas été fait
      const manquant = tests.map((x, k) => k).find(k => !tests[k].piege && tests[k].entonnoir < t.entonnoir && !etat.tests.includes(k));
      const saut = manquant !== undefined ? tests[manquant].nom : null;
      etat.tests.push(i);
      if (saut) etat.sauts.push(i);
      const div = entreeJournal(i, saut);
      const journal = $("journal");
      journal.prepend(div);
      if (t.mesure) {
        arreterAppareil();
        appareil = new window.Amperemetre(div.querySelector(".zone-appareil"));
        appareil.brancher(t.mesure);
      }
      if (t.piege || saut) {
        etat.erreurs++;
        etat.tentatives.push((t.piege ? "Test interdit : " : "Saut d'étape : ") + t.nom);
        penaliser(R.penaliteErreurSec);
        sons.mauvais();
        toast((t.piege ? "⛔ Test refusé" : "⚠ Saut d'étape") + ` : −${R.penaliteErreurSec} s, −${R.malusErreur} pts`, 2600);
      } else {
        bip(700, .08, "sine", .1);
      }
      majTests();
    }

    majTests();
    // ré-affiche le journal si on revient sur la salle
    etat.tests.slice().forEach(i => {
      const div = entreeJournal(i, etat.sauts.includes(i) ? "étape précédente" : null);
      $("journal").prepend(div);
      if (tests[i].mesure) div.querySelector(".zone-appareil").innerHTML = '<p class="petit doux">Mesure déjà faite.</p>';
    });
    if (!etat.tests.length) $("journal").innerHTML = '<p class="petit doux journal-vide">Aucun test lancé pour l\'instant.</p>';
    const obs = new MutationObserver(() => { const v = zone.querySelector(".journal-vide"); if (v && zone.querySelectorAll(".entree").length) v.remove(); });
    obs.observe($("journal"), { childList: true });

    const conclusion = vueQcm(etat, $("zone-conclusion"), etat.ep.choix);
    return {
      choixClavier: conclusion.choixClavier,
      verifier: conclusion.verifier,
      apresReussite() { conclusion.apresReussite(); majTests(); obs.disconnect(); }
    };
  }

  /* Cadenas final */
  function vueCadenas(etat, zone) {
    const m = partie.mission;
    const ordre = etat.ep.ordre.map(id => salleSuivante(id, m));
    zone.innerHTML = `
      <div class="porte">
        <div class="porte-symboles">${ordre.map(e => `<span class="porte-sym" title="${echapper(e.salle)}">${e.icone}</span>`).join("")}</div>
        <div class="porte-chiffres">${ordre.map((e, k) => `<input class="chiffre-cadenas" type="text" inputmode="numeric" pattern="[0-9]" maxlength="1" aria-label="Chiffre ${k + 1} (${echapper(e.salle)})" autocomplete="off">`).join("")}</div>
        <div class="porte-cadenas" id="porte-cadenas">🔒</div>
      </div>`;
    const champs = [...zone.querySelectorAll(".chiffre-cadenas")];
    champs.forEach((c, k) => {
      c.addEventListener("input", () => {
        c.value = c.value.replace(/\D/g, "").slice(-1);
        if (c.value && champs[k + 1]) champs[k + 1].focus();
      });
      c.addEventListener("keydown", (ev) => {
        if (ev.key === "Backspace" && !c.value && champs[k - 1]) champs[k - 1].focus();
        if (ev.key === "ArrowLeft" && champs[k - 1]) champs[k - 1].focus();
        if (ev.key === "ArrowRight" && champs[k + 1]) champs[k + 1].focus();
      });
    });
    setTimeout(() => champs[0].focus({ preventScroll: true }), 50);
    return {
      verifier() {
        const saisi = champs.map(c => c.value).join("");
        if (saisi.length < champs.length) { toast("Complétez tous les chiffres"); return null; }
        if (saisi === codeCadenas(m, etat.ep)) return { ok: true };
        return { ok: false, message: "Le cadenas ne s'ouvre pas.", detail: "Vérifiez l'ordre des symboles sur la porte.", tentative: "Code essayé : " + saisi };
      },
      apresReussite() {
        champs.forEach(c => { c.disabled = true; c.classList.add("bon"); });
        $("porte-cadenas").textContent = "🔓";
      }
    };
  }

  /* ---------------- Pause ---------------- */
  function basculerPause() {
    if (!partie || partie.finMs !== null || $("ecran-jeu").classList.contains("cache")) return;
    if (enPause()) {
      partie.pauseCumulMs += performance.now() - partie.pauseDebut;
      partie.pauseDebut = null;
      $("voile-pause").classList.add("cache");
    } else {
      partie.pauseDebut = performance.now();
      $("voile-pause").classList.remove("cache");
      $("btn-reprendre").focus();
    }
    majChrono();
  }

  /* ---------------- Fin ---------------- */
  function terminer() {
    partie.finMs = performance.now();
    clearInterval(tick);
    arreterAppareil();
    majChrono();
    const m = partie.mission;
    const totalSalles = partie.salles.reduce((t, s) => t + s.points, 0);
    const restant = partie.duree ? tempsRestant() : 0;
    const bonus = partie.duree && restant > 0 ? Math.floor(restant / 60) * R.bonusParMinute : 0;
    const total = totalSalles + bonus;
    const ratio = totalSalles / (R.pointsSalle * partie.salles.length);
    let etoiles = ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : 1;
    const horsTemps = partie.duree && restant < 0;
    if (horsTemps) etoiles = Math.max(1, etoiles - 1);

    const cle = "escape.record." + m.id;
    const record = stockage.lire(cle, null);
    const nouveau = record === null || total > record;
    if (nouveau) stockage.ecrire(cle, total);

    sons.fin();
    $("fin-sur-titre").textContent = m.titre + (partie.equipe ? " · Équipe " + partie.equipe : "");
    $("fin-titre").textContent = horsTemps ? "🔓 Ouvert… mais hors délai !" : "🔓 Le cadenas s'ouvre !";
    $("fin-etoiles").innerHTML = [1, 2, 3].map(i => `<span class="${i <= etoiles ? "" : "eteinte"}">⭐</span>`).join("");
    $("fin-score").textContent = total;
    const erreurs = partie.salles.reduce((t, s) => t + s.erreurs, 0);
    const indices = partie.salles.reduce((t, s) => t + s.indices, 0);
    $("fin-detail").innerHTML = `${totalSalles} points de salles${bonus ? ` + ${bonus} de bonus temps` : ""} · ${erreurs} erreur${erreurs > 1 ? "s" : ""} · ${indices} indice${indices > 1 ? "s" : ""} · temps utilisé ${mmss(tempsEcoule())}${partie.duree ? " / " + mmss(partie.duree) : ""}${nouveau ? " · <b>nouveau record !</b>" : ""}`;
    $("fin-grade").textContent = etoiles === 3 ? "🏅 Technicien confirmé : prêt pour le comptoir et l'atelier !"
      : etoiles === 2 ? "🔧 Bon technicien : quelques points à revoir en correction."
      : "📚 À consolider : reprenez la correction salle par salle.";
    $("fin-recap").innerHTML = partie.salles.map(s => `
      <div class="recap-ligne">
        <span class="sym">${s.ep.icone}</span>
        <span class="titre">${echapper(s.ep.salle)}</span>
        <span class="petit doux">${s.erreurs ? s.erreurs + " err." : "sans faute"}${s.indices ? " · " + s.indices + " ind." : ""}</span>
        <span class="pts">${s.points}</span>
      </div>`).join("");
    afficher("ecran-fin");
  }

  /* ---------------- Solutions (correction et fiches) ---------------- */
  function htmlSolution(ep, mission, etat) {
    const valChoix = (c) => c.aValider ? `<span class="pourquoi">⚠ ${echapper(c.aValider)}</span>` : "";
    const listeChoix = (choix) => `<div class="corr-reponse">${choix.map((c, i) => {
      const faute = etat && (etat.mauvais.has(i) || etat.mauvais.has("oubli-" + i));
      const cls = c.correct ? "bonne" : (faute ? "mauvaise" : "estompe");
      const etiquette = c.correct ? (faute ? "Oubliée" : "Bonne réponse") : (faute ? "Choisie à tort" : "");
      return `<div class="choix ${cls}"><span class="touche">${c.correct ? "✓" : "✗"}</span>
        <span>${echapper(c.texte)}<span class="pourquoi">${echapper(c.pourquoi || "")}</span>${valChoix(c)}</span>
        ${etiquette ? `<span class="corr-etiquette">${etiquette}</span>` : ""}</div>`;
    }).join("")}</div>`;

    switch (ep.type) {
      case "qcm":
      case "multi":
        return listeChoix(ep.choix);
      case "ordre":
        return `<ol class="liste-ordre solution">${ep.etapes.map((e, i) => `<li class="carte-ordre bonne"><span class="pos">${i + 1}</span>
          <span class="txt">${echapper(e.texte)}${e.regle ? ` <span class="badge badge-ko">🛡️ Règle ${e.regle}</span>` : ""}${e.interchangeableAvecPrecedente ? ' <span class="badge">⇅ avec la précédente</span>' : ""}</span></li>`).join("")}</ol>`;
      case "associer":
        return `<div class="table-defile"><table class="table-solution"><thead><tr><th>Le client dit…</th><th>Levier</th><th>Pourquoi</th></tr></thead><tbody>
          ${ep.paires.map(p => `<tr><td>${echapper(p.gauche)}</td><td><b>${echapper(p.droite)}</b></td><td>${echapper(p.pourquoi)}</td></tr>`).join("")}
          </tbody></table></div>${(ep.intrus || []).length ? `<p class="petit doux">Levier en trop : ${ep.intrus.map(echapper).join(", ")}</p>` : ""}`;
      case "enquete": {
        const etapes = window.CONTENU.entonnoir;
        const tri = ep.tests.map((t, i) => i).sort((a, b) => ep.tests[a].entonnoir - ep.tests[b].entonnoir);
        let html = `<div class="table-defile"><table class="table-solution"><thead><tr><th>Étape de l'entonnoir</th><th>Test</th><th>Résultat et intérêt</th></tr></thead><tbody>
          ${tri.map(i => { const t = ep.tests[i]; return `<tr class="${t.piege ? "ligne-piege" : ""}"><td>${t.entonnoir + 1}. ${echapper(etapes[t.entonnoir] || "")}</td>
            <td>${t.piege ? "⛔ " : ""}${echapper(t.nom)}</td><td>${echapper(t.resultat)}<br><span class="doux">${echapper(t.pourquoi)}</span></td></tr>`; }).join("")}
          </tbody></table></div>`;
        if (etat && etat.tests.length) {
          html += `<p class="petit"><b>Vos tests, dans l'ordre :</b></p><ol class="petit">${etat.tests.map(i =>
            `<li>${echapper(ep.tests[i].nom)}${ep.tests[i].piege ? " <b class=\"ko\">⛔ test interdit</b>" : ""}${etat.sauts.includes(i) && !ep.tests[i].piege ? " <b class=\"ko\">⚠ saut d'étape</b>" : ""}</li>`).join("")}</ol>`;
        }
        html += `<p class="petit"><b>Conclusion :</b></p>` + listeChoix(ep.choix);
        return html;
      }
      case "cadenas": {
        const ordre = ep.ordre.map(id => salleSuivante(id, mission));
        return `<div class="porte solution"><div class="porte-symboles">${ordre.map(e => `<span class="porte-sym">${e.icone}</span>`).join("")}</div>
          <div class="porte-symboles">${ordre.map(e => `<span class="porte-sym chf">${e.chiffre}</span>`).join("")}</div></div>
          <p class="centre"><b>Code : ${codeCadenas(mission, ep)}</b></p>`;
      }
    }
    return "";
  }

  function htmlCarteSalle(ep, mission, numero, etat, avecIndices) {
    const statut = etat ? `<span class="badge ${etat.erreurs || etat.indices ? "badge-alerte" : "badge-ok"}">${etat.points} pts · ${etat.erreurs} erreur${etat.erreurs > 1 ? "s" : ""} · ${etat.indices} indice${etat.indices > 1 ? "s" : ""}</span>` : "";
    return `<div class="carte fiche-salle">
      <div class="salle-entete"><span class="salle-icone">${ep.icone}</span>
        <div><div class="carte-titre">Salle ${numero} · ${typeLibelle(ep.type)}${ep.chiffre !== null && ep.chiffre !== undefined ? " · chiffre " + ep.chiffre : ""}</div><h2>${echapper(ep.salle)}</h2></div></div>
      ${statut}
      <p class="doux">${echapper(ep.question)}</p>
      ${ep.constats ? `<ul class="constats petit">${ep.constats.map(c => `<li>${echapper(c)}</li>`).join("")}</ul>` : ""}
      ${ep.document && !etat ? htmlDocument(ep.document) : ""}
      ${etat && etat.tentatives.length ? `<div class="encadre encadre-ko"><strong>Vos erreurs</strong><ul class="petit">${etat.tentatives.map(t => `<li>${echapper(t)}</li>`).join("")}</ul></div>` : ""}
      ${htmlSolution(ep, mission, etat)}
      ${ep.explication ? `<div class="encadre"><strong>À retenir</strong>${echapper(ep.explication)}</div>` : ""}
      ${ep.securite ? `<div class="encadre encadre-securite"><strong>🛡️ Sécurité</strong>${echapper(ep.securite)}</div>` : ""}
      ${ep.vente ? `<div class="encadre encadre-vente"><strong>💬 Levier de vente</strong>${echapper(ep.vente)}</div>` : ""}
      ${avecIndices ? `<div class="encadre"><strong>💡 Indices</strong><ol class="petit">${ep.indices.map(t => `<li>${echapper(t)}</li>`).join("")}</ol></div>` : ""}
      ${badgeValider(ep.aValider)}
    </div>`;
  }

  function typeLibelle(t) {
    return { qcm: "Choix unique", multi: "Choix multiples", ordre: "Remettre dans l'ordre", associer: "Associer", enquete: "Enquête en entonnoir", cadenas: "Cadenas final" }[t] || t;
  }

  /* ---------------- Correction ---------------- */
  function ouvrirCorrection() { correctionIndex = 0; afficher("ecran-correction"); afficherCorrection(); }
  function afficherCorrection() {
    const n = partie.salles.length;
    const s = partie.salles[correctionIndex];
    $("corr-position").textContent = (correctionIndex + 1) + "/" + n;
    $("corr-prec").disabled = correctionIndex === 0;
    $("corr-suiv").disabled = correctionIndex === n - 1;
    $("zone-correction").innerHTML = htmlCarteSalle(s.ep, partie.mission, correctionIndex + 1, s, false);
    window.scrollTo({ top: 0 });
  }

  /* ---------------- Fiches formateur ---------------- */
  let ficheMission = null;
  function ouvrirFiches(idMission) {
    ficheMission = idMission;
    $("fiches-filtres").innerHTML = window.MISSIONS.map(m =>
      `<button class="btn${m.id === ficheMission ? " btn-secondaire" : ""}" type="button" data-m="${echapper(m.id)}">${echapper(m.titre)}</button>`).join("");
    $("fiches-filtres").querySelectorAll("button").forEach(b => b.addEventListener("click", () => ouvrirFiches(b.dataset.m)));
    const m = window.MISSIONS.find(x => x.id === ficheMission);
    const cad = m.epreuves.find(e => e.type === "cadenas");
    const nbValider = m.epreuves.filter(e => e.aValider).length;
    $("fiches-liste").innerHTML = `
      <div class="carte espace-haut">
        <div class="carte-titre">Mission · ${echapper(m.niveau)} · ${m.duree} min · ${m.epreuves.length} salles</div>
        <h2>${echapper(m.titre)}</h2>
        <p>${echapper(m.client.arrivee)}</p>
        <div class="bulle-client">${echapper(m.client.phrase)}</div>
        ${cad ? `<p><b>Code du cadenas : ${codeCadenas(m, cad)}</b> <span class="doux petit">(${cad.ordre.map(id => salleSuivante(id, m).icone).join(" ")})</span></p>` : ""}
        <p class="petit doux">${nbValider} salle${nbValider > 1 ? "s" : ""} avec un point ⚠ à valider.</p>
        <div class="encadre"><strong>Déroulé conseillé (environ 1 h)</strong>
          <ul class="petit">
            <li>5 min : présentation, constitution des équipes de 2 à 4, choix du nom d'équipe.</li>
            <li>${m.duree} min de jeu : une équipe par téléphone ou ordinateur (ou toute la salle ensemble sur le vidéoprojecteur). Le formateur circule, peut mettre en pause (touche P) et répondre aux questions.</li>
            <li>10 à 15 min : comparaison des scores, puis mode correction projeté, salle par salle.</li>
          </ul>
        </div>
        <div class="grille-2">
          <div><div class="carte-titre">Les 4 règles de sécurité</div>${htmlRegles()}</div>
          <div><div class="carte-titre">Les leviers de vente</div><ul class="petit">${window.CONTENU.leviers.map(l => `<li>${echapper(l)}</li>`).join("")}</ul></div>
        </div>
      </div>
      ${m.epreuves.map((ep, i) => htmlCarteSalle(ep, m, i + 1, null, true)).join("")}`;
    afficher("ecran-fiches");
  }

  /* ---------------- Clavier ---------------- */
  function clavier(ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const cible = ev.target;
    const champ = cible && (cible.tagName === "INPUT" || cible.tagName === "SELECT" || cible.tagName === "TEXTAREA");
    const k = ev.key;

    if (!$("ecran-jeu").classList.contains("cache") && partie) {
      if ((k === "p" || k === "P") && !champ) { ev.preventDefault(); basculerPause(); return; }
      if (enPause()) { if (k === "Enter" || k === "Escape") { ev.preventDefault(); basculerPause(); } return; }
      if (k === "Enter") {
        if (champ && cible.tagName === "SELECT") return;
        if (!champ && cible.tagName === "BUTTON" && cible.id !== "btn-valider" && !cible.classList.contains("choix")) return;
        ev.preventDefault(); valider(partie.salles[partie.index]); return;
      }
      if (champ) return;
      if (k === "i" || k === "I") { ev.preventDefault(); demanderIndice(partie.salles[partie.index]); return; }
      const n = LETTRES.indexOf(k);
      if (n >= 0 && vue && vue.choixClavier) { ev.preventDefault(); vue.choixClavier(n); }
      return;
    }
    if (!$("ecran-correction").classList.contains("cache")) {
      if (k === "ArrowRight" && correctionIndex < partie.salles.length - 1) { correctionIndex++; afficherCorrection(); }
      if (k === "ArrowLeft" && correctionIndex > 0) { correctionIndex--; afficherCorrection(); }
    }
  }

  /* ---------------- Initialisation ---------------- */
  function init() {
    window.Commun.initBarre();
    initAccueil();
    $("btn-go").addEventListener("click", () => demarrer(missionChoisie));
    $("btn-brief-retour").addEventListener("click", () => afficher("ecran-accueil"));
    $("btn-pause").addEventListener("click", basculerPause);
    $("btn-reprendre").addEventListener("click", basculerPause);
    $("btn-correction").addEventListener("click", ouvrirCorrection);
    $("btn-rejouer").addEventListener("click", () => demarrer(partie.mission));
    $("btn-accueil").addEventListener("click", () => { initAccueil(); afficher("ecran-accueil"); });
    $("corr-prec").addEventListener("click", () => { if (correctionIndex > 0) { correctionIndex--; afficherCorrection(); } });
    $("corr-suiv").addEventListener("click", () => { if (correctionIndex < partie.salles.length - 1) { correctionIndex++; afficherCorrection(); } });
    $("corr-quitter").addEventListener("click", () => afficher("ecran-fin"));
    $("fiches-imprimer").addEventListener("click", () => window.print());
    $("fiches-retour").addEventListener("click", () => afficher(partie && partie.finMs !== null ? "ecran-fin" : "ecran-accueil"));
    document.addEventListener("keydown", clavier);
    window.addEventListener("beforeunload", (ev) => {
      if (partie && partie.finMs === null && !$("ecran-jeu").classList.contains("cache")) { ev.preventDefault(); ev.returnValue = ""; }
    });
  }

  init();
})();
