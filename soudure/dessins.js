/* =====================================================================
   DESSINS DES SOUDURES (SVG générés, aucune photo)
   ---------------------------------------------------------------------
   Quatre vues, toutes dans un cadre de 400 × 260 :
     "dessus"     : composant CMS (condensateur / résistance) vu au
                    microscope, de dessus
     "profil"     : le même composant vu en coupe, de côté
     "broches"    : rangée de pattes d'un circuit intégré, de dessus
     "traversant" : composant traversant vu en coupe (carte d'entraînement)

   Chaque cas de cas.js choisit une vue et ses paramètres (voir en tête
   de cas.js). Les dessins sont des SCHÉMAS pédagogiques : ils exagèrent
   volontairement les défauts pour qu'on les voie en salle.
   ===================================================================== */

window.Dessins = (function () {
  let compteur = 0;

  /* Petit générateur pseudo-aléatoire, pour que le grain d'une
     soudure froide soit toujours dessiné pareil */
  function alea(graine) {
    let s = (graine >>> 0) || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  /* ---------- Dégradés, motifs et filtres communs ---------- */
  function defs(p) {
    const r = alea(7);
    let grain = "";
    for (let i = 0; i < 26; i++) {
      const fonce = r() < .55;
      grain += `<circle cx="${(r() * 22).toFixed(1)}" cy="${(r() * 22).toFixed(1)}" r="${(0.6 + r() * 1.4).toFixed(1)}" fill="${fonce ? "rgba(45,50,55,.45)" : "rgba(255,255,255,.4)"}"/>`;
    }
    return `<defs>
      <linearGradient id="${p}masque" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b7d49"/><stop offset="1" stop-color="#175230"/></linearGradient>
      <linearGradient id="${p}or" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4d283"/><stop offset="1" stop-color="#c08d2d"/></linearGradient>
      <linearGradient id="${p}cuivre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e29b5a"/><stop offset="1" stop-color="#a45f26"/></linearGradient>
      <linearGradient id="${p}metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef0f2"/><stop offset=".5" stop-color="#aab1b8"/><stop offset="1" stop-color="#d6dbdf"/></linearGradient>
      <linearGradient id="${p}metalH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9ea6ad"/><stop offset=".45" stop-color="#f2f4f6"/><stop offset="1" stop-color="#8f979e"/></linearGradient>
      <linearGradient id="${p}etainG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#97a0a8"/><stop offset=".6" stop-color="#dde2e6"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
      <linearGradient id="${p}etainV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8e979f"/><stop offset=".5" stop-color="#f7f9fa"/><stop offset="1" stop-color="#8e979f"/></linearGradient>
      <linearGradient id="${p}etainMat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9da4aa"/><stop offset=".6" stop-color="#c3c8cc"/><stop offset="1" stop-color="#d4d8db"/></linearGradient>
      <linearGradient id="${p}etainFroid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a9adb0"/><stop offset="1" stop-color="#6f7579"/></linearGradient>
      <linearGradient id="${p}etainProfil" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#d3d9de"/><stop offset="1" stop-color="#868f97"/></linearGradient>
      <linearGradient id="${p}etainProfilMat" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dde0"/><stop offset=".5" stop-color="#bcc2c6"/><stop offset="1" stop-color="#959ca2"/></linearGradient>
      <radialGradient id="${p}boule" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#e4e8eb"/><stop offset="1" stop-color="#737c84"/></radialGradient>
      <radialGradient id="${p}bruni" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5b3108" stop-opacity=".85"/><stop offset=".55" stop-color="#6e4513" stop-opacity=".55"/><stop offset="1" stop-color="#6e4513" stop-opacity="0"/></radialGradient>
      <linearGradient id="${p}fond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset="1" stop-color="#d4dbe3"/></linearGradient>
      <pattern id="${p}grain" width="22" height="22" patternUnits="userSpaceOnUse">${grain}</pattern>
      <pattern id="${p}fibre" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="10" height="10" fill="#cfc196"/><path d="M0 2.5h10M0 7.5h10" stroke="#b8a878" stroke-width="1.6"/></pattern>
      <filter id="${p}ombre" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="4" dy="6" stdDeviation="3" flood-color="#000" flood-opacity=".5"/></filter>
      <filter id="${p}flou" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>`;
  }

  /* =================================================================
     VUE DE DESSUS — composant CMS à deux terminaisons
     o.gauche / o.droite : "bon" | "mat" | "manque" | "exces" | "froid"
                           | "etame" | "arrache" | "aucun"
     o.composant : "condensateur" | "resistance" | null (emplacement vide)
     o.decalage  : { dx, dy, rot } (composant mal placé)
     o.billes    : [[x, y, r], ...]
     o.surchauffe: true
     o.repere    : texte sérigraphié (ex. "C12")
     ================================================================= */
  function soudureDessus(p, etat, cote) {
    // Tout est dessiné pour le côté gauche ; le côté droit est en miroir.
    switch (etat) {
      case "bon":
        return `<rect x="63" y="93" width="88" height="74" rx="12" fill="url(#${p}etainG)"/>
          <ellipse cx="118" cy="110" rx="20" ry="6" fill="#fff" opacity=".55"/>`;
      case "mat":
        return `<rect x="63" y="93" width="88" height="74" rx="12" fill="url(#${p}etainMat)"/>
          <rect x="63" y="93" width="88" height="74" rx="12" fill="url(#${p}grain)" opacity=".14"/>
          <ellipse cx="118" cy="110" rx="18" ry="5" fill="#fff" opacity=".25"/>`;
      case "manque":
        return `<rect x="104" y="104" width="46" height="52" rx="8" fill="url(#${p}etainG)"/>
          <ellipse cx="128" cy="112" rx="8" ry="3" fill="#fff" opacity=".5"/>`;
      case "froid":
        return `<path d="M78 112 C74 98 92 92 102 100 C108 94 118 96 117 106 C124 112 120 122 116 128 C122 138 118 150 108 152 C104 162 88 162 84 152 C72 150 70 136 78 130 C70 124 72 116 78 112 Z" fill="url(#${p}etainFroid)"/>
          <path d="M78 112 C74 98 92 92 102 100 C108 94 118 96 117 106 C124 112 120 122 116 128 C122 138 118 150 108 152 C104 162 88 162 84 152 C72 150 70 136 78 130 C70 124 72 116 78 112 Z" fill="url(#${p}grain)"/>
          <path d="M110 106 Q103 130 110 152" fill="none" stroke="#2f3438" stroke-width="2.6" stroke-linecap="round"/>`;
      case "etame":
        return `<rect x="62" y="92" width="86" height="76" rx="10" fill="url(#${p}etainMat)"/>
          <ellipse cx="102" cy="112" rx="26" ry="7" fill="#fff" opacity=".35"/>`;
      default:
        return "";
    }
  }

  function vueDessus(p, o) {
    const etatG = o.gauche || "bon";
    const etatD = o.droite || "bon";
    let s = `<rect width="400" height="260" fill="url(#${p}masque)"/>`;
    // Pistes sous le vernis + vias
    s += `<path d="M0 130 H60 M340 130 H400" stroke="#33905a" stroke-width="16"/>
      <path d="M200 260 V215 L250 190" fill="none" stroke="#33905a" stroke-width="10"/>
      <circle cx="36" cy="44" r="9" fill="url(#${p}or)"/><circle cx="36" cy="44" r="4" fill="#0d2a18"/>
      <circle cx="366" cy="222" r="9" fill="url(#${p}or)"/><circle cx="366" cy="222" r="4" fill="#0d2a18"/>
      <circle cx="250" cy="190" r="8" fill="url(#${p}or)"/><circle cx="250" cy="190" r="3.5" fill="#0d2a18"/>`;
    if (o.repere) s += `<text x="200" y="66" text-anchor="middle" font-family="monospace" font-size="22" font-weight="700" fill="#f2f2ea" opacity=".9">${o.repere}</text>`;
    if (o.surchauffe) {
      s += `<ellipse cx="200" cy="130" rx="190" ry="125" fill="url(#${p}bruni)"/>
        <g fill="none" stroke="#c9b27a" stroke-width="2" opacity=".8"><ellipse cx="172" cy="196" rx="14" ry="9"/><ellipse cx="236" cy="62" rx="11" ry="7"/><ellipse cx="300" cy="196" rx="9" ry="6"/></g>`;
    }

    // Pastilles
    const pastille = (x) => `<rect x="${x}" y="90" width="90" height="80" rx="4" fill="url(#${p}or)"/>`;
    if (etatG === "arrache") {
      s += `<rect x="60" y="90" width="90" height="80" rx="4" fill="url(#${p}fibre)"/>
        <rect x="60" y="90" width="90" height="80" rx="4" fill="none" stroke="#7d6a3a" stroke-width="2"/>
        <rect x="0" y="122" width="44" height="16" fill="url(#${p}or)"/>
        <path d="M44 122 L50 126 L45 130 L51 134 L44 138 Z" fill="url(#${p}or)"/>
        <rect x="44" y="122" width="16" height="16" fill="#cfc196"/>`;
    } else {
      s += pastille(60);
    }
    s += pastille(250);

    // Soudures sous le composant (côté droit en miroir)
    const sousG = etatG === "exces" ? "" : soudureDessus(p, etatG, "g");
    const sousD = etatD === "exces" ? "" : soudureDessus(p, etatD, "d");
    s += sousG + `<g transform="matrix(-1 0 0 1 400 0)">${sousD}</g>`;

    // Composant
    if (o.composant) {
      const d = o.decalage || { dx: 0, dy: 0, rot: 0 };
      const corps = o.composant === "resistance" ? "#1d1f22" : "#c39457";
      s += `<g transform="translate(${d.dx || 0} ${d.dy || 0}) rotate(${d.rot || 0} 200 130)">
        <rect x="117" y="106" width="170" height="56" rx="4" fill="#000" opacity=".25" filter="url(#${p}flou)"/>
        <rect x="115" y="102" width="170" height="56" rx="4" fill="${corps}"/>
        <rect x="115" y="102" width="170" height="14" rx="4" fill="#fff" opacity="${o.composant === "resistance" ? ".08" : ".18"}"/>
        ${o.composant === "resistance" ? `<text x="200" y="138" text-anchor="middle" font-family="monospace" font-size="20" font-weight="700" fill="#e8e8e8">103</text>` : ""}
        ${o.surchauffe ? `<rect x="148" y="102" width="104" height="56" fill="#1b0d02" opacity=".55"/><path d="M170 102 L182 122 L176 134 L192 158" fill="none" stroke="#0b0b0b" stroke-width="2.4"/>` : ""}
        <rect x="115" y="102" width="33" height="56" rx="3" fill="url(#${p}metal)"/>
        <rect x="252" y="102" width="33" height="56" rx="3" fill="url(#${p}metal)"/>
        ${etatG === "bon" || etatG === "mat" ? `<rect x="115" y="102" width="14" height="56" fill="#fff" opacity=".22"/>` : ""}
        ${etatD === "bon" || etatD === "mat" ? `<rect x="271" y="102" width="14" height="56" fill="#fff" opacity=".22"/>` : ""}
      </g>`;
    }

    // Soudures par-dessus (excès d'étain qui recouvre la terminaison)
    if (etatG === "exces") s += `<ellipse cx="116" cy="130" rx="62" ry="50" fill="url(#${p}boule)"/>`;
    if (etatD === "exces") s += `<ellipse cx="284" cy="130" rx="62" ry="50" fill="url(#${p}boule)"/>`;

    // Pastille arrachée : la pastille de cuivre soulevée et retournée
    if (etatG === "arrache") {
      s += `<g filter="url(#${p}ombre)">
        <path d="M58 50 L132 40 Q142 40 143 50 L150 88 Q151 96 142 98 L70 106 Q60 107 58 98 Z" fill="url(#${p}or)"/>
        <path d="M58 50 L132 40 Q142 40 143 50 L150 88 Q151 96 142 98 L70 106 Q60 107 58 98 Z" fill="#fff" opacity=".12"/>
        <path d="M58 72 L40 74 L36 82 L58 86 Z" fill="url(#${p}or)"/>
      </g>`;
    }

    // Billes d'étain
    (o.billes || []).forEach(([x, y, r]) => {
      s += `<circle cx="${x + 1.5}" cy="${y + 2}" r="${r}" fill="#000" opacity=".3"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${p}boule)"/>`;
    });

    // Flux carbonisé
    if (o.surchauffe) {
      s += `<g fill="#3a1f05" opacity=".75">
        <path d="M66 176 C80 170 104 178 118 172 C130 180 120 194 100 192 C84 196 64 190 66 176 Z"/>
        <path d="M262 74 C280 66 300 76 318 70 C330 78 316 90 296 88 C278 92 258 86 262 74 Z"/>
        <circle cx="330" cy="180" r="7"/><circle cx="76" cy="82" r="5"/>
      </g>`;
    }
    return s;
  }

  /* =================================================================
     VUE EN COUPE (PROFIL) — composant CMS posé sur ses pastilles
     o.gauche / o.droite : "bon" | "mat" | "manque" | "exces" | "froid"
     o.dresse : true (composant relevé côté gauche : effet pierre tombale)
     ================================================================= */
  function filetProfil(p, etat) {
    // Côté gauche : pastille de x=55 à 150, terminaison de x=108 à 134
    switch (etat) {
      case "bon":
        return `<path d="M58 184 Q105 183 108 126 L108 184 Z" fill="url(#${p}etainProfil)"/>
          <path d="M74 181 Q100 177 104 142" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>`;
      case "mat":
        return `<path d="M58 184 Q105 183 108 126 L108 184 Z" fill="url(#${p}etainProfilMat)"/>
          <path d="M58 184 Q105 183 108 126 L108 184 Z" fill="url(#${p}grain)" opacity=".35"/>`;
      case "manque":
        return `<path d="M94 184 Q107 184 108 168 L108 184 Z" fill="url(#${p}etainProfil)"/>`;
      case "exces":
        return ""; // dessiné par-dessus la terminaison (voir plus bas)
      case "froid":
        return `<path d="M76 184 C62 181 60 152 80 142 C92 136 104 142 106 154 C108 166 102 178 96 184 Z" fill="url(#${p}etainFroid)"/>
          <path d="M76 184 C62 181 60 152 80 142 C92 136 104 142 106 154 C108 166 102 178 96 184 Z" fill="url(#${p}grain)"/>
          <path d="M99 150 L104 166 L100 178" fill="none" stroke="#24292d" stroke-width="2.4" stroke-linecap="round"/>`;
      default:
        return "";
    }
  }

  function vueProfil(p, o) {
    let s = `<rect width="400" height="260" fill="url(#${p}fond)"/>`;
    // Carte : âme en fibre de verre + vernis vert autour des pastilles
    s += `<rect x="0" y="190" width="400" height="70" fill="url(#${p}fibre)"/>
      <rect x="0" y="185" width="55" height="5" fill="#2b7d49"/><rect x="150" y="185" width="100" height="5" fill="#2b7d49"/><rect x="345" y="185" width="55" height="5" fill="#2b7d49"/>
      <rect x="55" y="184" width="95" height="6" fill="url(#${p}cuivre)"/><rect x="250" y="184" width="95" height="6" fill="url(#${p}cuivre)"/>`;

    const etatG = o.gauche || "bon";
    const etatD = o.droite || "bon";
    const composant = `
      <rect x="128" y="120" width="144" height="60" fill="#c9a46c"/>
      <g stroke="#8c6a3a" stroke-width="1.4" opacity=".55">
        <path d="M134 132 H250 M150 141 H266 M134 150 H250 M150 159 H266 M134 168 H250"/>
      </g>
      <rect x="108" y="116" width="26" height="66" rx="3" fill="url(#${p}metalH)"/>
      <rect x="266" y="116" width="26" height="66" rx="3" fill="url(#${p}metalH)"/>`;

    if (o.dresse) {
      // Pivot sur l'angle bas-droit : la terminaison gauche est en l'air
      s += `<path d="M64 184 Q84 162 104 184 Z" fill="url(#${p}boule)"/>`;
      s += `<g transform="rotate(24 292 182)">${composant}</g>`;
      s += `<path d="M60 184 Q100 184 104 160 L110 184 Z" fill="url(#${p}etainProfil)" transform="matrix(-1 0 0 1 400 0)"/>`;
      return s;
    }

    // Étain sous les terminaisons
    s += `<rect x="108" y="181" width="26" height="4" fill="#b9c0c6"/><rect x="266" y="181" width="26" height="4" fill="#b9c0c6"/>`;
    s += filetProfil(p, etatG);
    s += `<g transform="matrix(-1 0 0 1 400 0)">${filetProfil(p, etatD)}</g>`;
    s += composant;
    const exces = `<path d="M50 184 C38 132 74 98 118 104 C132 106 140 112 138 120 L134 120 L134 184 Z" fill="url(#${p}boule)"/>`;
    if (etatG === "exces") s += exces;
    if (etatD === "exces") s += `<g transform="matrix(-1 0 0 1 400 0)">${exces}</g>`;
    return s;
  }

  /* =================================================================
     VUE DE DESSUS — rangée de 6 pattes (circuit intégré / connecteur)
     o.pattes : tableau de 6 états "bon" | "manque" | "exces" | "froid" | "souleve"
     o.ponts  : [[i, j], ...] pattes reliées par un pont (indices 0 à 5)
     o.pontFin: true pour un pont très fin (filament)
     o.decalage : dx en pixels (pattes à côté de leurs pastilles)
     ================================================================= */
  function vueBroches(p, o) {
    const pattes = o.pattes || ["bon", "bon", "bon", "bon", "bon", "bon"];
    const dx = o.decalage || 0;
    const cx = (i) => 75 + i * 50;
    let s = `<rect width="400" height="260" fill="url(#${p}masque)"/>`;
    s += pattes.map((_, i) => `<path d="M${cx(i)} 222 V260" stroke="#33905a" stroke-width="10"/>`).join("");
    // Pastilles
    s += pattes.map((_, i) => `<rect x="${cx(i) - 15}" y="140" width="30" height="82" rx="3" fill="url(#${p}or)"/>`).join("");

    // Étain sous les pattes
    pattes.forEach((etat, i) => {
      const x = cx(i);
      if (etat === "bon" && dx) s += `<rect x="${x - 15 + dx}" y="144" width="${30 - dx}" height="74" rx="8" fill="url(#${p}etainV)"/>`;
      else if (etat === "bon") s += `<rect x="${x - 14}" y="144" width="28" height="74" rx="10" fill="url(#${p}etainV)"/>`;
      if (etat === "manque") s += `<rect x="${x - 9}" y="184" width="18" height="18" rx="6" fill="url(#${p}etainV)"/>`;
      if (etat === "souleve") s += `<ellipse cx="${x}" cy="200" rx="12" ry="14" fill="url(#${p}boule)"/>`;
    });

    // Boîtier + pattes
    s += `<g transform="translate(${dx} 0)">
      <rect x="34" y="18" width="340" height="84" rx="6" fill="#000" opacity=".3" filter="url(#${p}flou)"/>
      <rect x="30" y="14" width="340" height="84" rx="6" fill="#1f2226"/>
      <rect x="30" y="14" width="340" height="18" rx="6" fill="#fff" opacity=".06"/>
      <circle cx="52" cy="36" r="6" fill="#3a3e44"/>
      <text x="200" y="64" text-anchor="middle" font-family="monospace" font-size="20" font-weight="700" fill="#8b9096">U1</text>`;
    pattes.forEach((etat, i) => {
      const x = cx(i);
      if (etat === "souleve") {
        s += `<rect x="${x - 6}" y="196" width="20" height="12" rx="5" fill="#000" opacity=".45" filter="url(#${p}flou)"/>
          <g filter="url(#${p}ombre)"><rect x="${x - 10}" y="98" width="20" height="88" rx="3" fill="url(#${p}metalH)"/>
          <rect x="${x - 10}" y="98" width="20" height="26" fill="#000" opacity=".22"/></g>`;
      } else {
        s += `<rect x="${x - 10}" y="98" width="20" height="98" rx="3" fill="url(#${p}metalH)"/>
          <rect x="${x - 10}" y="98" width="20" height="30" fill="#000" opacity=".22"/>`;
        if (etat === "bon") s += `<rect x="${x - 10}" y="150" width="20" height="46" fill="#fff" opacity=".16"/>
          <path d="M${x - 10} 196 H${x + 10} L${x + 13} 214 H${x - 13} Z" fill="url(#${p}etainV)" opacity=".95"/>`;
      }
    });
    s += `</g>`;

    // Défauts dessinés par-dessus les pattes
    pattes.forEach((etat, i) => {
      const x = cx(i);
      if (etat === "exces") s += `<ellipse cx="${x}" cy="176" rx="21" ry="42" fill="url(#${p}boule)"/>`;
      if (etat === "froid") {
        const d = `M${x - 12} 160 C${x - 20} 150 ${x - 4} 144 ${x + 2} 152 C${x + 14} 146 ${x + 18} 160 ${x + 12} 168 C${x + 20} 176 ${x + 16} 192 ${x + 8} 194 C${x + 10} 206 ${x - 8} 210 ${x - 10} 200 C${x - 20} 198 ${x - 20} 184 ${x - 12} 180 C${x - 20} 174 ${x - 18} 164 ${x - 12} 160 Z`;
        s += `<path d="${d}" fill="url(#${p}etainFroid)"/><path d="${d}" fill="url(#${p}grain)"/>
          <path d="M${x - 9} 176 Q${x} 172 ${x + 9} 178" fill="none" stroke="#2a2f33" stroke-width="2.4" stroke-linecap="round"/>`;
      }
    });
    (o.ponts || []).forEach(([a, b]) => {
      const xm = (cx(a) + cx(b)) / 2;
      if (o.pontFin) {
        s += `<rect x="${cx(a) + 8}" y="186" width="${cx(b) - cx(a) - 16}" height="7" rx="3.5" fill="url(#${p}metal)"/>
          <rect x="${cx(a) + 10}" y="187" width="${cx(b) - cx(a) - 20}" height="2" rx="1" fill="#fff" opacity=".8"/>`;
      } else {
        s += `<path d="M${cx(a) - 10} 176 C${cx(a) - 14} 150 ${xm} 156 ${xm} 160 C${xm} 156 ${cx(b) + 14} 150 ${cx(b) + 10} 176 C${cx(b) + 14} 206 ${xm} 202 ${xm} 200 C${xm} 202 ${cx(a) - 14} 206 ${cx(a) - 10} 176 Z" fill="url(#${p}boule)"/>`;
      }
    });
    return s;
  }

  /* =================================================================
     VUE EN COUPE — composant traversant, côté soudure vers le haut
     o.etat : "bon" | "manque" | "exces" | "froid" | "arrache"
     ================================================================= */
  function vueTraversant(p, o) {
    const etat = o.etat || "bon";
    let s = `<rect width="400" height="260" fill="url(#${p}fond)"/>`;
    // Carte en coupe
    s += `<rect x="0" y="150" width="400" height="50" fill="url(#${p}fibre)"/>
      <rect x="0" y="146" width="145" height="5" fill="#2b7d49"/><rect x="255" y="146" width="145" height="5" fill="#2b7d49"/>
      <rect x="0" y="199" width="145" height="5" fill="#2b7d49"/><rect x="255" y="199" width="145" height="5" fill="#2b7d49"/>`;
    // Trou métallisé (fût) + pastilles annulaires dessus/dessous
    s += `<rect x="180" y="146" width="40" height="58" fill="#2a2a2a"/>
      <rect x="180" y="146" width="4" height="58" fill="url(#${p}cuivre)"/><rect x="216" y="146" width="4" height="58" fill="url(#${p}cuivre)"/>
      <rect x="145" y="199" width="110" height="6" fill="url(#${p}cuivre)"/>`;
    // Remplissage du trou par l'étain
    if (etat === "manque") s += `<rect x="184" y="146" width="32" height="14" fill="#b9c0c6"/>`;
    else s += `<rect x="184" y="146" width="32" height="58" fill="#b4bbc2"/><rect x="184" y="200" width="32" height="6" fill="#b4bbc2"/>`;
    // Corps du composant (en bas, côté composants)
    s += `<rect x="150" y="232" width="100" height="40" rx="14" fill="#5d8fc9"/><rect x="172" y="232" width="9" height="40" fill="#8b5a2b"/><rect x="194" y="232" width="9" height="40" fill="#1d1d1d"/><rect x="216" y="232" width="9" height="40" fill="#d63a2a"/>`;

    const patte = `<rect x="194" y="52" width="12" height="182" fill="url(#${p}metalH)"/><path d="M194 52 L206 52 L206 56 L194 58 Z" fill="#7f878e"/>`;

    if (etat === "arrache") {
      // Moitié gauche normale, moitié droite : pastille + étain soulevés
      s += `<rect x="145" y="141" width="37" height="6" fill="url(#${p}cuivre)"/>`;
      s += patte;
      s += `<path d="M147 141 Q192 140 194 82 L194 141 Z" fill="url(#${p}etainProfil)"/>`;
      s += `<path d="M216 146 L255 146 L255 132 Z" fill="#1a1a1a"/>`;
      s += `<g transform="rotate(-16 216 146)">
        <rect x="216" y="141" width="40" height="6" fill="url(#${p}cuivre)"/>
        <path d="M147 141 Q192 140 194 92 L194 141 Z" fill="url(#${p}etainProfil)" transform="matrix(-1 0 0 1 400 0)"/>
      </g>
      <path d="M216 146 L222 158 L217 170" fill="none" stroke="#1a1a1a" stroke-width="2.4"/>`;
      return s;
    }

    s += `<rect x="145" y="141" width="110" height="6" fill="url(#${p}cuivre)"/>`;
    s += patte;
    switch (etat) {
      case "bon":
        s += `<path d="M147 141 Q192 140 194 82 L194 141 Z" fill="url(#${p}etainProfil)"/>
          <path d="M147 141 Q192 140 194 82 L194 141 Z" fill="url(#${p}etainProfil)" transform="matrix(-1 0 0 1 400 0)"/>
          <path d="M162 138 Q186 134 190 100" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>`;
        break;
      case "manque":
        s += `<path d="M172 141 Q192 141 194 126 L194 141 Z" fill="url(#${p}etainProfil)"/>
          <path d="M228 141 Q208 141 206 126 L206 141 Z" fill="url(#${p}etainProfil)"/>`;
        break;
      case "exces":
        s += `<path d="M138 141 C120 74 162 34 200 34 C238 34 280 74 262 141 Z" fill="url(#${p}boule)"/>`;
        break;
      case "froid": {
        const g = `M160 141 C146 136 146 104 168 98 C178 95 186 100 190 108 L190 141 Z`;
        s += `<path d="${g}" fill="url(#${p}etainFroid)"/><path d="${g}" fill="url(#${p}grain)"/>
          <g transform="matrix(-1 0 0 1 400 0)"><path d="${g}" fill="url(#${p}etainFroid)"/><path d="${g}" fill="url(#${p}grain)"/></g>
          <rect x="190" y="100" width="4" height="41" fill="#22272b"/><rect x="206" y="100" width="4" height="41" fill="#22272b"/>`;
        break;
      }
    }
    return s;
  }

  /* ---------- Repères de correction (cercles + étiquettes) ---------- */
  function reperes(zones, ok) {
    const couleur = ok ? "#1f9d55" : "#d0342c";
    return (zones || []).map((z) => {
      const lx = Math.max(6, Math.min(394 - z.texte.length * 7.4, z.x - z.texte.length * 3.7));
      const ly = z.y - z.r - 10 < 18 ? z.y + z.r + 22 : z.y - z.r - 8;
      return `<circle cx="${z.x}" cy="${z.y}" r="${z.r}" fill="none" stroke="#fff" stroke-width="6" opacity=".8"/>
        <circle cx="${z.x}" cy="${z.y}" r="${z.r}" fill="none" stroke="${couleur}" stroke-width="3.5" stroke-dasharray="9 5"/>
        <rect x="${lx - 5}" y="${ly - 15}" width="${z.texte.length * 7.4 + 10}" height="21" rx="5" fill="${couleur}"/>
        <text x="${lx}" y="${ly}" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#fff">${z.texte}</text>`;
    }).join("");
  }

  const VUES = { dessus: vueDessus, profil: vueProfil, broches: vueBroches, traversant: vueTraversant };

  /* Rend le dessin d'un cas.
     options.annoter : true pour afficher les repères de correction */
  function rendre(cas, options) {
    const o = options || {};
    const p = "s" + (++compteur) + "-";
    const vue = VUES[cas.vue];
    const corps = vue ? vue(p, cas.dessin || {}) : "";
    const titre = (cas.titre || "Soudure").replace(/[<&>"]/g, "");
    return `<svg class="dessin-soudure" viewBox="0 0 400 260" role="img" aria-label="${titre}" xmlns="http://www.w3.org/2000/svg">
      ${defs(p)}${corps}${o.annoter ? reperes(cas.zones, cas.defaut === "bonne") : ""}</svg>`;
  }

  const NOMS_VUES = {
    dessus: "Vue de dessus (loupe / microscope)",
    profil: "Vue de profil, en coupe",
    broches: "Vue de dessus (loupe / microscope)",
    traversant: "Vue en coupe, côté soudure en haut"
  };

  return { rendre, NOMS_VUES };
})();
