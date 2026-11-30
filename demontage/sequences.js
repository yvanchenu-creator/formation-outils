/* =====================================================================
   SÉQUENCES DU JEU « DÉMONTAGE DANS L'ORDRE »
   ---------------------------------------------------------------------
   ➜ C'est le SEUL fichier à modifier pour changer les séquences,
     les étapes ou les explications.

   Les étapes s'écrivent DANS LE BON ORDRE : le jeu les mélange tout
   seul à chaque partie.

   Format d'une séquence :
   {
     id:          identifiant unique (texte court, sans espace)
     niveau:      1 (Débutant), 2 (Confirmé) ou 3 (Expert)
     titre:       titre affiché (ex. "Changement d'écran")
     modele:      modèle ou famille de téléphones concernée
     consigne:    phrase affichée au-dessus des étapes
     etapes:      liste des étapes, dans le bon ordre :
       {
         texte:     ce qui est affiché sur la carte
         regle:     1 à 4 si l'étape est une des 4 règles de sécurité
                    (voir shared/contenu.js), sinon rien
         interchangeableAvecPrecedente: true si cette étape peut être
                    faite avant OU après l'étape juste au-dessus
                    (les deux places sont acceptées comme justes)
         pourquoi:  (facultatif) explication affichée en correction
         aValider:  (facultatif) ⚠ point technique à confirmer
       }
     intrus:      (niveau Expert) étapes à NE PAS faire, que le
                  stagiaire doit repérer :
       { texte, pourquoi }
     explication: ce qu'il faut retenir (affiché en correction)
     securite:    rappel sécurité lié à la séquence (ou null)
     vente:       levier de vente lié à la séquence (ou null)
     aValider:    ⚠ ce qui doit être validé par le formateur, ou null
   }

   ⚠ PRÉCISION TECHNIQUE : l'ordre exact de démontage dépend du modèle
   précis (et parfois de la révision). Les séquences ci-dessous restent
   volontairement au niveau des grandes étapes. Tout ce qui n'est pas
   certain est signalé par "aValider" et s'affiche avec ⚠ dans les
   fiches formateur : corrigez-le d'après vos guides d'atelier.
   ===================================================================== */

window.NIVEAUX = [
  { num: 1, nom: "Débutant", desc: "Le déroulé de base et les 4 règles de sécurité.",           chrono: 120 },
  { num: 2, nom: "Confirmé", desc: "Séquences complètes avec transferts de pièces.",            chrono: 150 },
  { num: 3, nom: "Expert",   desc: "Séquences longues + des intrus à repérer et à écarter.",     chrono: 180 }
];

window.SEQUENCES = [

  /* ===================== NIVEAU 1 — DÉBUTANT ===================== */

  {
    id: "deroule-general",
    niveau: 1,
    titre: "Le déroulé de toute réparation",
    modele: "Tous les smartphones",
    consigne: "Remettez dans l'ordre les grandes étapes de n'importe quelle réparation.",
    etapes: [
      { texte: "Écouter le client et vérifier toutes les fonctions du téléphone devant lui", regle: 1,
        pourquoi: "Règle n°1 : vérifier AVANT. On note ce qui marche et ce qui ne marche pas, pour éviter tout litige au retour." },
      { texte: "Éteindre le téléphone (si possible)", regle: 2 },
      { texte: "Retirer le tiroir SIM", regle: 3, interchangeableAvecPrecedente: true,
        pourquoi: "Le tiroir SIM gêne l'ouverture et peut abîmer le châssis ou le joint s'il reste en place." },
      { texte: "Ouvrir le téléphone" },
      { texte: "Débrancher la batterie", regle: 4,
        pourquoi: "Règle n°4 : dès que le connecteur est accessible. Plus rien n'est alimenté, donc pas de court-circuit en débranchant les nappes." },
      { texte: "Remplacer la pièce défectueuse" },
      { texte: "Rebrancher la batterie en dernier, puis refermer",
        pourquoi: "On rebranche toutes les nappes d'abord, la batterie à la fin, pour ne pas alimenter un connecteur pendant qu'on l'enfiche." },
      { texte: "Remettre le tiroir SIM et vérifier toutes les fonctions", regle: 1,
        pourquoi: "Règle n°1 : vérifier APRÈS, idéalement devant le client, avec la même liste qu'à l'accueil." }
    ],
    explication: "Toutes les réparations suivent le même squelette : vérifier, éteindre, retirer la SIM, ouvrir, débrancher la batterie… et vérifier à nouveau à la fin.",
    securite: "Les 4 règles apparaissent toutes dans ce déroulé. Éteindre et retirer la SIM peuvent se faire dans un ordre ou dans l'autre.",
    vente: "Le diagnostic gratuit à l'accueil est le moment de la prévente : on vérifie le téléphone devant le client et on lui présente le devis.",
    aValider: "Ordre « éteindre » / « retirer la SIM » accepté dans les deux sens : à resserrer si votre formation impose un ordre précis."
  },

  {
    id: "iphone11-ouverture",
    niveau: 1,
    titre: "Ouvrir un iPhone 11 par l'écran",
    modele: "iPhone 11",
    consigne: "Remettez dans l'ordre les étapes jusqu'au retrait de l'écran.",
    etapes: [
      { texte: "Vérifier les fonctions devant le client (Face ID, caméras, son, tactile…)", regle: 1 },
      { texte: "Éteindre le téléphone", regle: 2 },
      { texte: "Retirer le tiroir SIM", regle: 3, interchangeableAvecPrecedente: true },
      { texte: "Retirer les 2 vis pentalobe à côté du connecteur Lightning" },
      { texte: "Chauffer le pourtour de l'écran pour ramollir le joint", interchangeableAvecPrecedente: true },
      { texte: "Soulever l'écran à la ventouse et couper le joint au médiator, sans l'enfoncer trop loin",
        pourquoi: "Un médiator trop enfoncé peut couper les nappes de l'écran." },
      { texte: "Ouvrir l'écran comme un livre, sans tirer sur les nappes" },
      { texte: "Retirer le cache du connecteur et débrancher la batterie", regle: 4,
        pourquoi: "Toujours AVANT de toucher aux nappes de l'écran." },
      { texte: "Débrancher les nappes de l'écran et le retirer" }
    ],
    explication: "Sur l'iPhone 11, on ouvre par l'écran : vis du bas, chauffe, ventouse, médiator. Le premier connecteur qu'on débranche est TOUJOURS celui de la batterie.",
    securite: "Ne jamais débrancher les nappes de l'écran tant que la batterie est branchée.",
    vente: "Réparation d'écran : proposer la réparation express en 30 min et rappeler la conservation des données.",
    aValider: null
  },

  {
    id: "iphone8-batterie",
    niveau: 1,
    titre: "Changement de batterie",
    modele: "iPhone 8",
    consigne: "Remettez dans l'ordre le changement de batterie, de l'accueil à la restitution.",
    etapes: [
      { texte: "Vérifier les fonctions et noter l'état de la batterie (Réglages > Batterie)", regle: 1 },
      { texte: "Éteindre le téléphone", regle: 2 },
      { texte: "Retirer le tiroir SIM", regle: 3, interchangeableAvecPrecedente: true },
      { texte: "Retirer les 2 vis pentalobe et chauffer le bas de l'écran" },
      { texte: "Ouvrir l'écran à la ventouse et au médiator" },
      { texte: "Retirer le cache et débrancher la batterie", regle: 4 },
      { texte: "Débrancher l'écran et le mettre de côté" },
      { texte: "Retirer l'ancienne batterie en tirant doucement les languettes adhésives",
        pourquoi: "Tirer lentement et à plat. Si une languette casse : alcool isopropylique et outil plastique, jamais de métal." },
      { texte: "Coller la nouvelle batterie, rebrancher l'écran, puis la batterie en dernier" },
      { texte: "Refermer, remettre le tiroir SIM et vérifier toutes les fonctions", regle: 1 }
    ],
    explication: "Pour une batterie aussi, on débranche la batterie en premier et on la rebranche en dernier.",
    securite: "Une batterie lithium percée ou pliée peut prendre feu : jamais d'outil métallique sous la batterie, jamais de levier en force.",
    vente: "Attention : les batteries sont garanties 6 mois, PAS à vie. Le dire clairement au client.",
    aValider: null
  },

  /* ===================== NIVEAU 2 — CONFIRMÉ ===================== */

  {
    id: "iphone8-ecran",
    niveau: 2,
    titre: "Changement d'écran avec transfert du bouton home",
    modele: "iPhone 8",
    consigne: "Remettez dans l'ordre le changement d'écran complet.",
    etapes: [
      { texte: "Vérifier les fonctions devant le client, dont Touch ID", regle: 1 },
      { texte: "Éteindre le téléphone", regle: 2 },
      { texte: "Retirer le tiroir SIM", regle: 3, interchangeableAvecPrecedente: true },
      { texte: "Retirer les 2 vis pentalobe à côté du connecteur Lightning" },
      { texte: "Chauffer le pourtour de l'écran", interchangeableAvecPrecedente: true },
      { texte: "Ouvrir l'écran à la ventouse et au médiator" },
      { texte: "Retirer le cache et débrancher la batterie", regle: 4 },
      { texte: "Retirer le cache des nappes et débrancher les nappes de l'écran" },
      { texte: "Transférer sur le nouvel écran le bouton home d'origine, la caméra avant et l'écouteur",
        pourquoi: "Le bouton home d'origine est appairé à la carte mère : un autre bouton ne permettra pas d'utiliser Touch ID." },
      { texte: "Rebrancher l'écran, puis la batterie en dernier" },
      { texte: "Refermer, revisser, remettre le tiroir SIM et vérifier Touch ID et toutes les fonctions", regle: 1 }
    ],
    explication: "Sur l'iPhone 8, le piège est le bouton home : il faut transférer celui d'origine, sinon le client perd Touch ID.",
    securite: "Batterie débranchée avant les nappes de l'écran, rebranchée en dernier.",
    vente: "Garantie à vie sur la réparation (hors casse et oxydation) : un argument fort face aux réparations « pas chères ».",
    aValider: "True Tone : après changement d'écran, il disparaît sauf si l'on recopie les données de l'écran d'origine avec un programmateur. À confirmer selon votre matériel et votre fournisseur d'écrans."
  },

  {
    id: "iphone11-ecran",
    niveau: 2,
    titre: "Changement d'écran complet",
    modele: "iPhone 11",
    consigne: "Remettez dans l'ordre le changement d'écran, transferts compris.",
    etapes: [
      { texte: "Vérifier les fonctions devant le client, dont Face ID et True Tone", regle: 1 },
      { texte: "Éteindre le téléphone", regle: 2 },
      { texte: "Retirer le tiroir SIM", regle: 3, interchangeableAvecPrecedente: true },
      { texte: "Retirer les 2 vis pentalobe, chauffer et ouvrir l'écran" },
      { texte: "Retirer le cache et débrancher la batterie", regle: 4 },
      { texte: "Débrancher les nappes de l'écran et le retirer" },
      { texte: "Transférer l'écouteur et la nappe des capteurs avant sur le nouvel écran, avec précaution",
        aValider: "Lien entre la nappe des capteurs et Face ID : à préciser selon votre support de cours." },
      { texte: "Nettoyer l'ancien joint et poser un joint d'étanchéité neuf sur le châssis", interchangeableAvecPrecedente: true },
      { texte: "Rebrancher l'écran, puis la batterie en dernier" },
      { texte: "Refermer, revisser, remettre le tiroir SIM et vérifier Face ID, tactile et toutes les fonctions", regle: 1 }
    ],
    explication: "Sur l'iPhone 11, on transfère l'écouteur et la nappe des capteurs sur le nouvel écran. Un écran non d'origine peut afficher un message « pièce inconnue » dans les Réglages : prévenir le client avant.",
    securite: "La nappe des capteurs est fragile : une nappe abîmée peut faire perdre des fonctions (capteur de proximité, voire Face ID).",
    vente: "Conservation des données : le changement d'écran ne touche pas aux données du client. Le dire, ça rassure.",
    aValider: "Message « pièce inconnue » pour un écran non d'origine sur iPhone 11 : à confirmer avec votre version d'iOS et votre fournisseur."
  },

  {
    id: "samsung-s-batterie",
    niveau: 2,
    titre: "Changement de batterie par le dos",
    modele: "Samsung Galaxy S à dos en verre",
    consigne: "Sur ces Samsung, on ouvre par le dos. Remettez les étapes dans l'ordre.",
    etapes: [
      { texte: "Vérifier les fonctions devant le client", regle: 1 },
      { texte: "Éteindre le téléphone", regle: 2 },
      { texte: "Retirer le tiroir SIM", regle: 3, interchangeableAvecPrecedente: true },
      { texte: "Chauffer la vitre arrière pour ramollir la colle" },
      { texte: "Décoller la vitre arrière à la ventouse et au médiator" },
      { texte: "Dévisser et retirer la plaque de charge sans fil / NFC" },
      { texte: "Débrancher la batterie", regle: 4 },
      { texte: "Décoller l'ancienne batterie avec de l'alcool isopropylique et un outil plastique",
        pourquoi: "Les batteries Samsung sont très collées : on dissout la colle au lieu de forcer." },
      { texte: "Coller la nouvelle batterie et la rebrancher" },
      { texte: "Remettre la plaque, coller la vitre arrière avec un adhésif neuf, remettre la SIM et vérifier", regle: 1 }
    ],
    explication: "Contrairement à l'iPhone 11, beaucoup de Samsung Galaxy S s'ouvrent par le DOS. L'écran ne se démonte pas pour changer la batterie.",
    securite: "Batterie collée : alcool isopropylique et patience, jamais de levier métallique.",
    vente: "Batterie garantie 6 mois (pas à vie). Proposer la réparation express.",
    aValider: "Séquence générale : le nombre de vis, la forme de la plaque et l'accès au connecteur de batterie varient selon le modèle de Galaxy S. À vérifier pour chaque modèle travaillé en formation."
  },

  /* ===================== NIVEAU 3 — EXPERT (avec intrus) ===================== */

  {
    id: "samsung-s-ecran-chassis",
    niveau: 3,
    titre: "Changement d'écran avec châssis (« service pack »)",
    modele: "Samsung Galaxy S à dos en verre",
    consigne: "Remettez les étapes dans l'ordre et écartez les intrus (✖).",
    etapes: [
      { texte: "Vérifier les fonctions devant le client", regle: 1 },
      { texte: "Éteindre le téléphone", regle: 2 },
      { texte: "Retirer le tiroir SIM", regle: 3, interchangeableAvecPrecedente: true },
      { texte: "Chauffer et décoller la vitre arrière" },
      { texte: "Retirer la plaque de charge sans fil / NFC" },
      { texte: "Débrancher la batterie", regle: 4 },
      { texte: "Débrancher les nappes, retirer carte mère, sous-carte et modules" },
      { texte: "Transférer cartes et modules dans le nouveau bloc écran + châssis",
        aValider: "La batterie est fournie ou non avec le bloc selon la référence : à vérifier sur votre fournisseur." },
      { texte: "Rebrancher les nappes, puis la batterie en dernier" },
      { texte: "Coller la vitre arrière avec un adhésif neuf, remettre la SIM et vérifier", regle: 1 }
    ],
    intrus: [
      { texte: "Brancher le chargeur pendant le démontage pour garder le téléphone alimenté",
        pourquoi: "Contraire aux règles 2 et 4 : un téléphone alimenté pendant le démontage, c'est le court-circuit assuré." },
      { texte: "Glisser un tournevis métallique sous la batterie pour la faire levier",
        pourquoi: "Risque de percer la batterie lithium : départ de feu. Alcool isopropylique et outil plastique uniquement." }
    ],
    explication: "Sur beaucoup de Samsung Galaxy S, l'écran est vendu collé à son châssis : on démonte tout et on transfère l'intérieur du téléphone dans le nouveau châssis.",
    securite: "Aucune alimentation pendant le démontage, aucun outil métallique près de la batterie.",
    vente: "Un écran avec châssis coûte cher : si le devis atteint 150 €, proposer le paiement en 3X sans frais. Rappeler la garantie à vie (hors casse et oxydation).",
    aValider: "Séquence générale : ordre exact du démontage interne (cartes, haut-parleur, caméras) à adapter au modèle."
  },

  {
    id: "iphone11-batterie",
    niveau: 3,
    titre: "Changement de batterie",
    modele: "iPhone 11",
    consigne: "Remettez les étapes dans l'ordre et écartez les intrus (✖).",
    etapes: [
      { texte: "Vérifier les fonctions et noter l'état de la batterie (Réglages > Batterie)", regle: 1 },
      { texte: "Éteindre le téléphone", regle: 2 },
      { texte: "Retirer le tiroir SIM", regle: 3, interchangeableAvecPrecedente: true },
      { texte: "Retirer les 2 vis pentalobe, chauffer et ouvrir l'écran" },
      { texte: "Retirer le cache et débrancher la batterie", regle: 4 },
      { texte: "Débrancher l'écran et le mettre de côté" },
      { texte: "Retirer l'ancienne batterie (languettes adhésives, sinon alcool isopropylique)" },
      { texte: "Coller la nouvelle batterie, rebrancher l'écran, puis la batterie en dernier" },
      { texte: "Poser un joint neuf, refermer, remettre la SIM et vérifier toutes les fonctions", regle: 1 }
    ],
    intrus: [
      { texte: "Chauffer directement la batterie au pistolet à air chaud pour la décoller plus vite",
        pourquoi: "Une batterie lithium chauffée peut gonfler ou prendre feu. On chauffe le joint de l'écran, pas la batterie." },
      { texte: "Laisser la batterie branchée pendant qu'on débranche l'écran, pour gagner du temps",
        pourquoi: "Contraire à la règle 4 : on débranche la batterie dès qu'elle est accessible, avant tout le reste." }
    ],
    explication: "Même ouverture que pour l'écran. Sur l'iPhone 11, une batterie non d'origine peut afficher un message dans Réglages > Batterie : prévenir le client avant.",
    securite: "Ne jamais chauffer la batterie elle-même.",
    vente: "Batteries garanties 6 mois, pas à vie : c'est l'exception à la garantie à vie.",
    aValider: "Message de batterie non d'origine : vérifier le libellé exact avec votre version d'iOS."
  },

  {
    id: "samsung-a-connecteur",
    niveau: 3,
    titre: "Changement du connecteur de charge (sous-carte)",
    modele: "Samsung Galaxy A ⚠",
    consigne: "Le client dit : « ça ne charge plus ». Remettez les étapes dans l'ordre et écartez les intrus (✖).",
    etapes: [
      { texte: "Vérifier les fonctions devant le client", regle: 1 },
      { texte: "Nettoyer le connecteur (téléphone éteint, brosse antistatique), puis tester avec un autre câble et l'ampèremètre USB",
        pourquoi: "Méthode en entonnoir : on élimine les causes externes (poussière, câble, chargeur) avant d'ouvrir." },
      { texte: "Éteindre le téléphone", regle: 2 },
      { texte: "Retirer le tiroir SIM", regle: 3, interchangeableAvecPrecedente: true },
      { texte: "Chauffer et décoller le dos" },
      { texte: "Retirer les vis et le cache plastique au-dessus des cartes" },
      { texte: "Débrancher la batterie", regle: 4 },
      { texte: "Débrancher la nappe de liaison et retirer la sous-carte de charge" },
      { texte: "Poser la nouvelle sous-carte, rebrancher la nappe, puis la batterie en dernier" },
      { texte: "Refermer, remettre la SIM et vérifier la charge à l'ampèremètre USB", regle: 1 }
    ],
    intrus: [
      { texte: "Gratter l'intérieur du connecteur avec une aiguille métallique, téléphone allumé",
        pourquoi: "Risque de court-circuit et d'arracher les contacts. Brosse antistatique ou cure-dent en bois, téléphone éteint." },
      { texte: "Commander directement une carte mère neuve sans tester le connecteur",
        pourquoi: "Contraire à la méthode en entonnoir : on commence par le plus simple et le moins cher." }
    ],
    explication: "Un « ça ne charge plus » commence par le nettoyage et les tests externes (entonnoir). On n'ouvre que si le problème persiste.",
    securite: "Nettoyage du connecteur téléphone éteint, sans outil métallique.",
    vente: "Diagnostic gratuit : souvent un simple nettoyage suffit. Le client repart content et revient.",
    aValider: "Sur beaucoup de Galaxy A, le connecteur est sur une sous-carte vissée et le dos est collé, mais pas sur tous les modèles. Préciser le modèle utilisé en formation (ex. A50, A51…)."
  }
];
