/* =====================================================================
   OUTILS JAVASCRIPT COMMUNS (chrono, sons, plein écran, mode projection)
   Réutilisables par tous les outils de formation.
   ===================================================================== */

window.Commun = (function () {

  /* Mélange un tableau (copie) — Fisher-Yates */
  function melanger(tableau) {
    const t = tableau.slice();
    for (let i = t.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [t[i], t[j]] = [t[j], t[i]];
    }
    return t;
  }

  /* Échappe le texte avant insertion dans le HTML */
  function echapper(texte) {
    return String(texte)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* Stockage local tolérant aux erreurs (navigation privée, etc.) */
  const stockage = {
    lire(cle, defaut) {
      try { const v = localStorage.getItem(cle); return v === null ? defaut : JSON.parse(v); }
      catch (e) { return defaut; }
    },
    ecrire(cle, valeur) {
      try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch (e) { /* ignoré */ }
    }
  };

  /* ---------- Chrono avec pause ---------- */
  function Chrono(dureeSec, surTick, surFin) {
    let restant = dureeSec * 1000;
    let dernier = null;
    let id = null;
    let enPause = false;

    function boucle() {
      const maintenant = performance.now();
      restant -= maintenant - dernier;
      dernier = maintenant;
      if (restant <= 0) {
        restant = 0;
        arreter();
        surTick(0, dureeSec);
        surFin();
        return;
      }
      surTick(restant / 1000, dureeSec);
    }
    function demarrer() {
      if (id || restant <= 0) return;
      dernier = performance.now();
      id = setInterval(boucle, 100);
      enPause = false;
    }
    function arreter() { if (id) { clearInterval(id); id = null; } }
    return {
      demarrer,
      arreter,
      pause() { arreter(); enPause = true; },
      reprendre() { if (enPause) demarrer(); },
      get enPause() { return enPause; },
      get restant() { return restant / 1000; }
    };
  }

  /* ---------- Sons (générés, aucun fichier nécessaire) ---------- */
  let audioCtx = null;
  let sonActif = stockage.lire("formation.son", true);
  function bip(freq, duree, type, volume, delai) {
    if (!sonActif) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = audioCtx.currentTime + (delai || 0);
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume || 0.15, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duree);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + duree);
    } catch (e) { /* pas de son disponible */ }
  }
  const sons = {
    bon() { bip(660, .12, "sine"); bip(990, .2, "sine", .15, .1); },
    mauvais() { bip(200, .3, "square", .08); },
    tic() { bip(1200, .04, "square", .04); },
    fin() { [523, 659, 784, 1046].forEach((f, i) => bip(f, .2, "triangle", .15, i * .12)); }
  };

  /* ---------- Boutons de la barre du haut ---------- */
  function initBarre() {
    const html = document.documentElement;

    const btnSon = document.getElementById("btn-son");
    if (btnSon) {
      const maj = () => { btnSon.textContent = sonActif ? "🔊" : "🔇"; btnSon.setAttribute("aria-pressed", String(!sonActif)); btnSon.title = sonActif ? "Couper le son" : "Activer le son"; };
      maj();
      btnSon.addEventListener("click", () => { sonActif = !sonActif; stockage.ecrire("formation.son", sonActif); maj(); });
    }

    const btnProj = document.getElementById("btn-projection");
    if (btnProj) {
      const maj = (actif) => { html.classList.toggle("projection", actif); btnProj.setAttribute("aria-pressed", String(actif)); };
      maj(stockage.lire("formation.projection", false));
      btnProj.addEventListener("click", () => {
        const actif = !html.classList.contains("projection");
        stockage.ecrire("formation.projection", actif);
        maj(actif);
        window.dispatchEvent(new Event("resize"));
      });
    }

    const btnPE = document.getElementById("btn-plein-ecran");
    if (btnPE) {
      if (!document.fullscreenEnabled) { btnPE.classList.add("cache"); }
      btnPE.addEventListener("click", () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => {});
      });
    }
  }

  /* Liste HTML des 4 règles de sécurité */
  function htmlRegles() {
    return '<ol class="regles-securite">' + window.CONTENU.regles.map((r, i) =>
      `<li><span class="num">${i + 1}</span><span>${echapper(r)}</span></li>`).join("") + "</ol>";
  }

  /* Entonnoir de diagnostic, avec une étape mise en avant */
  function htmlEntonnoir(etapeActive) {
    const etapes = window.CONTENU.entonnoir;
    return '<div class="entonnoir" aria-label="Méthode de diagnostic en entonnoir">' + etapes.map((e, i) => {
      const largeur = 100 - i * (55 / Math.max(1, etapes.length - 1));
      return `<div class="etape${i === etapeActive ? " active" : ""}" style="width:${largeur}%">${i + 1}. ${echapper(e)}</div>`;
    }).join("") + "</div>";
  }

  return { melanger, echapper, stockage, Chrono, sons, bip, initBarre, htmlRegles, htmlEntonnoir };
})();
