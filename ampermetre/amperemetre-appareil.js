/* =====================================================================
   L'APPAREIL : simulation d'un ampèremètre USB (affichage V / A / W
   et courbe du courant en temps réel).
   Utilisation :
     const app = new Amperemetre(elementConteneur);
     app.brancher(scenario.mesure);   // lance l'affichage
     app.debrancher();                // arrête
   ===================================================================== */

(function () {
  const FENETRE = 12;      // secondes visibles sur la courbe
  const RAFRAICH_LCD = 300; // ms entre deux mises à jour des chiffres (comme un vrai appareil)

  /* Valeur de la courbe à l'instant t (interpolation linéaire entre les points) */
  function valeurA(points, t, index) {
    if (t <= points[0][0]) return points[0][index] ?? points[0][1];
    for (let i = 1; i < points.length; i++) {
      const [t1] = points[i];
      if (t <= t1) {
        const [t0] = points[i - 1];
        const v0 = points[i - 1][index], v1 = points[i][index];
        if (v0 === undefined || v1 === undefined) return undefined;
        const k = t1 === t0 ? 1 : (t - t0) / (t1 - t0);
        return v0 + (v1 - v0) * k;
      }
    }
    return points[points.length - 1][index];
  }

  function Amperemetre(conteneur) {
    conteneur.innerHTML = `
      <div class="appareil" aria-label="Ampèremètre USB">
        <div class="appareil-entete">
          <span><span class="voyant eteint"></span>Testeur USB</span>
          <span class="temps">00:00</span>
        </div>
        <div class="lcd">
          <div class="lcd-valeurs">
            <div class="lcd-valeur"><div class="nom">Tension</div><span class="chiffres v">-.--</span><span class="unite">V</span></div>
            <div class="lcd-valeur courant"><div class="nom">Courant</div><span class="chiffres a">-.--</span><span class="unite">A</span></div>
            <div class="lcd-valeur"><div class="nom">Puissance</div><span class="chiffres w">-.--</span><span class="unite">W</span></div>
          </div>
          <canvas aria-hidden="true"></canvas>
          <div class="lcd-pied"><span>Courant (A) — ${FENETRE} dernières secondes</span><span class="echelle"></span></div>
        </div>
        <div class="appareil-prises"><span>Chargeur</span><span>Téléphone</span></div>
        <div class="appareil-note"></div>
      </div>`;

    const el = {
      v: conteneur.querySelector(".v"),
      a: conteneur.querySelector(".a"),
      w: conteneur.querySelector(".w"),
      temps: conteneur.querySelector(".temps"),
      voyant: conteneur.querySelector(".voyant"),
      note: conteneur.querySelector(".appareil-note"),
      echelle: conteneur.querySelector(".echelle"),
      canvas: conteneur.querySelector("canvas")
    };
    const ctx = el.canvas.getContext("2d");

    let mesure = null;
    let debut = 0;
    let rafId = null;
    let historique = [];     // [{t, a}]
    let dernierLCD = 0;
    let echelleMax = 1.5;

    function dimensionner() {
      const r = el.canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      el.canvas.width = Math.max(1, Math.round(r.width * dpr));
      el.canvas.height = Math.max(1, Math.round(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function courantA(t) {
      const pts = mesure.courbe;
      const fin = pts[pts.length - 1][0];
      const tt = mesure.boucle && fin > 0 ? t % fin : t;
      let a = valeurA(pts, tt, 1);
      if (mesure.bruit && a > 0.005) a += (Math.random() * 2 - 1) * mesure.bruit;
      return Math.max(0, a);
    }
    function tensionA(t) {
      const pts = mesure.courbe;
      const fin = pts[pts.length - 1][0];
      const tt = mesure.boucle && fin > 0 ? t % fin : t;
      const v = valeurA(pts, tt, 2);
      return v === undefined ? mesure.tension : v;
    }

    function dessiner(maintenant) {
      const w = el.canvas.clientWidth, h = el.canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Grille
      ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--c-lcd-grille") || "#1d3328";
      ctx.lineWidth = 1;
      const pas = echelleMax <= 1 ? 0.25 : 0.5;
      ctx.font = "10px ui-monospace, monospace";
      ctx.fillStyle = "#4f7a63";
      for (let y = 0; y <= echelleMax + 1e-9; y += pas) {
        const py = h - (y / echelleMax) * (h - 8) - 2;
        ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(w, py); ctx.stroke();
        if (y > 0 && py > 14) ctx.fillText(y.toFixed(2), 2, py - 2);
      }
      for (let s = 0; s <= FENETRE; s += 2) {
        const px = (s / FENETRE) * w;
        ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke();
      }

      // Courbe
      if (historique.length > 1) {
        ctx.strokeStyle = "#ffd36b";
        ctx.lineWidth = 2;
        ctx.shadowColor = "rgba(255,211,107,.6)";
        ctx.shadowBlur = 6;
        ctx.beginPath();
        historique.forEach((p, i) => {
          const px = w - ((maintenant - p.t) / FENETRE) * w;
          const py = h - (Math.min(p.a, echelleMax) / echelleMax) * (h - 8) - 2;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    function boucle(ts) {
      const t = (ts - debut) / 1000;
      const a = courantA(t);
      historique.push({ t, a });
      while (historique.length && historique[0].t < t - FENETRE - 0.5) historique.shift();

      if (ts - dernierLCD > RAFRAICH_LCD) {
        dernierLCD = ts;
        const v = tensionA(t);
        el.v.textContent = v.toFixed(2);
        el.a.textContent = a.toFixed(2);
        el.w.textContent = (v * a).toFixed(2);
        const s = Math.floor(t);
        el.temps.textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
      }
      dessiner(t);
      rafId = requestAnimationFrame(boucle);
    }

    function brancher(m) {
      debrancher();
      mesure = m;
      historique = [];
      const max = Math.max(...m.courbe.map(p => p[1]));
      echelleMax = max <= 0.2 ? 0.5 : max <= 0.9 ? 1 : max <= 1.4 ? 1.5 : max <= 1.9 ? 2 : Math.ceil(max + 0.5);
      el.echelle.textContent = "max " + echelleMax.toFixed(1) + " A";
      el.note.textContent = m.note || "";
      el.voyant.classList.remove("eteint");
      dimensionner();
      debut = performance.now();
      dernierLCD = 0;
      rafId = requestAnimationFrame(boucle);
    }

    function debrancher() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      el.voyant.classList.add("eteint");
    }

    window.addEventListener("resize", () => { if (mesure) dimensionner(); });

    return { brancher, debrancher };
  }

  window.Amperemetre = Amperemetre;
})();
