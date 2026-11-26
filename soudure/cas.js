/* =====================================================================
   CONTENU DU JEU « BONNE OU MAUVAISE SOUDURE »
   ---------------------------------------------------------------------
   ➜ C'est le SEUL fichier à modifier pour changer les défauts,
     les cas ou les explications.

   1) window.DEFAUTS : la fiche de chaque défaut (affichée en
      correction et dans le catalogue).
        nom, signes (ce qu'on voit), causes, risque (pour le téléphone
        et le client), remede (comment corriger), securite / vente
        (facultatifs), aValider (⚠ point à confirmer, facultatif)

   2) window.CAS : les soudures à juger.
     {
       id:       identifiant unique
       niveau:   1 (Débutant), 2 (Confirmé) ou 3 (Expert)
       titre:    ce qu'on regarde (ex. "Condensateur CMS")
       contexte: phrase affichée sous le titre
       vue:      "dessus" | "profil" | "broches" | "traversant"
       dessin:   paramètres du dessin (voir dessins.js)
       defaut:   "bonne" ou la clé d'un défaut de DEFAUTS
       leurres:  autres défauts proposés comme réponses possibles
                 (2 au niveau 1, 3 aux niveaux 2 et 3)
       zones:    repères affichés en correction : { x, y, r, texte }
                 (coordonnées dans le dessin de 400 × 260)
       explication: ce qu'il faut retenir sur CE cas
       securite / vente: (facultatif) remplacent ceux de la fiche
       aValider: (facultatif) ⚠ point à confirmer par le formateur
     }

   ⚠ PRÉCISION TECHNIQUE : les dessins sont des schémas qui exagèrent
   les défauts pour qu'on les voie en salle. Les critères suivent les
   règles d'inspection visuelle couramment enseignées (congé concave,
   mouillage, pas de pont…). Tout point incertain est marqué
   "aValider" et s'affiche avec ⚠ dans les fiches formateur.
   ===================================================================== */

window.NIVEAUX = [
  { num: 1, nom: "Débutant", desc: "Défauts bien visibles. 3 réponses au choix pour le défaut.", chrono: 30 },
  { num: 2, nom: "Confirmé", desc: "Vues en coupe, pattes de circuit, défauts plus discrets.",    chrono: 25 },
  { num: 3, nom: "Expert",   desc: "Pièges et défauts fins : regardez chaque détail.",            chrono: 20 }
];

window.DEFAUTS = {

  bonne: {
    nom: "Bonne soudure",
    signes: "L'étain mouille bien la pastille ET la patte : il s'étale jusqu'au bord de la pastille et remonte sur la patte en formant un congé (ménisque) concave et régulier. Surface lisse, on devine encore la forme de la patte, aucun lien avec les voisins.",
    causes: "Bonne température, flux, quantité d'étain juste, pièce immobile pendant le refroidissement.",
    risque: "Aucun : contact électrique fiable et tenue mécanique.",
    remede: "Rien à refaire. Nettoyer les résidus de flux si besoin, puis contrôler le fonctionnement.",
    vente: "Une soudure propre, c'est un téléphone qui ne revient pas : c'est ce qui rend la garantie à vie (hors casse et oxydation) tenable.",
    aValider: null
  },

  froide: {
    nom: "Soudure froide",
    signes: "Aspect granuleux, terne, bosselé. L'étain forme une boule qui ne s'étale pas sur la pastille (mauvais mouillage) ; parfois une fissure ou un jour autour de la patte.",
    causes: "Chauffe insuffisante (fer pas assez chaud ou trop peu de temps), pièce bougée pendant le refroidissement, surfaces oxydées ou manque de flux.",
    risque: "Faux contact : panne qui va et vient (charge, son, image…), retour du client.",
    remede: "Ajouter du flux et refondre complètement le joint, retirer l'excédent à la tresse si besoin, laisser refroidir sans bouger.",
    vente: "Une soudure froide, c'est une panne qui revient sous garantie : mieux vaut la refaire tout de suite.",
    aValider: "Avec un étain SANS PLOMB, un aspect un peu mat ou satiné est normal : il faut juger d'abord la forme et le mouillage, pas seulement la brillance."
  },

  pont: {
    nom: "Pont d'étain",
    signes: "L'étain relie deux pattes ou deux pastilles voisines qui ne doivent pas être reliées. Parfois un simple filament très fin.",
    causes: "Trop d'étain, panne trop grosse, pas assez de flux, pattes très rapprochées.",
    risque: "Court-circuit : le téléphone peut ne plus s'allumer, chauffer ou consommer anormalement (à vérifier à l'ampèremètre USB), voire détruire un composant.",
    remede: "Flux, puis panne propre passée entre les pattes ou tresse à dessouder. Contrôler à la loupe et au multimètre (continuité) avant de rebrancher.",
    securite: "Batterie débranchée pendant tout le travail sur la carte (règle 4), et vérification complète après la réparation (règle 1) : un pont oublié peut provoquer un court-circuit dès la remise sous tension.",
    aValider: null
  },

  manque: {
    nom: "Manque d'étain",
    signes: "Joint maigre : on voit encore une grande partie de la pastille, pas (ou peu) de congé entre la pastille et la patte.",
    causes: "Pas assez d'étain apporté, ou étain reparti sur la panne ou dans la tresse.",
    risque: "Joint fragile qui peut casser après un choc ou avec la chaleur : faux contact plus tard.",
    remede: "Ajouter un peu d'étain avec du flux pour former un congé concave qui couvre la pastille.",
    securite: "Règle 1 : vérifier toutes les fonctions après la réparation, en bougeant légèrement le téléphone pour révéler un faux contact.",
    aValider: null
  },

  exces: {
    nom: "Excès d'étain",
    signes: "Boule bombée (convexe) : on ne voit plus la forme de la patte ou de la terminaison, l'étain déborde de la pastille.",
    causes: "Trop d'étain apporté.",
    risque: "Peut cacher un défaut en dessous (patte mal mouillée, soudure froide), et risque de pont avec les voisins.",
    remede: "Flux puis tresse à dessouder pour retirer l'excédent, jusqu'à retrouver un congé concave.",
    aValider: null
  },

  decale: {
    nom: "Composant décalé",
    signes: "Le composant (ou la rangée de pattes) n'est pas centré sur ses pastilles : une partie de la terminaison sort de la pastille.",
    causes: "Composant mal posé, poussé par un débit d'air chaud trop fort, ou bougé pendant la fusion.",
    risque: "Contact partiel et fragile, risque de pont avec un composant voisin.",
    remede: "Refondre avec du flux et recentrer à la pince.",
    aValider: "En refusion, l'étain fondu aide souvent le composant à se recentrer tout seul, mais pas toujours : vérifier après chauffe."
  },

  dresse: {
    nom: "Composant dressé (effet « pierre tombale »)",
    signes: "Le composant CMS est relevé sur une de ses terminaisons ; l'autre ne touche plus sa pastille.",
    causes: "Chauffe inégale des deux pastilles (l'étain fond d'un côté avant l'autre et « tire » le composant), quantités d'étain différentes des deux côtés.",
    risque: "Circuit ouvert : la fonction liée à ce composant ne marche plus.",
    remede: "Retirer le composant, nettoyer et étamer les deux pastilles de la même façon, reposer à plat et chauffer les deux côtés uniformément.",
    aValider: null
  },

  arrachee: {
    nom: "Pastille arrachée",
    signes: "La pastille de cuivre est soulevée ou a disparu : on voit le support (fibre) en dessous, la piste peut être coupée.",
    causes: "Chauffe trop longue ou trop forte, composant tiré avant que l'étain soit complètement fondu, pastille grattée trop fort.",
    risque: "Liaison coupée : la réparation devient plus longue (reconstruction par un fil fin).",
    remede: "Reconstruire la liaison avec un fil fin vers la piste ou un point de test, puis isoler et fixer au vernis UV.",
    vente: "Diagnostic gratuit avec prévente : on annonce clairement la réparation prévue ; si elle se complique, on prévient le client avant d'aller plus loin.",
    aValider: "Selon la pastille (ex. pastille non connectée, « NC »), la reconstruction n'est pas toujours nécessaire : vérifier sur le schéma de la carte."
  },

  billes: {
    nom: "Billes d'étain",
    signes: "Petites boules d'étain libres autour du joint ou sous le composant.",
    causes: "Projections d'étain, trop de pâte à souder ou de flux, débit d'air chaud trop fort.",
    risque: "Une bille qui se déplace (chute, vibration) peut créer un court-circuit plus tard.",
    remede: "Retirer les billes (flux + panne ou tresse), nettoyer à l'alcool isopropylique avec une brosse, contrôler à la loupe.",
    securite: "Règle 1 : inspecter à la loupe et vérifier toutes les fonctions avant de refermer le téléphone.",
    aValider: null
  },

  surchauffe: {
    nom: "Surchauffe",
    signes: "Carte brunie ou noircie autour du joint, vernis cloqué ou décollé, composant fissuré ou décoloré, flux carbonisé.",
    causes: "Température trop élevée, chauffe trop longue, buse d'air chaud trop près ou immobile.",
    risque: "Composant ou carte abîmés (pastilles qui se décollent, couches internes), panne qui peut apparaître plus tard.",
    remede: "Le joint peut sembler correct : contrôler le composant (mesure), nettoyer le flux brûlé, remplacer si besoin. Protéger les voisins (ruban Kapton, aluminium) et ne chauffer que le temps nécessaire.",
    securite: "Règle 4 : batterie débranchée. Jamais d'air chaud près de la batterie lithium.",
    vente: "Surchauffer la carte, c'est risquer d'abîmer ce qui garde les données : la conservation des données promise au client passe par une chauffe maîtrisée.",
    aValider: null
  },

  soulevee: {
    nom: "Patte non soudée (soulevée)",
    signes: "Une patte est au-dessus de sa pastille : on voit son ombre, l'étain est sur la pastille mais ne touche pas la patte.",
    causes: "Patte tordue, composant pas à plat, pas assez d'étain ou de chauffe sur cette patte.",
    risque: "Circuit ouvert ou faux contact intermittent.",
    remede: "Remettre délicatement la patte à plat, ajouter du flux et refondre le joint.",
    securite: "Inspecter en inclinant la carte sous la loupe : vue de dessus, une patte soulevée passe facilement inaperçue.",
    aValider: null
  }
};

window.CAS = [

  /* ===================== NIVEAU 1 — DÉBUTANT ===================== */

  {
    id: "n1-cms-bonne", niveau: 1,
    titre: "Condensateur CMS sur la carte mère",
    contexte: "Joint refait au fer après remplacement du composant.",
    vue: "dessus",
    dessin: { composant: "condensateur", gauche: "bon", droite: "bon", repere: "C12" },
    defaut: "bonne",
    zones: [{ x: 96, y: 130, r: 40, texte: "Congé lisse" }, { x: 304, y: 130, r: 40, texte: "Congé lisse" }],
    explication: "Des deux côtés, l'étain couvre toute la pastille et remonte sur la terminaison : surface lisse et régulière."
  },

  {
    id: "n1-cms-exces", niveau: 1,
    titre: "Résistance CMS",
    contexte: "Le stagiaire a « bien chargé » pour être sûr que ça tienne.",
    vue: "dessus",
    dessin: { composant: "resistance", gauche: "exces", droite: "bon", repere: "R7" },
    defaut: "exces",
    leurres: ["manque", "froide"],
    zones: [{ x: 116, y: 130, r: 64, texte: "Boule bombée" }],
    explication: "À gauche, la boule cache complètement la terminaison et déborde de la pastille. Plus d'étain ne veut pas dire plus solide."
  },

  {
    id: "n1-cms-manque", niveau: 1,
    titre: "Condensateur CMS",
    contexte: "Regardez bien les deux côtés.",
    vue: "dessus",
    dessin: { composant: "condensateur", gauche: "bon", droite: "manque", repere: "C4" },
    defaut: "manque",
    leurres: ["exces", "pont"],
    zones: [{ x: 306, y: 130, r: 42, texte: "Pastille à nu" }],
    explication: "À droite, l'étain ne couvre qu'une petite partie de la pastille : on voit la dorure. Le joint est maigre et fragile."
  },

  {
    id: "n1-broches-pont", niveau: 1,
    titre: "Pattes d'un circuit intégré",
    contexte: "Circuit ressoudé patte par patte.",
    vue: "broches",
    dessin: { pattes: ["bon", "bon", "bon", "bon", "bon", "bon"], ponts: [[2, 3]] },
    defaut: "pont",
    leurres: ["exces", "decale"],
    zones: [{ x: 200, y: 180, r: 44, texte: "Pattes 3 et 4 reliées" }],
    explication: "Entre la 3e et la 4e patte, l'étain fait un pont : les deux signaux sont en court-circuit."
  },

  {
    id: "n1-trav-bonne", niveau: 1,
    titre: "Carte d'entraînement : composant traversant",
    contexte: "Patte coupée après soudure.",
    vue: "traversant",
    dessin: { etat: "bon" },
    defaut: "bonne",
    zones: [{ x: 200, y: 118, r: 52, texte: "Cône concave" }],
    explication: "Le joint forme un petit volcan concave : il couvre toute la pastille, remplit le trou et on voit encore le bout de la patte."
  },

  {
    id: "n1-trav-froide", niveau: 1,
    titre: "Carte d'entraînement : composant traversant",
    contexte: "Le stagiaire a apporté l'étain sur la panne puis l'a déposé sur la patte.",
    vue: "traversant",
    dessin: { etat: "froid" },
    defaut: "froide",
    leurres: ["exces", "manque"],
    zones: [{ x: 200, y: 120, r: 48, texte: "Jour autour de la patte" }],
    explication: "Aspect granuleux, boules qui ne s'étalent pas sur la pastille et jour autour de la patte : l'étain n'a pas « accroché ». Il faut chauffer la pastille et la patte, puis apporter l'étain sur le joint, pas sur la panne."
  },

  {
    id: "n1-profil-bonne", niveau: 1,
    titre: "Condensateur CMS vu en coupe",
    contexte: "Coupe d'un joint pour voir la forme de l'étain.",
    vue: "profil",
    dessin: { gauche: "bon", droite: "bon" },
    defaut: "bonne",
    zones: [{ x: 90, y: 162, r: 34, texte: "Ménisque concave" }],
    explication: "Vu de côté, le congé est concave (creusé) : il part du bord de la pastille et remonte sur la terminaison."
  },

  {
    id: "n1-cms-decale", niveau: 1,
    titre: "Résistance CMS",
    contexte: "Composant reposé à l'air chaud.",
    vue: "dessus",
    dessin: { composant: "resistance", gauche: "bon", droite: "bon", decalage: { dx: 0, dy: 26, rot: 7 }, repere: "R22" },
    defaut: "decale",
    leurres: ["dresse", "manque"],
    zones: [{ x: 290, y: 176, r: 36, texte: "Hors pastille" }],
    explication: "Le composant est tourné et descendu : une terminaison sort de sa pastille. Un débit d'air trop fort peut pousser un petit composant."
  },

  /* ===================== NIVEAU 2 — CONFIRMÉ ===================== */

  {
    id: "n2-profil-exces", niveau: 2,
    titre: "Condensateur CMS vu en coupe",
    contexte: "Comparez la forme des deux joints.",
    vue: "profil",
    dessin: { gauche: "exces", droite: "bon" },
    defaut: "exces",
    leurres: ["froide", "manque", "dresse"],
    zones: [{ x: 92, y: 146, r: 50, texte: "Forme bombée" }],
    explication: "À gauche, le joint est bombé (convexe) et passe par-dessus la terminaison. À droite, le bon modèle : concave."
  },

  {
    id: "n2-profil-manque", niveau: 2,
    titre: "Condensateur CMS vu en coupe",
    contexte: "Comparez la hauteur des deux joints.",
    vue: "profil",
    dessin: { gauche: "bon", droite: "manque" },
    defaut: "manque",
    leurres: ["froide", "exces", "arrachee"],
    zones: [{ x: 306, y: 176, r: 26, texte: "Joint trop bas" }],
    explication: "À droite, l'étain reste au pied de la terminaison : pas de vrai congé, la pastille est presque à nu."
  },

  {
    id: "n2-profil-dresse", niveau: 2,
    titre: "Condensateur CMS vu en coupe",
    contexte: "Composant reposé en refusion à l'air chaud.",
    vue: "profil",
    dessin: { dresse: true },
    defaut: "dresse",
    leurres: ["decale", "manque", "soulevee"],
    zones: [{ x: 110, y: 150, r: 46, texte: "Ne touche plus" }],
    explication: "Le composant s'est relevé sur sa terminaison droite : à gauche, il ne touche plus l'étain. Typique d'une chauffe inégale des deux pastilles."
  },

  {
    id: "n2-broches-bonne", niveau: 2,
    titre: "Pattes d'un circuit intégré",
    contexte: "Contrôle final avant remontage.",
    vue: "broches",
    dessin: { pattes: ["bon", "bon", "bon", "bon", "bon", "bon"] },
    defaut: "bonne",
    zones: [{ x: 200, y: 180, r: 70, texte: "Pattes bien mouillées" }],
    explication: "Chaque patte est bien posée sur sa pastille, l'étain forme un congé au bout de la patte et aucune patte n'est reliée à sa voisine."
  },

  {
    id: "n2-broches-froide", niveau: 2,
    titre: "Pattes d'un circuit intégré",
    contexte: "Une patte a été retouchée seule, au fer, sans flux.",
    vue: "broches",
    dessin: { pattes: ["bon", "bon", "bon", "froid", "bon", "bon"] },
    defaut: "froide",
    leurres: ["manque", "exces", "soulevee"],
    zones: [{ x: 225, y: 177, r: 36, texte: "Granuleux, fissuré" }],
    explication: "La 4e patte a un joint terne, granuleux et fissuré, très différent de ses voisines. Sans flux, l'étain n'a pas mouillé correctement."
  },

  {
    id: "n2-trav-manque", niveau: 2,
    titre: "Carte d'entraînement : composant traversant",
    contexte: "Regardez le trou et la pastille.",
    vue: "traversant",
    dessin: { etat: "manque" },
    defaut: "manque",
    leurres: ["froide", "arrachee", "exces"],
    zones: [{ x: 200, y: 160, r: 44, texte: "Trou non rempli" }],
    explication: "L'étain reste au pied de la patte : la pastille est en partie à nu et le trou n'est pas rempli. Le joint ne tiendra pas."
  },

  {
    id: "n2-cms-billes", niveau: 2,
    titre: "Condensateur CMS",
    contexte: "Composant reposé avec de la pâte à souder et l'air chaud.",
    vue: "dessus",
    dessin: { composant: "condensateur", gauche: "bon", droite: "bon", repere: "C31", billes: [[184, 184, 7], [222, 76, 6], [352, 96, 7], [44, 196, 5.5], [208, 196, 4.5]] },
    defaut: "billes",
    leurres: ["pont", "exces", "surchauffe"],
    zones: [{ x: 196, y: 186, r: 26, texte: "Billes" }, { x: 222, y: 76, r: 18, texte: "Bille" }, { x: 352, y: 96, r: 18, texte: "Bille" }],
    explication: "Les deux joints sont bons, mais des billes d'étain traînent autour. Il faut les retirer avant de refermer."
  },

  {
    id: "n2-cms-froide", niveau: 2,
    titre: "Résistance CMS",
    contexte: "Le composant a bougé pendant que l'étain refroidissait.",
    vue: "dessus",
    dessin: { composant: "resistance", gauche: "froid", droite: "bon", repere: "R9" },
    defaut: "froide",
    leurres: ["manque", "exces", "surchauffe"],
    zones: [{ x: 96, y: 128, r: 40, texte: "Granuleux, fissuré" }],
    explication: "À gauche : aspect granuleux et terne, l'étain ne couvre pas la pastille et une fissure le sépare de la terminaison."
  },

  /* ===================== NIVEAU 3 — EXPERT ===================== */

  {
    id: "n3-broches-soulevee", niveau: 3,
    titre: "Pattes d'un circuit intégré",
    contexte: "Le circuit fonctionne « une fois sur deux ». Regardez les ombres.",
    vue: "broches",
    dessin: { pattes: ["bon", "souleve", "bon", "bon", "bon", "bon"] },
    defaut: "soulevee",
    leurres: ["manque", "froide", "decale"],
    zones: [{ x: 125, y: 196, r: 30, texte: "Patte en l'air" }],
    explication: "La 2e patte est plus courte (elle est relevée vers vous) et projette une ombre : l'étain est resté sur la pastille sans toucher la patte."
  },

  {
    id: "n3-cms-arrachee", niveau: 3,
    titre: "Emplacement d'un condensateur, composant retiré",
    contexte: "Pastilles préparées pour reposer un composant neuf.",
    vue: "dessus",
    dessin: { composant: null, gauche: "arrache", droite: "etame", repere: "C18" },
    defaut: "arrachee",
    leurres: ["manque", "surchauffe", "froide"],
    zones: [{ x: 100, y: 110, r: 56, texte: "Pastille soulevée" }],
    explication: "La pastille de gauche s'est décollée avec le composant : on voit la fibre en dessous et la piste est coupée. On ne peut pas reposer le composant tel quel."
  },

  {
    id: "n3-cms-surchauffe", niveau: 3,
    titre: "Résistance CMS",
    contexte: "Composant reposé à l'air chaud, buse tenue longtemps au même endroit.",
    vue: "dessus",
    dessin: { composant: "resistance", gauche: "bon", droite: "bon", repere: "R40", surchauffe: true },
    defaut: "surchauffe",
    leurres: ["froide", "billes", "exces"],
    zones: [{ x: 200, y: 130, r: 72, texte: "Carte brunie, composant fissuré" }],
    explication: "Les joints ont une bonne forme, mais la carte a bruni, le vernis a cloqué, le flux a brûlé et le composant est fissuré : c'est une surchauffe."
  },

  {
    id: "n3-trav-exces", niveau: 3,
    titre: "Carte d'entraînement : composant traversant",
    contexte: "Joint très brillant, « bien rempli ».",
    vue: "traversant",
    dessin: { etat: "exces" },
    defaut: "exces",
    leurres: ["froide", "manque", "arrachee"],
    zones: [{ x: 200, y: 90, r: 62, texte: "Patte invisible" }],
    explication: "Brillant ne veut pas dire bon : la boule cache le bout de la patte, on ne peut donc pas savoir si elle est bien mouillée dessous."
  },

  {
    id: "n3-profil-froide", niveau: 3,
    titre: "Condensateur CMS vu en coupe",
    contexte: "Pastille oxydée, soudée sans flux.",
    vue: "profil",
    dessin: { gauche: "froid", droite: "bon" },
    defaut: "froide",
    leurres: ["manque", "exces", "dresse"],
    zones: [{ x: 88, y: 160, r: 32, texte: "Angle fermé" }],
    explication: "À gauche, l'étain fait une boule posée sur la pastille (angle fermé au pied, pas de congé) et une fissure le sépare de la terminaison : il n'a pas mouillé."
  },

  {
    id: "n3-broches-decale", niveau: 3,
    titre: "Pattes d'un circuit intégré",
    contexte: "Circuit reposé à l'air chaud.",
    vue: "broches",
    dessin: { pattes: ["bon", "bon", "bon", "bon", "bon", "bon"], decalage: 17 },
    defaut: "decale",
    leurres: ["pont", "soulevee", "manque"],
    zones: [{ x: 342, y: 178, r: 32, texte: "Patte à côté" }],
    explication: "Toutes les pattes sont décalées vers la droite : elles ne sont qu'à moitié sur leurs pastilles. Le risque de pont avec la pastille voisine augmente."
  },

  {
    id: "n3-cms-mat-bonne", niveau: 3,
    titre: "Condensateur CMS, étain sans plomb",
    contexte: "Joint mat et satiné. Piège ?",
    vue: "dessus",
    dessin: { composant: "condensateur", gauche: "mat", droite: "mat", repere: "C7" },
    defaut: "bonne",
    zones: [{ x: 96, y: 130, r: 40, texte: "Forme correcte" }, { x: 304, y: 130, r: 40, texte: "Forme correcte" }],
    explication: "L'étain sans plomb est naturellement plus mat. La forme est bonne : pastille couverte, congé régulier. On juge la forme et le mouillage, pas seulement la brillance.",
    aValider: "Le rendu « mat » du dessin est indicatif : à comparer avec l'aspect de l'étain utilisé en atelier."
  },

  {
    id: "n3-broches-pont-fin", niveau: 3,
    titre: "Pattes d'un circuit intégré",
    contexte: "Tout semble propre… regardez entre les pattes.",
    vue: "broches",
    dessin: { pattes: ["bon", "bon", "bon", "bon", "bon", "bon"], ponts: [[4, 5]], pontFin: true },
    defaut: "pont",
    leurres: ["billes", "exces", "froide"],
    zones: [{ x: 300, y: 190, r: 26, texte: "Filament" }],
    explication: "Un filament d'étain très fin relie les 5e et 6e pattes. Il suffit à faire un court-circuit."
  },

  {
    id: "n3-trav-arrachee", niveau: 3,
    titre: "Carte d'entraînement : composant traversant",
    contexte: "La patte a été tordue après soudure.",
    vue: "traversant",
    dessin: { etat: "arrache" },
    defaut: "arrachee",
    leurres: ["froide", "manque", "surchauffe"],
    zones: [{ x: 238, y: 138, r: 30, texte: "Pastille décollée" }],
    explication: "Le joint lui-même est correct, mais la partie droite de la pastille s'est décollée de la carte et le cuivre est fissuré."
  }
];
