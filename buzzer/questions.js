/* =====================================================================
   QUESTIONS DU QUIZ BUZZER EN ÉQUIPES
   ---------------------------------------------------------------------
   ➜ C'est le SEUL fichier à modifier pour changer les questions.

   1) window.MANCHES : les manches (une par niveau de difficulté).
        num, nom, desc, points (gagnés pour une bonne réponse)

   2) window.THEMES : les thèmes (pour filtrer et pour les fiches).

   3) window.QUESTIONS : les questions. Trois types possibles :

     QCM (3 ou 4 réponses, une seule juste) :
     {
       id: "identifiant-unique", niveau: 1, theme: "vente", type: "qcm",
       question: "La question",
       reponses: [
         { texte: "Réponse juste", correcte: true },
         { texte: "Réponse fausse" },
         ...
       ],
       explication: "Ce qu'il faut retenir (affiché après la question)",
       securite: "rappel sécurité (facultatif)",
       vente: "levier de vente (facultatif)",
       aValider: "⚠ point à confirmer par le formateur, ou null"
     }
     Les réponses sont mélangées à chaque partie
     (sauf si ordreFixe: true).

     VRAI OU FAUX : type: "vraifaux", reponse: true ou false
       (la « question » est alors une affirmation).

     QUESTION OUVERTE (réponse à l'oral, le formateur juge) :
       type: "ouverte", attendu: "la réponse attendue"
       (affichée seulement après le jugement du formateur).

   ⚠ PRÉCISION TECHNIQUE : les questions reprennent le contenu des
   outils 1 à 3 (ampèremètre, démontage, soudure) et le contenu commun
   (shared/contenu.js). Tout point incertain est marqué "aValider" et
   s'affiche avec ⚠ dans la correction et les fiches formateur.
   ===================================================================== */

window.MANCHES = [
  { num: 1, nom: "Échauffement", desc: "Les bases : sécurité, leviers de vente, premiers réflexes.", points: 100 },
  { num: 2, nom: "Confirmé",     desc: "Diagnostic à l'ampèremètre, démontage, défauts de soudure.", points: 200 },
  { num: 3, nom: "Expert",       desc: "Cas pièges, intrus et arguments précis.",                      points: 300 }
];

window.THEMES = {
  securite:   { nom: "Sécurité",            icone: "🛡️" },
  vente:      { nom: "Leviers de vente",    icone: "💬" },
  entonnoir:  { nom: "Diagnostic entonnoir", icone: "🔻" },
  ampermetre: { nom: "Ampèremètre USB",     icone: "⚡" },
  demontage:  { nom: "Démontage",           icone: "🪛" },
  soudure:    { nom: "Soudure",             icone: "🔥" }
};

window.QUESTIONS = [

  /* ===================== MANCHE 1 — ÉCHAUFFEMENT ===================== */

  {
    id: "regles-intrus", niveau: 1, theme: "securite", type: "qcm",
    question: "Laquelle de ces actions N'EST PAS une des 4 règles de sécurité ?",
    reponses: [
      { texte: "Mettre le téléphone en mode avion", correcte: true },
      { texte: "Retirer le tiroir SIM" },
      { texte: "Éteindre le téléphone si possible" },
      { texte: "Débrancher la batterie dès que possible" }
    ],
    explication: "Les 4 règles : vérifier avant et après la réparation, éteindre le téléphone si possible, retirer le tiroir SIM, débrancher la batterie dès que possible. Le mode avion n'en fait pas partie.",
    aValider: null
  },

  {
    id: "verifier-apres", niveau: 1, theme: "securite", type: "vraifaux",
    question: "On vérifie les fonctions du téléphone uniquement après la réparation.",
    reponse: false,
    explication: "Faux : règle n°1, on vérifie AVANT et APRÈS. La vérification avant, faite devant le client, évite les litiges (« ça marchait avant »).",
    aValider: null
  },

  {
    id: "quand-batterie", niveau: 1, theme: "securite", type: "qcm",
    question: "Quand faut-il débrancher la batterie ?",
    reponses: [
      { texte: "Dès que possible, dès que son connecteur est accessible", correcte: true },
      { texte: "À la fin du démontage, une fois toutes les nappes débranchées" },
      { texte: "Seulement si l'on travaille sur la carte mère" },
      { texte: "Jamais : on la laisse pour pouvoir tester pendant la réparation" }
    ],
    explication: "Règle n°4 : la batterie se débranche dès que possible, avant de toucher aux autres nappes. Plus rien n'est alimenté, donc pas de court-circuit en débranchant.",
    aValider: null
  },

  {
    id: "citer-regles", niveau: 1, theme: "securite", type: "ouverte",
    question: "Citez les 4 règles de sécurité, dans l'ordre.",
    attendu: "1. Vérifier le téléphone avant et après la réparation. 2. Éteindre le téléphone si possible. 3. Retirer le tiroir SIM. 4. Débrancher la batterie dès que possible.",
    explication: "Les 4 règles s'appliquent à toutes les réparations, sans exception.",
    aValider: null
  },

  {
    id: "garantie-casse", niveau: 1, theme: "vente", type: "vraifaux",
    question: "La garantie à vie couvre aussi la casse.",
    reponse: false,
    explication: "Faux : la garantie à vie s'entend hors casse et hors oxydation. Promettre le contraire au client, c'est créer un litige.",
    aValider: null
  },

  {
    id: "seuil-3x", niveau: 1, theme: "vente", type: "qcm",
    question: "À partir de quel montant peut-on proposer le paiement en 3 fois sans frais ?",
    reponses: [
      { texte: "150 €", correcte: true },
      { texte: "100 €" },
      { texte: "200 €" },
      { texte: "300 €" }
    ],
    explication: "Paiement en 3X sans frais dès 150 €.",
    aValider: null
  },

  {
    id: "express", niveau: 1, theme: "vente", type: "qcm",
    question: "En combien de temps se fait une réparation express ?",
    reponses: [
      { texte: "30 minutes", correcte: true },
      { texte: "15 minutes" },
      { texte: "1 heure" },
      { texte: "24 heures" }
    ],
    explication: "Réparation express en 30 min : un argument fort pour un écran ou un connecteur de charge.",
    aValider: null
  },

  {
    id: "batterie-6-mois", niveau: 1, theme: "vente", type: "vraifaux",
    question: "Une batterie remplacée est garantie à vie, comme les autres pièces.",
    reponse: false,
    explication: "Faux : les batteries sont garanties 6 mois, pas à vie.",
    aValider: null
  },

  {
    id: "diagnostic-gratuit", niveau: 1, theme: "vente", type: "qcm",
    question: "Pour le client, le diagnostic est…",
    reponses: [
      { texte: "Gratuit (avec prévente)", correcte: true },
      { texte: "Payant, mais remboursé si le client fait la réparation" },
      { texte: "Payant uniquement pour les pannes de carte mère" },
      { texte: "Gratuit seulement avec la réparation express" }
    ],
    explication: "Le diagnostic gratuit (avec prévente) est le premier levier de vente : le client repart avec une réponse claire, même si la panne venait de son câble.",
    aValider: null
  },

  {
    id: "entonnoir-principe", niveau: 1, theme: "entonnoir", type: "qcm",
    question: "La méthode de diagnostic en entonnoir consiste à…",
    reponses: [
      { texte: "Partir du plus général et du plus simple pour aller vers le plus précis", correcte: true },
      { texte: "Commencer par la carte mère, là où sont la plupart des pannes" },
      { texte: "Remplacer les pièces une par une jusqu'à ce que ça marche" },
      { texte: "Demander au client quelle pièce il veut changer" }
    ],
    explication: "L'entonnoir : écouter et observer, vérifier, tester les causes simples et externes, mesurer, isoler avec des pièces témoins, et seulement à la fin la carte mère.",
    aValider: null
  },

  {
    id: "zero-ampere", niveau: 1, theme: "ampermetre", type: "qcm",
    question: "Le téléphone ne charge plus. L'ampèremètre USB affiche 0,00 A. Quelle est la première vérification ?",
    reponses: [
      { texte: "Tester avec un câble et un chargeur témoins, et inspecter le connecteur", correcte: true },
      { texte: "Remplacer la batterie" },
      { texte: "Envoyer la carte mère en micro-soudure" },
      { texte: "Annoncer au client que le téléphone est irréparable" }
    ],
    explication: "0 A peut venir d'un simple câble défectueux ou d'un connecteur plein de poussière. On élimine d'abord les causes simples et externes, comme le veut l'entonnoir.",
    securite: "Nettoyage du connecteur : téléphone éteint si possible.",
    aValider: null
  },

  {
    id: "fin-de-charge", niveau: 1, theme: "ampermetre", type: "vraifaux",
    question: "Le téléphone est à 100 % et le courant baisse doucement jusqu'à presque rien : c'est une panne.",
    reponse: false,
    explication: "Faux : une batterie qui approche de 100 % accepte de moins en moins de courant. Regardez toujours le pourcentage avant de conclure.",
    aValider: null
  },

  {
    id: "rebrancher-dernier", niveau: 1, theme: "demontage", type: "qcm",
    question: "Au remontage, quel connecteur rebranche-t-on en dernier ?",
    reponses: [
      { texte: "La batterie", correcte: true },
      { texte: "L'écran" },
      { texte: "La caméra avant" },
      { texte: "Le connecteur de charge" }
    ],
    explication: "Première débranchée, dernière rebranchée : on ne veut pas alimenter un connecteur pendant qu'on l'enfiche.",
    aValider: null
  },

  {
    id: "levier-metal", niveau: 1, theme: "demontage", type: "vraifaux",
    question: "Pour décoller une batterie, on peut faire levier avec un tournevis métallique.",
    reponse: false,
    explication: "Faux : un outil métallique peut percer la batterie lithium, avec un risque de départ de feu. Outil plastique et alcool isopropylique uniquement.",
    securite: "Batterie débranchée avant de la décoller (règle 4).",
    aValider: null
  },

  {
    id: "bonne-soudure", niveau: 1, theme: "soudure", type: "qcm",
    question: "À quoi reconnaît-on une bonne soudure ?",
    reponses: [
      { texte: "Un congé concave et régulier qui mouille la pastille et la patte", correcte: true },
      { texte: "Une boule bien bombée qui recouvre toute la patte" },
      { texte: "Un aspect granuleux et terne" },
      { texte: "Un étain qui déborde jusqu'à la patte voisine" }
    ],
    explication: "Bonne soudure : l'étain s'étale jusqu'au bord de la pastille et remonte sur la patte en formant un congé concave. On devine encore la forme de la patte.",
    aValider: null
  },

  {
    id: "nom-pont", niveau: 1, theme: "soudure", type: "qcm",
    question: "Comment s'appelle un étain qui relie deux pattes voisines qui ne doivent pas être reliées ?",
    reponses: [
      { texte: "Un pont d'étain", correcte: true },
      { texte: "Une soudure froide" },
      { texte: "Un manque d'étain" },
      { texte: "Une bille d'étain" }
    ],
    explication: "Le pont d'étain crée un court-circuit entre deux pattes. On le retire au flux et à la panne propre, ou à la tresse.",
    aValider: null
  },

  /* ===================== MANCHE 2 — CONFIRMÉ ===================== */

  {
    id: "faux-contact", niveau: 2, theme: "ampermetre", type: "qcm",
    question: "Le courant passe de normal à 0 A dès qu'on bouge le câble. Panne la plus probable ?",
    reponses: [
      { texte: "Câble abîmé ou connecteur sale ou usé (mauvais contact)", correcte: true },
      { texte: "Batterie usée" },
      { texte: "Boucle de démarrage" },
      { texte: "Écran défectueux" }
    ],
    explication: "Coupures nettes liées aux mouvements du câble = mauvais contact. On teste d'abord un câble témoin, puis on inspecte et nettoie le connecteur.",
    vente: "Si le connecteur est à changer : réparation express en 30 min.",
    aValider: null
  },

  {
    id: "boot-loop", niveau: 2, theme: "ampermetre", type: "qcm",
    question: "Le courant monte, chute brutalement, puis le même motif se répète. C'est…",
    reponses: [
      { texte: "Une boucle de démarrage", correcte: true },
      { texte: "Un faux contact du câble" },
      { texte: "Une batterie pleine" },
      { texte: "Une charge normale" }
    ],
    explication: "Un courant qui monte puis chute au même rythme : le téléphone démarre, plante et recommence. Un faux contact, lui, est irrégulier et dépend des mouvements du câble.",
    aValider: null
  },

  {
    id: "court-circuit", niveau: 2, theme: "ampermetre", type: "qcm",
    question: "Courant élevé dès le branchement, le téléphone chauffe, aucun signe de vie. Le bon réflexe ?",
    reponses: [
      { texte: "Débrancher tout de suite, puis ouvrir en respectant les règles de sécurité", correcte: true },
      { texte: "Laisser branché une heure pour voir s'il redémarre" },
      { texte: "Patienter : c'est une charge rapide" },
      { texte: "Remplacer l'écran" }
    ],
    explication: "Fort courant + chauffe + aucun signe de vie = court-circuit probable. Laisser branché peut aggraver les dégâts.",
    securite: "Débrancher immédiatement. Puis : éteindre si possible, retirer le tiroir SIM, débrancher la batterie dès que possible.",
    aValider: "Selon l'endroit du court-circuit, le chargeur peut aussi se mettre en protection (courant qui retombe à 0 ou qui coupe)."
  },

  {
    id: "neuf-volts", niveau: 2, theme: "ampermetre", type: "qcm",
    question: "Avec un chargeur rapide, la tension passe de 5 V à 9 V après quelques secondes. Que se passe-t-il ?",
    reponses: [
      { texte: "Le téléphone et le chargeur ont négocié une charge rapide : c'est normal", correcte: true },
      { texte: "Le chargeur est en panne et va abîmer le téléphone" },
      { texte: "Il y a un court-circuit sur la carte mère" },
      { texte: "L'ampèremètre est défectueux" }
    ],
    explication: "Au branchement, tout démarre à 5 V. Si le téléphone et le chargeur sont compatibles charge rapide, la tension monte (souvent 9 V). Regardez toujours la tension ET le courant.",
    aValider: "La tension de charge rapide dépend du protocole (USB PD, Quick Charge…). Un ampèremètre USB-A classique ne voit pas une négociation USB-C PD."
  },

  {
    id: "ecran-noir", niveau: 2, theme: "ampermetre", type: "qcm",
    question: "Le téléphone charge normalement, vibre et sonne, mais l'écran reste noir. Où chercher ?",
    reponses: [
      { texte: "L'affichage : on teste avec un écran témoin", correcte: true },
      { texte: "Le connecteur de charge" },
      { texte: "La batterie" },
      { texte: "Un court-circuit sur la carte mère" }
    ],
    explication: "Le téléphone fonctionne (charge, vibration, sons) : seul l'affichage manque. La pièce témoin confirme avant de commander.",
    vente: "Conservation des données : rassurez le client, ses photos ne sont pas perdues.",
    aValider: null
  },

  {
    id: "charge-ok-batterie", niveau: 2, theme: "ampermetre", type: "vraifaux",
    question: "Une charge normale à l'ampèremètre prouve que la batterie est en bon état.",
    reponse: false,
    explication: "Faux : une batterie usée peut charger normalement. C'est sa capacité qui baisse. On le confirme avec l'état de santé de la batterie (réglages, outil de diagnostic).",
    vente: "Batterie à changer : garantie 6 mois (pas à vie), express 30 min possible.",
    aValider: null
  },

  {
    id: "client-hesite", niveau: 2, theme: "vente", type: "qcm",
    question: "« 189 € pour mon écran… et s'il casse encore ? » Quelle réponse est juste ?",
    reponses: [
      { texte: "« Vous pouvez payer en 3 fois sans frais, et l'écran est garanti à vie, hors casse et oxydation. »", correcte: true },
      { texte: "« Pas de souci, la garantie à vie couvre aussi la casse. »" },
      { texte: "« Le paiement en 3 fois est possible à partir de 300 €. »" },
      { texte: "« L'écran est garanti 6 mois, comme les batteries. »" }
    ],
    explication: "189 € dépasse 150 € : le 3X sans frais est possible. La garantie à vie exclut la casse et l'oxydation : on le dit clairement.",
    aValider: null
  },

  {
    id: "peur-donnees", niveau: 2, theme: "vente", type: "qcm",
    question: "Le client s'inquiète surtout pour ses photos. Quel levier mettez-vous en avant ?",
    reponses: [
      { texte: "La conservation des données", correcte: true },
      { texte: "Le paiement en 3X sans frais" },
      { texte: "La garantie à vie" },
      { texte: "La batterie garantie 6 mois" }
    ],
    explication: "On répond à l'inquiétude du client : la réparation se fait en conservant ses données.",
    aValider: null
  },

  {
    id: "iphone11-ouverture", niveau: 2, theme: "demontage", type: "qcm",
    question: "iPhone 11 : comment ouvre-t-on le téléphone pour changer l'écran ?",
    reponses: [
      { texte: "Par l'écran : 2 vis pentalobe en bas, chauffe, ventouse et médiator", correcte: true },
      { texte: "Par la vitre arrière, chauffée puis décollée" },
      { texte: "Par le côté, en retirant le cadre" },
      { texte: "Par le tiroir SIM, en poussant l'écran vers l'extérieur" }
    ],
    explication: "Sur l'iPhone 11, on ouvre par l'écran, et le premier connecteur débranché est toujours celui de la batterie.",
    aValider: null
  },

  {
    id: "samsung-dos", niveau: 2, theme: "demontage", type: "qcm",
    question: "Sur beaucoup de Samsung Galaxy S, par où passe-t-on pour changer la batterie ?",
    reponses: [
      { texte: "Par le dos (vitre arrière)", correcte: true },
      { texte: "Par l'écran, comme sur l'iPhone 11" },
      { texte: "Par le tiroir SIM" },
      { texte: "Par le connecteur de charge" }
    ],
    explication: "Contrairement à l'iPhone 11, beaucoup de Galaxy S s'ouvrent par le dos : on chauffe et on décolle la vitre arrière.",
    aValider: "Varie selon le modèle de Galaxy S : à vérifier pour chaque modèle travaillé en formation."
  },

  {
    id: "iphone8-touchid", niveau: 2, theme: "demontage", type: "qcm",
    question: "iPhone 8, changement d'écran : quelle pièce d'origine faut-il transférer pour que le client garde Touch ID ?",
    reponses: [
      { texte: "Le bouton home", correcte: true },
      { texte: "La caméra avant" },
      { texte: "L'écouteur" },
      { texte: "La nappe de charge" }
    ],
    explication: "Le bouton home d'origine est appairé à la carte mère : un autre bouton ne permettra pas d'utiliser Touch ID. (La caméra avant et l'écouteur se transfèrent aussi, mais ne sont pas liés à Touch ID.)",
    aValider: null
  },

  {
    id: "pourquoi-sim", niveau: 2, theme: "securite", type: "qcm",
    question: "Pourquoi retire-t-on le tiroir SIM avant d'ouvrir le téléphone ?",
    reponses: [
      { texte: "Il gêne l'ouverture et peut abîmer le châssis ou le joint s'il reste en place", correcte: true },
      { texte: "Pour effacer les données du client" },
      { texte: "Pour que le téléphone s'éteigne tout seul" },
      { texte: "Ce n'est pas utile, c'est une habitude" }
    ],
    explication: "Règle n°3 : retirer le tiroir SIM. On le remet à la fin, avant la vérification des fonctions.",
    aValider: null
  },

  {
    id: "air-chaud-batterie", niveau: 2, theme: "securite", type: "qcm",
    question: "Vous allez travailler à l'air chaud sur la carte mère. Quelle précaution est indispensable ?",
    reponses: [
      { texte: "Batterie débranchée, et jamais d'air chaud près de la batterie lithium", correcte: true },
      { texte: "Laisser le téléphone allumé pour voir si la panne disparaît" },
      { texte: "Garder le chargeur branché pour éviter une décharge" },
      { texte: "Aucune, l'air chaud ne présente pas de risque" }
    ],
    explication: "Règle n°4 : batterie débranchée. Une batterie lithium chauffée peut gonfler ou prendre feu.",
    aValider: null
  },

  {
    id: "soudure-froide", niveau: 2, theme: "soudure", type: "qcm",
    question: "Joint granuleux et terne, l'étain fait une boule qui ne s'étale pas sur la pastille. C'est…",
    reponses: [
      { texte: "Une soudure froide", correcte: true },
      { texte: "Un excès d'étain" },
      { texte: "Une surchauffe" },
      { texte: "Un composant décalé" }
    ],
    explication: "Soudure froide : chauffe insuffisante, pièce bougée au refroidissement ou manque de flux. Risque : faux contact qui va et vient. Remède : flux et refondre complètement le joint.",
    aValider: "Avec un étain sans plomb, un aspect un peu mat est normal : on juge d'abord la forme et le mouillage."
  },

  {
    id: "pierre-tombale", niveau: 2, theme: "soudure", type: "qcm",
    question: "Un composant CMS est relevé sur une de ses terminaisons, l'autre ne touche plus sa pastille. C'est…",
    reponses: [
      { texte: "Un composant dressé (effet « pierre tombale »)", correcte: true },
      { texte: "Un composant décalé" },
      { texte: "Une pastille arrachée" },
      { texte: "Un manque d'étain" }
    ],
    explication: "Le composant dressé laisse le circuit ouvert : la fonction liée à ce composant ne marche plus.",
    aValider: null
  },

  {
    id: "risque-pont", niveau: 2, theme: "soudure", type: "qcm",
    question: "Quel est le risque principal d'un pont d'étain ?",
    reponses: [
      { texte: "Un court-circuit", correcte: true },
      { texte: "Un circuit ouvert" },
      { texte: "Une pastille arrachée" },
      { texte: "Aucun, si le joint est brillant" }
    ],
    explication: "Le pont relie deux pattes : le téléphone peut ne plus s'allumer, chauffer ou consommer anormalement (à vérifier à l'ampèremètre USB).",
    securite: "Un pont oublié peut provoquer un court-circuit dès la remise sous tension : contrôle à la loupe et vérification complète après la réparation (règle 1).",
    aValider: null
  },

  {
    id: "connecteur-neuf-0a", niveau: 2, theme: "entonnoir", type: "qcm",
    question: "Câble et chargeur témoins OK, connecteur neuf posé… toujours 0 A. Étape suivante ?",
    reponses: [
      { texte: "Tester une batterie témoin, puis la carte mère si rien ne change", correcte: true },
      { texte: "Reposer encore un connecteur neuf" },
      { texte: "Rendre le téléphone sans rien dire" },
      { texte: "Changer l'écran" }
    ],
    explication: "Quand câble, chargeur et connecteur sont écartés, on continue à descendre l'entonnoir sans sauter d'étape.",
    aValider: "L'ordre « batterie témoin puis carte mère » est une proposition : ajustez selon la méthode enseignée."
  },

  /* ===================== MANCHE 3 — EXPERT ===================== */

  {
    id: "entonnoir-ordre", niveau: 3, theme: "entonnoir", type: "qcm",
    question: "Quel ordre respecte la méthode en entonnoir ?",
    reponses: [
      { texte: "Écouter le client → câble témoin → connecteur → carte mère", correcte: true },
      { texte: "Carte mère → connecteur → câble témoin → écouter le client" },
      { texte: "Câble témoin → carte mère → écouter le client → connecteur" },
      { texte: "Connecteur → écouter le client → carte mère → câble témoin" }
    ],
    explication: "On élimine d'abord les causes simples et externes (câble, chargeur, saleté), puis les pièces (connecteur, nappe), et seulement à la fin la carte mère.",
    aValider: null
  },

  {
    id: "entonnoir-mesure", niveau: 3, theme: "entonnoir", type: "qcm",
    question: "Dans l'entonnoir, à quel moment intervient la mesure à l'ampèremètre USB ?",
    reponses: [
      { texte: "Après les tests externes simples, avant d'isoler avec des pièces témoins", correcte: true },
      { texte: "En tout premier, avant même d'écouter le client" },
      { texte: "Après la micro-soudure, pour vérifier" },
      { texte: "Jamais : l'ampèremètre ne sert qu'à tester les chargeurs" }
    ],
    explication: "Les étapes proposées : écouter et observer, vérifier les fonctions, tests externes simples, mesure à l'ampèremètre USB, isoler avec des pièces témoins, carte mère.",
    aValider: "Dépend des étapes de l'entonnoir définies dans shared/contenu.js (proposition à valider par le formateur)."
  },

  {
    id: "intrus-batterie", niveau: 3, theme: "demontage", type: "qcm",
    question: "Changement de batterie : laquelle de ces étapes est un INTRUS, à ne jamais faire ?",
    reponses: [
      { texte: "Chauffer la batterie au pistolet à air chaud pour la décoller plus vite", correcte: true },
      { texte: "Retirer le cache et débrancher la batterie" },
      { texte: "Tirer doucement et à plat les languettes adhésives" },
      { texte: "Poser un joint neuf avant de refermer" }
    ],
    explication: "Une batterie lithium chauffée peut gonfler ou prendre feu. On chauffe le joint de l'écran, pas la batterie.",
    aValider: null
  },

  {
    id: "chargeur-branche", niveau: 3, theme: "securite", type: "qcm",
    question: "Un stagiaire garde le chargeur branché pendant le démontage « pour tester au fur et à mesure ». Quelles règles enfreint-il ?",
    reponses: [
      { texte: "Les règles 2 et 4 : éteindre si possible, débrancher la batterie", correcte: true },
      { texte: "Les règles 1 et 3 : vérifier, retirer le tiroir SIM" },
      { texte: "Seulement la règle 3" },
      { texte: "Aucune, c'est une bonne pratique" }
    ],
    explication: "Un téléphone alimenté pendant le démontage, c'est le court-circuit assuré.",
    aValider: null
  },

  {
    id: "service-pack", niveau: 3, theme: "demontage", type: "qcm",
    question: "Galaxy S : l'écran neuf est livré collé à son châssis (« service pack »). Comment procède-t-on ?",
    reponses: [
      { texte: "On démonte tout et on transfère cartes et modules dans le nouveau bloc écran + châssis", correcte: true },
      { texte: "On décolle l'écran du châssis neuf pour le reposer sur l'ancien" },
      { texte: "On change uniquement la vitre de l'écran" },
      { texte: "On ouvre par l'écran sans débrancher la batterie" }
    ],
    explication: "Batterie débranchée dès qu'elle est accessible, puis on transfère l'intérieur du téléphone dans le nouveau châssis, et on rebranche la batterie en dernier.",
    aValider: "La batterie est fournie ou non avec le bloc selon la référence : à vérifier chez votre fournisseur."
  },

  {
    id: "piece-inconnue", niveau: 3, theme: "demontage", type: "qcm",
    question: "iPhone 11 : vous posez un écran qui n'est pas d'origine. Que faites-vous AVANT la réparation ?",
    reponses: [
      { texte: "Prévenir le client qu'un message « pièce inconnue » peut s'afficher dans les Réglages", correcte: true },
      { texte: "Rien : aucune différence n'est visible" },
      { texte: "Lui promettre que Face ID sera désactivé" },
      { texte: "Lui proposer une garantie à vie qui couvre aussi la casse" }
    ],
    explication: "On prévient avant : le client n'a pas de mauvaise surprise et la relation de confiance est préservée.",
    aValider: "Message « pièce inconnue » pour un écran non d'origine sur iPhone 11 : à confirmer avec votre version d'iOS et votre fournisseur."
  },

  {
    id: "decharge-profonde", niveau: 3, theme: "ampermetre", type: "qcm",
    question: "Téléphone resté des semaines dans un tiroir. Courant faible mais stable, aucune chauffe. Que faites-vous ?",
    reponses: [
      { texte: "Laisser charger un moment puis réessayer ; sans évolution, tester une batterie témoin", correcte: true },
      { texte: "Court-circuit : ouvrir immédiatement" },
      { texte: "Remplacer le connecteur de charge" },
      { texte: "Remplacer l'écran" }
    ],
    explication: "Une batterie très déchargée commence souvent par une charge lente. Le courant passe : le connecteur fonctionne. Pas de chauffe : pas de court-circuit.",
    vente: "Si la batterie est à changer : garantie 6 mois (pas à vie).",
    aValider: "Le courant de charge lente et le temps d'attente avant de conclure dépendent du modèle."
  },

  {
    id: "bootloop-donnees", niveau: 3, theme: "ampermetre", type: "qcm",
    question: "Boucle de démarrage sur iPhone, le client tient à ses données. Côté logiciel, que privilégier ?",
    reponses: [
      { texte: "Une mise à jour plutôt qu'une restauration, et tout effacement seulement avec l'accord écrit du client", correcte: true },
      { texte: "Une restauration complète : c'est plus sûr" },
      { texte: "Réinitialiser sans prévenir, puis remettre une sauvegarde si elle existe" },
      { texte: "Changer directement la carte mère" }
    ],
    explication: "On privilégie les solutions qui conservent les données : tests matériels (batterie, éléments), et côté logiciel une mise à jour plutôt qu'une restauration.",
    vente: "Conservation des données : c'est ce que le client attend.",
    aValider: "Les options logicielles qui conservent les données diffèrent selon la marque et la version : précisez la procédure de votre atelier."
  },

  {
    id: "pastille-arrachee", niveau: 3, theme: "soudure", type: "qcm",
    question: "Pastille arrachée sur la carte : quel est le remède ?",
    reponses: [
      { texte: "Reconstruire la liaison avec un fil fin vers la piste ou un point de test, puis isoler au vernis UV", correcte: true },
      { texte: "Mettre plus d'étain jusqu'à recouvrir la zone" },
      { texte: "Chauffer plus longtemps pour recoller la pastille" },
      { texte: "Laisser tel quel : ça n'a pas d'effet" }
    ],
    explication: "La pastille arrachée coupe la liaison : la réparation devient plus longue. Si elle se complique, on prévient le client avant d'aller plus loin.",
    aValider: "Selon la pastille (ex. pastille non connectée, « NC »), la reconstruction n'est pas toujours nécessaire : vérifier sur le schéma de la carte."
  },

  {
    id: "exces-etain", niveau: 3, theme: "soudure", type: "qcm",
    question: "Le contact passe, mais le joint est une grosse boule bombée. Pourquoi le reprendre ?",
    reponses: [
      { texte: "Il peut cacher un défaut en dessous et risque de faire un pont avec les voisins", correcte: true },
      { texte: "Ce n'est pas nécessaire : plus il y a d'étain, plus c'est solide" },
      { texte: "Parce que l'étain va s'évaporer avec le temps" },
      { texte: "Uniquement pour l'esthétique" }
    ],
    explication: "Excès d'étain : flux puis tresse à dessouder pour retirer l'excédent, jusqu'à retrouver un congé concave.",
    aValider: null
  },

  {
    id: "billes", niveau: 3, theme: "soudure", type: "qcm",
    question: "Il reste quelques billes d'étain libres près du joint, le téléphone fonctionne. Que faites-vous ?",
    reponses: [
      { texte: "Les retirer et nettoyer : une bille qui se déplace peut créer un court-circuit plus tard", correcte: true },
      { texte: "Rien, puisque le téléphone fonctionne" },
      { texte: "Les recouvrir de vernis pour les fixer" },
      { texte: "Refermer vite pour éviter la poussière" }
    ],
    explication: "Flux + panne ou tresse, nettoyage à l'alcool isopropylique avec une brosse, contrôle à la loupe.",
    securite: "Règle 1 : inspecter et vérifier toutes les fonctions avant de refermer.",
    aValider: null
  },

  {
    id: "sans-plomb-mat", niveau: 3, theme: "soudure", type: "vraifaux",
    question: "Une soudure sans plomb un peu mate est forcément une soudure froide.",
    reponse: false,
    explication: "Faux : l'étain sans plomb est naturellement plus mat. On juge d'abord la forme (congé concave) et le mouillage, pas seulement la brillance.",
    aValider: "À comparer avec l'aspect de l'étain utilisé en atelier."
  },

  {
    id: "cause-pierre-tombale", niveau: 3, theme: "soudure", type: "qcm",
    question: "Quelle est la cause typique de l'effet « pierre tombale » ?",
    reponses: [
      { texte: "Une chauffe inégale des deux pastilles", correcte: true },
      { texte: "Un fer trop froid sur les deux côtés" },
      { texte: "Un excès de flux" },
      { texte: "Une batterie restée branchée" }
    ],
    explication: "L'étain fond d'un côté avant l'autre et « tire » le composant. Remède : étamer les deux pastilles de la même façon et chauffer les deux côtés uniformément.",
    aValider: null
  },

  {
    id: "oxydation", niveau: 3, theme: "vente", type: "qcm",
    question: "« Si mon téléphone tombe dans l'eau, l'écran est garanti à vie ? » Que répondez-vous ?",
    reponses: [
      { texte: "Non : la garantie à vie est hors casse et hors oxydation", correcte: true },
      { texte: "Oui, la garantie à vie couvre tout" },
      { texte: "Oui, mais seulement 6 mois" },
      { texte: "Oui, si la réparation a été faite en express" }
    ],
    explication: "On présente la garantie à vie honnêtement : hors casse et oxydation. C'est ce qui évite les litiges.",
    aValider: null
  },

  {
    id: "ecran-et-batterie", niveau: 3, theme: "vente", type: "qcm",
    question: "Le client fait changer l'écran (129 €) et la batterie (79 €). Que lui annoncez-vous ?",
    reponses: [
      { texte: "3X sans frais possible ; écran garanti à vie hors casse et oxydation, batterie garantie 6 mois", correcte: true },
      { texte: "Tout est garanti à vie, et le 3X est possible" },
      { texte: "3X impossible : chaque pièce coûte moins de 150 €" },
      { texte: "Batterie garantie à vie, écran garanti 6 mois" }
    ],
    explication: "Deux garanties différentes : à vie pour l'écran (hors casse et oxydation), 6 mois pour la batterie. Prix de l'exemple fictifs.",
    aValider: "On suppose que le seuil de 150 € pour le 3X s'applique au montant total de la réparation (ici 208 €). À confirmer selon vos conditions."
  },

  {
    id: "verifier-apres-liste", niveau: 3, theme: "securite", type: "qcm",
    question: "La réparation est finie. Que faites-vous avant de rendre le téléphone ?",
    reponses: [
      { texte: "Vérifier toutes les fonctions avec la même liste qu'à l'accueil, idéalement devant le client", correcte: true },
      { texte: "Vérifier seulement la pièce remplacée" },
      { texte: "Rien : le client vérifiera chez lui" },
      { texte: "Réinitialiser le téléphone pour repartir propre" }
    ],
    explication: "Règle n°1 : vérifier après, en comparant avec la fiche faite à l'accueil.",
    aValider: null
  },

  {
    id: "citer-leviers", niveau: 3, theme: "vente", type: "ouverte",
    question: "Citez au moins 4 leviers de vente, avec leur condition exacte.",
    attendu: "Diagnostic gratuit (avec prévente) · Conservation des données · Garantie à vie (hors casse et oxydation) · Réparation express en 30 min · Paiement en 3X sans frais dès 150 € · Batteries garanties 6 mois (pas à vie).",
    explication: "Un levier mal formulé (garantie qui « couvre tout », 3X « sans condition ») crée un litige : la condition fait partie du levier.",
    aValider: null
  }
];
