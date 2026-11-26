/* =====================================================================
   DONNÉES DE LA « CARTE DES VIS PAR MODÈLE »
   ---------------------------------------------------------------------
   ➜ C'est le SEUL fichier à modifier pour ajouter ou corriger un modèle.

   ⚠ PRÉCISION TECHNIQUE : les longueurs et positions doivent venir de
   VOS relevés d'atelier (pied à coulisse, photos). Le modèle livré
   ci-dessous est un EXEMPLE FICTIF : il sert seulement à montrer le
   fonctionnement de l'outil. Ne l'utilisez pas en atelier.

   Le plus simple pour ajouter un modèle : ouvrez l'outil, bouton
   « ✏️ Relever un modèle », chargez vos photos, cliquez sur chaque vis
   et remplissez sa fiche, puis « Télécharger modeles.js » et remplacez
   ce fichier par celui téléchargé.

   Format d'un modèle :
   {
     id:      identifiant unique (texte court, sans espace)
     nom:     nom affiché (ex. "iPhone 11")
     fictif:  true pour un exemple à ne pas utiliser en atelier
     source:  d'où viennent les données (ex. "Relevé atelier, 26/11/2026")
     aValider: ⚠ remarque générale à vérifier, ou null
     vues: liste des plaques / zones photographiées :
       {
         id:     identifiant de la vue (ex. "plaque-ecran")
         nom:    nom affiché (ex. "Plaque des connecteurs écran")
         photo:  chemin d'une photo (ex. "photos/iphone11-plaque.jpg"),
                 ou image intégrée "data:image/jpeg;base64,...",
                 ou "" pour utiliser le schéma ci-dessous
         ratio:  largeur ÷ hauteur de la photo ou du schéma (ex. 0.75)
         schema: (sans photo) formes dessinées, en % de la largeur et
                 de la hauteur : { x, y, l, h, texte, style }
                 style = "carte" | "plaque" | "composant" | "nappe"
       }
     vis: liste des vis :
       {
         num:       numéro affiché sur la carte (1, 2, 3...)
         vue:       id de la vue où se trouve la vis
         x, y:      position du centre de la vis, en % (0 à 100)
                    de la largeur et de la hauteur de la photo
         longueur:  longueur en mm (ex. 1.2), ou null si pas mesurée
         empreinte: "Phillips", "Tri-point (Y)", "Pentalobe", "Torx",
                    "Plate" ou "Autre"
         tete:      (facultatif) particularité : "tête large",
                    "entretoise", "argentée", "noire"...
         dessous:   (facultatif) ce qu'il y a sous la vis
         note:      (facultatif) conseil d'atelier
         longue:    (facultatif) true / false pour forcer l'alerte
                    « vis longue » (sinon : la plus longue de sa vue)
         aValider:  (facultatif) ⚠ point à vérifier
       }
   }

   Deux vis de même longueur, même empreinte et même tête sont
   considérées comme interchangeables (même couleur sur la carte).
   La vis la plus longue de chaque vue est signalée « ⚠ vis longue »
   automatiquement (sauf si toutes les vis de la vue ont la même longueur).
   ===================================================================== */

window.MODELES = [
  {
    id: "exemple-fictif",
    nom: "Téléphone EXEMPLE (fictif)",
    fictif: true,
    source: "Données inventées pour la démonstration. À remplacer par vos relevés.",
    aValider: "Tout ce modèle est fictif : positions, longueurs et empreintes sont inventées.",
    vues: [
      {
        id: "connecteurs",
        nom: "Plaque des connecteurs (batterie / écran)",
        photo: "",
        ratio: 0.8,
        schema: [
          { x: 4,  y: 4,  l: 92, h: 92, texte: "", style: "carte" },
          { x: 8,  y: 8,  l: 50, h: 34, texte: "Plaque de protection", style: "plaque" },
          { x: 14, y: 16, l: 18, h: 10, texte: "Connecteur batterie", style: "composant" },
          { x: 34, y: 16, l: 18, h: 10, texte: "Connecteur écran", style: "composant" },
          { x: 62, y: 8,  l: 30, h: 22, texte: "Caméra", style: "composant" },
          { x: 8,  y: 48, l: 84, h: 8,  texte: "Nappe", style: "nappe" },
          { x: 8,  y: 62, l: 40, h: 30, texte: "Carte mère", style: "composant" },
          { x: 54, y: 62, l: 38, h: 30, texte: "Haut-parleur", style: "plaque" }
        ]
      },
      {
        id: "bas",
        nom: "Bas du téléphone (haut-parleur / connecteur de charge)",
        photo: "",
        ratio: 1.4,
        schema: [
          { x: 3,  y: 6,  l: 94, h: 88, texte: "", style: "carte" },
          { x: 8,  y: 14, l: 38, h: 70, texte: "Haut-parleur", style: "plaque" },
          { x: 52, y: 14, l: 18, h: 40, texte: "Vibreur", style: "composant" },
          { x: 74, y: 14, l: 18, h: 40, texte: "Antenne", style: "composant" },
          { x: 52, y: 62, l: 40, h: 22, texte: "Connecteur de charge", style: "composant" }
        ]
      }
    ],
    vis: [
      { num: 1, vue: "connecteurs", x: 11, y: 11, longueur: 1.2, empreinte: "Phillips", dessous: "Plaque de protection", aValider: "Valeur fictive" },
      { num: 2, vue: "connecteurs", x: 55, y: 11, longueur: 1.2, empreinte: "Phillips", dessous: "Plaque de protection", aValider: "Valeur fictive" },
      { num: 3, vue: "connecteurs", x: 11, y: 38, longueur: 1.5, empreinte: "Phillips", dessous: "Plaque de protection, au-dessus de la nappe", aValider: "Valeur fictive" },
      { num: 4, vue: "connecteurs", x: 55, y: 38, longueur: 2.6, empreinte: "Phillips", tete: "tête large", dessous: "Traverse la plaque jusqu'au châssis", note: "La vis la plus longue : la ranger à part sur le tapis.", aValider: "Valeur fictive" },
      { num: 5, vue: "connecteurs", x: 77, y: 33, longueur: 1.0, empreinte: "Tri-point (Y)", dessous: "Support caméra, carte mère juste dessous", aValider: "Valeur fictive" },
      { num: 6, vue: "connecteurs", x: 77, y: 5.5, longueur: 1.0, empreinte: "Tri-point (Y)", dessous: "Support caméra", aValider: "Valeur fictive" },
      { num: 7, vue: "bas", x: 12, y: 20, longueur: 1.5, empreinte: "Phillips", dessous: "Haut-parleur", aValider: "Valeur fictive" },
      { num: 8, vue: "bas", x: 42, y: 78, longueur: 1.5, empreinte: "Phillips", dessous: "Haut-parleur", aValider: "Valeur fictive" },
      { num: 9, vue: "bas", x: 61, y: 58, longueur: 1.2, empreinte: "Phillips", dessous: "Vibreur", aValider: "Valeur fictive" },
      { num: 10, vue: "bas", x: 56, y: 88, longueur: 2.0, empreinte: "Phillips", tete: "noire", dessous: "Fixe le connecteur de charge au châssis", aValider: "Valeur fictive" },
      { num: 11, vue: "bas", x: 88, y: 88, longueur: 2.0, empreinte: "Phillips", tete: "noire", dessous: "Fixe le connecteur de charge au châssis", aValider: "Valeur fictive" }
    ]
  }
];
