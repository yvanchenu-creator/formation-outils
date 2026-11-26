/* =====================================================================
   SCÉNARIOS DU SIMULATEUR D'AMPÈREMÈTRE USB
   ---------------------------------------------------------------------
   ➜ C'est le SEUL fichier à modifier pour changer les questions,
     les valeurs affichées ou les explications.

   Format d'un scénario :
   {
     id:        identifiant unique (texte court, sans espace)
     niveau:    1 (Débutant), 2 (Confirmé) ou 3 (Expert)
     titre:     titre affiché dans la correction
     client:    ce que dit le client au comptoir
     constats:  liste de ce que le technicien observe
     mesure:    ce qu'affiche l'ampèremètre (ou null s'il n'y a pas de mesure)
       tension:   tension affichée en volts (ex. 5.1)
       courbe:    points [seconde, ampères] ou [seconde, ampères, volts] ;
                  l'appareil passe d'un point à l'autre en ligne droite
       boucle:    true = la courbe recommence en boucle à la fin
       bruit:     petite variation aléatoire en ampères (réalisme), ex. 0.02
       note:      petit texte affiché sous l'appareil (ex. "câble remué")
     question:  la question posée
     reponses:  4 propositions { texte, correcte: true/false, pourquoi }
                (l'ordre est mélangé automatiquement à chaque partie)
     explication: ce qu'il faut retenir (affiché en correction)
     entonnoir: numéro de l'étape de l'entonnoir concernée (0 à 5,
                voir shared/contenu.js)
     securite:  rappel sécurité lié au cas (ou null)
     vente:     levier de vente lié au cas (ou null)
     aValider:  ⚠ texte expliquant ce qui doit être validé par le
                formateur, ou null si le contenu est sûr
   }

   ⚠ PRÉCISION TECHNIQUE : les valeurs de courant sont INDICATIVES.
   Elles varient selon le modèle de téléphone, l'état de la batterie,
   le chargeur, le câble et l'ampèremètre utilisé. Chaque valeur
   incertaine est signalée par "aValider". Remplacez-les par vos
   propres relevés d'atelier dès que possible.
   ===================================================================== */

window.NIVEAUX = [
  { num: 1, nom: "Débutant",  desc: "Lire l'ampèremètre : tension, courant, charge normale ou non.", chrono: 45 },
  { num: 2, nom: "Confirmé",  desc: "Reconnaître les pannes courantes à partir de la mesure.",       chrono: 40 },
  { num: 3, nom: "Expert",    desc: "Choisir la bonne étape suivante : entonnoir, sécurité, vente.", chrono: 35 }
];

window.SCENARIOS = [

  /* ===================== NIVEAU 1 — DÉBUTANT ===================== */

  {
    id: "verif-avant",
    niveau: 1,
    titre: "Avant de brancher quoi que ce soit",
    client: "« Mon téléphone charge mal, vous pouvez regarder ? »",
    constats: ["Le client est au comptoir", "Le téléphone est allumé, 23 % de batterie"],
    mesure: null,
    question: "Quelle est la toute première chose à faire ?",
    reponses: [
      { texte: "Vérifier les fonctions du téléphone avec le client avant toute intervention", correcte: true,
        pourquoi: "Règle n°1 : vérifier avant (et après) la réparation. On note ce qui marche et ce qui ne marche pas, devant le client." },
      { texte: "Ouvrir le téléphone pour regarder le connecteur", correcte: false,
        pourquoi: "On n'ouvre jamais en premier : c'est la dernière étape de l'entonnoir, et on n'a encore rien vérifié." },
      { texte: "Commander directement un connecteur de charge", correcte: false,
        pourquoi: "Sans diagnostic, on risque de remplacer une pièce qui fonctionne (le câble du client peut être en cause)." },
      { texte: "Brancher le téléphone sur l'ampèremètre et le laisser au client", correcte: false,
        pourquoi: "La mesure vient après l'écoute et la vérification des fonctions." }
    ],
    explication: "On commence toujours par le haut de l'entonnoir : écouter, observer, puis vérifier les fonctions du téléphone avec le client. C'est aussi ce qui protège l'atelier en cas de litige.",
    entonnoir: 1,
    securite: "Règle n°1 : vérifier avant ET après la réparation.",
    vente: "C'est le moment de proposer le diagnostic gratuit (avec prévente).",
    aValider: null
  },

  {
    id: "charge-normale",
    niveau: 1,
    titre: "Charge normale",
    client: "« Je voulais juste être sûr que mon chargeur fonctionne. »",
    constats: ["Chargeur 5 V / 1 A", "L'icône de charge s'affiche", "Le pourcentage monte"],
    mesure: {
      tension: 5.1,
      courbe: [[0, 0], [1, 0.4], [2, 0.92], [6, 0.95], [10, 0.93]],
      boucle: false,
      bruit: 0.02,
      note: "Mesure stable après le branchement"
    },
    question: "Que vous indique l'ampèremètre ?",
    reponses: [
      { texte: "Le téléphone charge normalement", correcte: true,
        pourquoi: "Tension stable autour de 5 V et courant proche de ce que peut fournir le chargeur : la charge se fait." },
      { texte: "Le téléphone ne consomme rien", correcte: false,
        pourquoi: "Il consomme près de 1 A : il y a bien du courant." },
      { texte: "Il y a un court-circuit", correcte: false,
        pourquoi: "Un court-circuit s'accompagne de chauffe et d'absence de signe de vie. Ici l'icône de charge s'affiche et le pourcentage monte." },
      { texte: "Le téléphone redémarre en boucle", correcte: false,
        pourquoi: "Une boucle de démarrage donne un courant qui monte et retombe régulièrement. Ici il est stable." }
    ],
    explication: "Une charge normale : environ 5 V, un courant stable qui dépend du chargeur (proche de 1 A avec un chargeur 5 V / 1 A), et le pourcentage qui monte.",
    entonnoir: 3,
    securite: null,
    vente: null,
    aValider: "Valeur indicative : environ 0,9 à 1 A avec un chargeur 5 V / 1 A. Le courant réel dépend du modèle, du niveau de batterie et du chargeur. À remplacer par un relevé d'atelier."
  },

  {
    id: "zero-ampere",
    niveau: 1,
    titre: "0,00 A : aucun courant",
    client: "« Mon téléphone ne charge plus du tout depuis hier. »",
    constats: ["Écran noir", "Aucune réaction au branchement", "Le téléphone ne chauffe pas"],
    mesure: {
      tension: 5.1,
      courbe: [[0, 0], [10, 0]],
      boucle: false,
      bruit: 0,
      note: "Rien ne bouge, même après 30 secondes"
    },
    question: "Quelle est la première vérification à faire ?",
    reponses: [
      { texte: "Tester avec un câble et un chargeur témoins, et inspecter le connecteur (poussière, oxydation)", correcte: true,
        pourquoi: "On élimine d'abord les causes simples et externes, comme le veut l'entonnoir." },
      { texte: "Remplacer directement la batterie", correcte: false,
        pourquoi: "Trop tôt : rien ne prouve encore que la batterie est en cause." },
      { texte: "Envoyer en micro-soudure", correcte: false,
        pourquoi: "La carte mère, c'est le bas de l'entonnoir. On n'y va qu'après avoir tout éliminé." },
      { texte: "Conclure que le téléphone est irréparable", correcte: false,
        pourquoi: "0 A peut venir d'un simple câble défectueux ou d'un connecteur plein de poussière." }
    ],
    explication: "0,00 A = le téléphone ne tire aucun courant. Causes possibles, de la plus simple à la plus complexe : câble ou chargeur, connecteur sale ou oxydé, connecteur/nappe de charge, puis carte mère (circuit de charge). On commence par les tests externes.",
    entonnoir: 2,
    securite: "Nettoyage du connecteur : téléphone éteint si possible.",
    vente: "Diagnostic gratuit : le client repart rassuré même si ce n'était que son câble.",
    aValider: null
  },

  {
    id: "neuf-volts",
    niveau: 1,
    titre: "Tension à 9 V",
    client: "« J'ai un chargeur rapide, c'est normal que ça affiche 9 V ? »",
    constats: ["Chargeur rapide compatible", "Le téléphone indique « charge rapide »", "Pourcentage qui monte vite"],
    mesure: {
      tension: 9.0,
      courbe: [[0, 0, 5.1], [1.5, 0.5, 5.1], [2.5, 0.3, 9.0], [4, 1.6, 9.0], [10, 1.6, 9.0]],
      boucle: false,
      bruit: 0.03,
      note: "La tension passe de 5 V à 9 V après quelques secondes"
    },
    question: "Comment interpréter ce passage à 9 V ?",
    reponses: [
      { texte: "Normal : le téléphone et le chargeur ont négocié une charge rapide", correcte: true,
        pourquoi: "Les protocoles de charge rapide augmentent la tension quand le téléphone et le chargeur sont compatibles." },
      { texte: "Le chargeur est en panne et va abîmer le téléphone", correcte: false,
        pourquoi: "Le passage à 9 V n'a lieu qu'après accord entre le téléphone et le chargeur." },
      { texte: "Il y a un court-circuit sur la carte mère", correcte: false,
        pourquoi: "Un court-circuit ne fait pas monter la tension. Le téléphone charge ici normalement." },
      { texte: "L'ampèremètre est défectueux", correcte: false,
        pourquoi: "Rien n'indique un défaut de l'appareil : la mesure est cohérente." }
    ],
    explication: "Au branchement, tout démarre à 5 V. Si le téléphone et le chargeur sont compatibles charge rapide, la tension monte (souvent 9 V). C'est normal. Pensez à regarder la tension ET le courant.",
    entonnoir: 3,
    securite: null,
    vente: null,
    aValider: "Valeurs indicatives (9 V / 1,6 A). Les tensions de charge rapide possibles et leur affichage dépendent du protocole (USB PD, Quick Charge…) et de l'ampèremètre utilisé : un ampèremètre USB-A classique ne verra pas une négociation USB-C PD."
  },

  {
    id: "fin-de-charge",
    niveau: 1,
    titre: "Batterie pleine",
    client: "« Le courant baisse tout seul, mon téléphone a un problème ? »",
    constats: ["Le téléphone affiche 100 %", "Il est branché depuis 2 heures", "Aucune chauffe"],
    mesure: {
      tension: 5.1,
      courbe: [[0, 0.35], [4, 0.15], [8, 0.06], [12, 0.05]],
      boucle: false,
      bruit: 0.01,
      note: "Le courant diminue doucement puis se stabilise très bas"
    },
    question: "Que se passe-t-il ?",
    reponses: [
      { texte: "C'est normal : la batterie est pleine, le téléphone réduit le courant", correcte: true,
        pourquoi: "En fin de charge, le courant diminue progressivement jusqu'à un niveau très faible." },
      { texte: "Le connecteur de charge est défectueux", correcte: false,
        pourquoi: "Un connecteur défectueux donne 0 A ou des coupures, pas une baisse douce à 100 %." },
      { texte: "La batterie est en court-circuit", correcte: false,
        pourquoi: "Aucune chauffe et un courant faible : c'est l'inverse d'un court-circuit." },
      { texte: "Le chargeur n'est pas assez puissant", correcte: false,
        pourquoi: "Le téléphone est à 100 % : il n'a simplement plus besoin de courant." }
    ],
    explication: "Une batterie qui approche de 100 % accepte de moins en moins de courant. Un courant faible n'est donc pas une panne en soi : regardez toujours le pourcentage.",
    entonnoir: 3,
    securite: null,
    vente: null,
    aValider: "Valeur indicative du courant à 100 % (environ 0,05 A). Selon le modèle, il peut descendre presque à 0 ou rester un peu plus haut."
  },

  {
    id: "faux-contact",
    niveau: 1,
    titre: "Faux contact",
    client: "« Il faut tenir le câble d'une certaine façon pour que ça charge. »",
    constats: ["La charge s'affiche puis disparaît", "Plus de coupures quand on bouge le câble"],
    mesure: {
      tension: 5.1,
      courbe: [[0, 0.9], [1.5, 0.9], [1.6, 0], [2.6, 0], [2.7, 0.88], [3.4, 0.9], [3.5, 0], [3.9, 0], [4, 0.92], [6, 0.9], [6.1, 0], [7.2, 0], [7.3, 0.9], [8, 0.9]],
      boucle: true,
      bruit: 0.02,
      note: "Le formateur remue le câble pendant la mesure"
    },
    question: "Quelle est la panne la plus probable ?",
    reponses: [
      { texte: "Câble abîmé ou connecteur sale/usé : à vérifier avec un câble témoin puis au nettoyage", correcte: true,
        pourquoi: "Un courant qui passe de normal à 0 quand on bouge le câble = mauvais contact." },
      { texte: "Batterie usée", correcte: false,
        pourquoi: "Une batterie usée ne coupe pas la charge quand on bouge le câble." },
      { texte: "Écran défectueux", correcte: false,
        pourquoi: "L'écran n'a rien à voir avec ces coupures de courant." },
      { texte: "Téléphone en boucle de démarrage", correcte: false,
        pourquoi: "Une boucle de démarrage est régulière et ne dépend pas des mouvements du câble." }
    ],
    explication: "Coupures nettes (normal → 0 A) liées aux mouvements du câble = mauvais contact. On teste d'abord un câble témoin, puis on inspecte et nettoie le connecteur. Si ça persiste : remplacement du connecteur ou de la nappe de charge.",
    entonnoir: 2,
    securite: "Pour nettoyer ou remplacer le connecteur : éteindre le téléphone, retirer le tiroir SIM, débrancher la batterie dès l'ouverture.",
    vente: "Réparation express en 30 min : idéal pour un remplacement de connecteur.",
    aValider: null
  },

  /* ===================== NIVEAU 2 — CONFIRMÉ ===================== */

  {
    id: "decharge-profonde",
    niveau: 2,
    titre: "Batterie complètement vide",
    client: "« Il est resté plusieurs semaines dans un tiroir, maintenant il ne s'allume plus. »",
    constats: ["Écran noir", "Pas de chauffe", "Courant faible mais présent"],
    mesure: {
      tension: 5.1,
      courbe: [[0, 0], [1, 0.12], [10, 0.14]],
      boucle: false,
      bruit: 0.01,
      note: "Courant faible et stable"
    },
    question: "Quelle est l'hypothèse la plus probable et que faites-vous ?",
    reponses: [
      { texte: "Batterie très déchargée : laisser charger un moment puis réessayer. Sans évolution, tester une batterie témoin", correcte: true,
        pourquoi: "Une batterie très déchargée commence souvent par une charge lente. On laisse le temps avant de conclure." },
      { texte: "Court-circuit : débrancher et ouvrir immédiatement", correcte: false,
        pourquoi: "Courant faible et pas de chauffe : ce n'est pas un court-circuit." },
      { texte: "Connecteur de charge mort", correcte: false,
        pourquoi: "Le courant passe : le connecteur laisse donc passer la charge." },
      { texte: "Écran cassé", correcte: false,
        pourquoi: "On ne peut pas conclure sur l'écran tant que le téléphone n'a pas démarré." }
    ],
    explication: "Courant faible et stable, sans chauffe, sur un téléphone resté longtemps déchargé : la batterie est probablement en charge lente. Patience, puis on remesure. Si rien ne change, on isole avec une batterie témoin.",
    entonnoir: 3,
    securite: "Si vous testez une batterie témoin : téléphone éteint, tiroir SIM retiré, batterie d'origine débranchée avant toute manipulation.",
    vente: "Si la batterie est à changer : batterie garantie 6 mois (et non à vie).",
    aValider: "⚠ À VALIDER : la valeur du courant de charge lente (ici environ 0,12 A) et le temps d'attente avant de conclure dépendent du modèle. Je n'ai pas de valeur sûre : indiquez la vôtre."
  },

  {
    id: "ecran-noir",
    niveau: 2,
    titre: "Charge OK mais écran noir",
    client: "« Il est tombé, depuis l'écran reste noir mais il vibre quand on m'appelle. »",
    constats: ["Le téléphone vibre", "Sons de notification audibles", "Écran noir, pas de rétroéclairage"],
    mesure: {
      tension: 5.1,
      courbe: [[0, 0], [1, 0.5], [2, 0.92], [10, 0.95]],
      boucle: false,
      bruit: 0.03,
      note: "Courant de charge normal"
    },
    question: "Où se situe le problème le plus probable ?",
    reponses: [
      { texte: "L'affichage (écran ou sa nappe) : on teste avec un écran témoin", correcte: true,
        pourquoi: "Le téléphone charge, vibre et sonne : il fonctionne. Seul l'affichage manque." },
      { texte: "Le connecteur de charge", correcte: false,
        pourquoi: "La charge est normale : le connecteur fonctionne." },
      { texte: "La batterie", correcte: false,
        pourquoi: "Le téléphone fonctionne (vibration, sons) : la batterie n'est pas en cause en premier." },
      { texte: "Un court-circuit sur la carte mère", correcte: false,
        pourquoi: "Un court-circuit empêcherait le téléphone de fonctionner." }
    ],
    explication: "L'ampèremètre confirme que la charge va bien : on descend dans l'entonnoir vers l'affichage. La pièce témoin (écran connu bon) permet de confirmer avant de commander.",
    entonnoir: 4,
    securite: "Avant de brancher l'écran témoin : éteindre, retirer le tiroir SIM, débrancher la batterie.",
    vente: "Conservation des données : rassurez le client, ses photos ne sont pas perdues. Écran garanti à vie (hors casse et oxydation).",
    aValider: null
  },

  {
    id: "boot-loop",
    niveau: 2,
    titre: "Boucle de démarrage",
    client: "« Il affiche le logo, s'éteint, puis recommence sans arrêt. »",
    constats: ["Le logo apparaît puis disparaît", "Cycle qui se répète", "Pas de chauffe anormale"],
    mesure: {
      tension: 5.1,
      courbe: [[0, 0.1], [1, 0.3], [2.5, 0.45], [4, 0.6], [5, 0.55], [5.3, 0.08], [6.5, 0.1]],
      boucle: true,
      bruit: 0.03,
      note: "Le même motif se répète en boucle"
    },
    question: "Que montre ce motif qui se répète ?",
    reponses: [
      { texte: "Une boucle de démarrage : le téléphone démarre, plante, et recommence", correcte: true,
        pourquoi: "Le courant monte pendant le démarrage puis chute brutalement au redémarrage, en boucle." },
      { texte: "Une charge normale", correcte: false,
        pourquoi: "Une charge normale est stable, elle ne chute pas régulièrement." },
      { texte: "Un faux contact du câble", correcte: false,
        pourquoi: "Un faux contact est irrégulier et dépend des mouvements du câble. Ici le motif est régulier." },
      { texte: "Une batterie pleine", correcte: false,
        pourquoi: "En fin de charge le courant baisse doucement, il ne remonte pas." }
    ],
    explication: "Un courant qui monte puis chute au même rythme = boucle de démarrage. Causes possibles : logiciel, batterie faible ou usée, élément/nappe défectueux. On avance dans l'entonnoir : tester une batterie témoin, débrancher les éléments non essentiels un par un.",
    entonnoir: 3,
    securite: "Avant de débrancher des nappes : téléphone éteint, tiroir SIM retiré, batterie débranchée en premier.",
    vente: null,
    aValider: "⚠ À VALIDER : le motif (montée jusqu'à environ 0,6 A puis chute toutes les quelques secondes) est une illustration. La durée réelle d'un cycle et les valeurs varient beaucoup selon le modèle. Idéalement, remplacez par un relevé réel."
  },

  {
    id: "court-circuit",
    niveau: 2,
    titre: "Court-circuit",
    client: "« Il ne s'allume plus et il devient chaud quand je le branche. »",
    constats: ["Aucun signe de vie", "Le dos du téléphone chauffe en quelques secondes", "Pas de son, pas de vibration"],
    mesure: {
      tension: 4.9,
      courbe: [[0, 0], [0.4, 1.1], [10, 1.15]],
      boucle: false,
      bruit: 0.02,
      note: "Courant élevé dès le branchement, sans aucun signe de vie"
    },
    question: "Quelle est l'hypothèse et le bon réflexe immédiat ?",
    reponses: [
      { texte: "Court-circuit probable : débrancher tout de suite, puis ouvrir en respectant les règles de sécurité", correcte: true,
        pourquoi: "Courant élevé + chauffe + aucun signe de vie = le courant part dans un défaut. Laisser branché peut aggraver les dégâts." },
      { texte: "Charge normale, il faut patienter", correcte: false,
        pourquoi: "Une charge normale ne fait pas chauffer un téléphone mort en quelques secondes." },
      { texte: "Écran défectueux", correcte: false,
        pourquoi: "Un écran défectueux n'explique ni la chauffe ni l'absence totale de vibration et de son." },
      { texte: "Laisser branché une heure pour voir s'il redémarre", correcte: false,
        pourquoi: "Dangereux : la chauffe peut endommager d'autres composants ou la batterie." }
    ],
    explication: "Fort courant, chauffe et aucun signe de vie : c'est un signe de court-circuit. On débranche, on ouvre en respectant les règles de sécurité, puis on cherche la zone qui chauffe (bas de l'entonnoir : carte mère).",
    entonnoir: 5,
    securite: "Débrancher immédiatement. Puis : éteindre si possible, retirer le tiroir SIM, débrancher la batterie dès que possible.",
    vente: "Diagnostic gratuit : on annonce honnêtement qu'une intervention carte mère sera nécessaire.",
    aValider: "⚠ À VALIDER : selon l'endroit du court-circuit, le chargeur peut aussi se mettre en protection (courant qui retombe à 0 ou qui coupe). Les valeurs (environ 1,1 A, tension qui baisse à 4,9 V) sont une illustration."
  },

  {
    id: "batterie-usee",
    niveau: 2,
    titre: "Batterie usée",
    client: "« Il se décharge en une demi-journée et s'éteint parfois à 20 %. »",
    constats: ["Téléphone de 4 ans", "Charge rapide jusqu'à 100 %", "Extinctions imprévues"],
    mesure: {
      tension: 5.1,
      courbe: [[0, 0], [1, 0.5], [2, 0.92], [10, 0.95]],
      boucle: false,
      bruit: 0.02,
      note: "Charge normale"
    },
    question: "Quelle est la panne la plus probable ?",
    reponses: [
      { texte: "Batterie usée : on vérifie l'état de la batterie (capacité, cycles)", correcte: true,
        pourquoi: "La charge se fait bien, mais l'autonomie est faible et le téléphone s'éteint tôt : signes d'usure de la batterie." },
      { texte: "Connecteur de charge défectueux", correcte: false,
        pourquoi: "La charge est normale : le connecteur n'est pas en cause." },
      { texte: "Court-circuit", correcte: false,
        pourquoi: "Ni chauffe ni courant anormal." },
      { texte: "Boucle de démarrage", correcte: false,
        pourquoi: "Le courant est stable, sans motif qui se répète." }
    ],
    explication: "Une charge normale à l'ampèremètre n'exclut pas une batterie usée : c'est sa capacité qui baisse. Le diagnostic se confirme avec l'état de santé de la batterie (réglages, outil de diagnostic).",
    entonnoir: 4,
    securite: "Remplacement batterie : la débrancher en premier dès l'ouverture.",
    vente: "Attention : la batterie est garantie 6 mois, PAS à vie. Express 30 min possible.",
    aValider: null
  },

  {
    id: "argument-vente",
    niveau: 2,
    titre: "Le client hésite",
    client: "« 189 € pour mon écran… et s'il casse encore ? Je n'ai pas tout ça maintenant. »",
    constats: ["Diagnostic fait : écran à remplacer", "Le client hésite sur le prix"],
    mesure: null,
    question: "Quelle réponse est juste ?",
    reponses: [
      { texte: "« Vous pouvez payer en 3 fois sans frais dès 150 €, et l'écran est garanti à vie, hors casse et oxydation. »", correcte: true,
        pourquoi: "Les deux leviers sont exacts : 3X sans frais dès 150 € et garantie à vie hors casse et oxydation." },
      { texte: "« Pas de souci, la garantie à vie couvre aussi la casse. »", correcte: false,
        pourquoi: "Faux : la garantie à vie exclut la casse et l'oxydation. Promettre le contraire crée un litige." },
      { texte: "« Le paiement en 3 fois est possible à partir de 300 €. »", correcte: false,
        pourquoi: "Faux : le 3X sans frais est possible dès 150 €." },
      { texte: "« L'écran et la batterie sont tous les deux garantis à vie. »", correcte: false,
        pourquoi: "Faux : la batterie est garantie 6 mois seulement." }
    ],
    explication: "Les bons leviers, sans exagérer : 3X sans frais dès 150 €, garantie à vie hors casse et oxydation, express 30 min, conservation des données. La batterie : 6 mois seulement.",
    entonnoir: 0,
    securite: null,
    vente: "Paiement en 3X sans frais dès 150 € + garantie à vie (hors casse et oxydation).",
    aValider: null
  },

  /* ===================== NIVEAU 3 — EXPERT ===================== */

  {
    id: "ordre-entonnoir",
    niveau: 3,
    titre: "L'entonnoir dans l'ordre",
    client: "« Il ne charge plus. »",
    constats: ["0,00 A à l'ampèremètre", "Aucun signe de vie"],
    mesure: {
      tension: 5.1,
      courbe: [[0, 0], [10, 0]],
      boucle: false,
      bruit: 0,
      note: "0,00 A"
    },
    question: "Quel ordre respecte la méthode en entonnoir ?",
    reponses: [
      { texte: "Câble/chargeur témoins → nettoyage du connecteur → connecteur témoin → carte mère", correcte: true,
        pourquoi: "On va du plus simple et rapide au plus complexe et coûteux." },
      { texte: "Carte mère → connecteur témoin → câble témoin → nettoyage", correcte: false,
        pourquoi: "C'est l'entonnoir à l'envers : on commencerait par le plus long et le plus cher." },
      { texte: "Connecteur témoin → câble témoin → carte mère → nettoyage", correcte: false,
        pourquoi: "On démonte avant d'avoir testé le câble ou nettoyé : du temps perdu." },
      { texte: "Nettoyage → carte mère → câble témoin → connecteur témoin", correcte: false,
        pourquoi: "La carte mère arrive bien trop tôt." }
    ],
    explication: "L'entonnoir : on élimine d'abord les causes simples et externes (câble, chargeur, saleté), puis les pièces (connecteur, nappe), et seulement à la fin la carte mère.",
    entonnoir: 2,
    securite: "Dès qu'on ouvre (connecteur témoin) : éteindre, retirer le tiroir SIM, débrancher la batterie.",
    vente: null,
    aValider: null
  },

  {
    id: "ordre-securite",
    niveau: 3,
    titre: "Ouvrir en sécurité",
    client: "« Allez-y, vous pouvez l'ouvrir. »",
    constats: ["Téléphone qui s'allume", "Remplacement du connecteur décidé"],
    mesure: null,
    question: "Dans quel ordre procédez-vous ?",
    reponses: [
      { texte: "Éteindre → retirer le tiroir SIM → ouvrir → débrancher la batterie → réparer → vérifier", correcte: true,
        pourquoi: "C'est l'ordre des règles de sécurité : on éteint, on retire la SIM, on débranche la batterie dès que l'accès le permet, et on vérifie après." },
      { texte: "Ouvrir → réparer → débrancher la batterie → éteindre", correcte: false,
        pourquoi: "Réparer avec la batterie branchée risque un court-circuit." },
      { texte: "Retirer le tiroir SIM → ouvrir allumé → réparer → vérifier", correcte: false,
        pourquoi: "Il faut éteindre si possible et débrancher la batterie." },
      { texte: "Éteindre → ouvrir → réparer → rendre au client", correcte: false,
        pourquoi: "Oubli du tiroir SIM, de la batterie, et de la vérification après réparation." }
    ],
    explication: "Les 4 règles : vérifier avant et après, éteindre si possible, retirer le tiroir SIM, débrancher la batterie dès que possible.",
    entonnoir: 4,
    securite: "Les 4 règles s'appliquent à chaque ouverture, sans exception.",
    vente: null,
    aValider: null
  },

  {
    id: "connecteur-change-zero",
    niveau: 3,
    titre: "Connecteur neuf, toujours 0 A",
    client: "« Vous avez changé le connecteur, ça ne charge toujours pas ? »",
    constats: ["Câble et chargeur témoins testés", "Connecteur de charge neuf installé", "Toujours aucun signe de vie"],
    mesure: {
      tension: 5.1,
      courbe: [[0, 0], [10, 0]],
      boucle: false,
      bruit: 0,
      note: "Toujours 0,00 A avec le connecteur neuf"
    },
    question: "Quelle est l'étape suivante de l'entonnoir ?",
    reponses: [
      { texte: "Tester une batterie témoin, puis orienter vers un diagnostic carte mère (circuit de charge)", correcte: true,
        pourquoi: "Les éléments externes et le connecteur sont écartés : on teste la dernière pièce, puis on passe à la carte mère." },
      { texte: "Remettre un autre connecteur neuf", correcte: false,
        pourquoi: "On vient de l'écarter : refaire le même test fait perdre du temps (sauf doute sur la pièce)." },
      { texte: "Rendre le téléphone en disant qu'il est irréparable", correcte: false,
        pourquoi: "Il reste des étapes : batterie témoin et carte mère." },
      { texte: "Changer l'écran", correcte: false,
        pourquoi: "Rien n'oriente vers l'écran : le téléphone ne consomme aucun courant." }
    ],
    explication: "Quand câble, chargeur et connecteur sont écartés, il reste la batterie (pièce témoin) puis la carte mère. On descend l'entonnoir sans sauter d'étape.",
    entonnoir: 5,
    securite: "Avant de changer la batterie témoin : batterie d'origine débranchée en premier.",
    vente: "Diagnostic gratuit : informer le client avant de passer à une intervention plus lourde.",
    aValider: "⚠ À VALIDER : l'ordre « batterie témoin puis carte mère » est proposé ici. Ajustez selon la méthode enseignée dans votre formation."
  },

  {
    id: "donnees-boot-loop",
    niveau: 3,
    titre: "Boucle de démarrage et données",
    client: "« Surtout, je ne veux pas perdre mes photos ! »",
    constats: ["Boucle de démarrage confirmée à l'ampèremètre", "Pas de sauvegarde récente"],
    mesure: {
      tension: 5.1,
      courbe: [[0, 0.1], [1, 0.3], [2.5, 0.45], [4, 0.6], [5, 0.55], [5.3, 0.08], [6.5, 0.1]],
      boucle: true,
      bruit: 0.03,
      note: "Boucle de démarrage"
    },
    question: "Quelle démarche respecte le souhait du client ?",
    reponses: [
      { texte: "Écarter d'abord les causes matérielles (batterie et éléments testés) et ne jamais faire de restauration qui efface sans accord du client", correcte: true,
        pourquoi: "La conservation des données est un levier : on choisit les solutions qui ne les effacent pas, et on prévient le client des risques." },
      { texte: "Faire une restauration complète tout de suite", correcte: false,
        pourquoi: "Une restauration complète efface les données : interdit sans l'accord du client." },
      { texte: "Changer la carte mère", correcte: false,
        pourquoi: "Les données sont stockées sur la carte mère : la changer fait perdre les données." },
      { texte: "Lui dire que ses photos sont perdues", correcte: false,
        pourquoi: "Rien ne le prouve : on a encore des pistes qui conservent les données." }
    ],
    explication: "Face à une boucle de démarrage, on privilégie les solutions qui conservent les données : tests matériels (batterie, éléments), et côté logiciel, une mise à jour plutôt qu'une restauration. Toute opération qui efface se fait avec l'accord écrit du client.",
    entonnoir: 4,
    securite: "Tests matériels : batterie débranchée avant de déconnecter un élément.",
    vente: "Conservation des données : un argument fort, à condition de ne rien promettre d'impossible.",
    aValider: "⚠ À VALIDER : les options logicielles qui conservent les données (ex. « mettre à jour » plutôt que « restaurer » sur iPhone) diffèrent selon la marque. Précisez la procédure de votre atelier."
  },

  {
    id: "verif-apres",
    niveau: 3,
    titre: "Après la réparation",
    client: "« C'est bon, je peux le récupérer ? »",
    constats: ["Connecteur remplacé", "Téléphone remonté", "Charge à environ 1 A"],
    mesure: {
      tension: 5.1,
      courbe: [[0, 0], [1, 0.5], [2, 0.93], [10, 0.95]],
      boucle: false,
      bruit: 0.02,
      note: "Charge normale après réparation"
    },
    question: "Que faites-vous avant de rendre le téléphone ?",
    reponses: [
      { texte: "Vérifier toutes les fonctions (charge, écran, tactile, sons, caméras, réseau…) et comparer avec la vérification d'avant", correcte: true,
        pourquoi: "Règle n°1 : vérifier avant ET après. On s'assure qu'on n'a rien abîmé en réparant." },
      { texte: "Le rendre tout de suite puisque la charge fonctionne", correcte: false,
        pourquoi: "Une nappe mal reconnectée peut avoir coupé une autre fonction : il faut tout vérifier." },
      { texte: "Uniquement vérifier la charge", correcte: false,
        pourquoi: "Insuffisant : on contrôle toutes les fonctions notées avant réparation." },
      { texte: "Le laisser charger 24 h avant de le rendre", correcte: false,
        pourquoi: "Inutile : l'ampèremètre a déjà confirmé la charge. Le client attend une réparation express." }
    ],
    explication: "La vérification après réparation compare l'état du téléphone avec la fiche faite à l'accueil. C'est la garantie d'un travail propre et d'un client satisfait.",
    entonnoir: 1,
    securite: "Règle n°1 : vérifier avant ET après la réparation.",
    vente: "Rappeler la garantie à vie (hors casse et oxydation) au moment de rendre le téléphone.",
    aValider: null
  }
];
