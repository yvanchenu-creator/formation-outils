/* =====================================================================
   MISSIONS DE L'ESCAPE GAME DE FIN DE FORMATION
   ---------------------------------------------------------------------
   ➜ C'est le SEUL fichier à modifier pour changer les missions, les
     énigmes, les indices, les chiffres du code ou les réglages du jeu.

   Une mission = un téléphone client qui arrive avec une panne.
   Les épreuves (« salles ») s'enchaînent DANS L'ORDRE DU TABLEAU.
   Chaque salle réussie donne un chiffre (avec son symbole) ; la
   dernière salle est un cadenas qui s'ouvre avec ces chiffres.

   Champs communs à toutes les épreuves :
     id:         identifiant unique dans la mission
     salle:      nom de la salle (ex. "Le comptoir")
     icone:      symbole de la salle ; il sert aussi de symbole au chiffre
     type:       "qcm" | "multi" | "ordre" | "associer" | "enquete" | "cadenas"
     recit:      texte d'ambiance affiché en haut de la salle
     client:     (facultatif) phrase du client, affichée dans une bulle
     constats:   (facultatif) liste de ce que l'équipe observe
     document:   (facultatif) tableau de référence :
                 { titre, colonnes: [...], lignes: [[...], ...], note }
     question:   la consigne
     indices:    3 indices, du plus vague au plus précis
                 (chaque indice coûte du temps et des points)
     chiffre:    le chiffre (0 à 9) gagné quand la salle est réussie
     explication, securite, vente : affichés après la réussite et en correction
     dossier:    note ajoutée au « dossier de réparation » après la réussite
     aValider:   ⚠ point technique à confirmer par le formateur, ou null

   Champs selon le type :
     qcm      choix: [{ texte, correct: true/false, pourquoi }]  (une seule bonne)
     multi    choix: [{ texte, correct: true/false, pourquoi }]  (cocher TOUTES les bonnes)
     ordre    etapes: [{ texte, regle: 1..4 (facultatif),
                         interchangeableAvecPrecedente: true (facultatif) }]
              ➜ écrites DANS LE BON ORDRE, le jeu les mélange
     associer paires: [{ gauche, droite, pourquoi }], intrus: [textes à droite en trop]
     enquete  tests: [{ nom, entonnoir: 0..5, resultat, mesure (facultatif,
                        même format que l'ampèremètre), piege: true (facultatif),
                        pourquoi }]
              + question et choix comme un qcm (la conclusion du diagnostic)
              Règle de l'entonnoir : lancer un test alors qu'un test
              (hors piège) d'une étape plus haute n'a pas été fait = saut
              d'étape, compté comme une erreur.
     cadenas  ordre: [ids des salles] = ordre des chiffres dans le code

   Les choix peuvent aussi avoir un aValider (⚠ affiché en correction).

   ⚠ PRÉCISION TECHNIQUE : les numéros de modèle, prix et valeurs de
   courant sont signalés par "aValider" quand ils doivent être vérifiés.
   Les PRIX sont des EXEMPLES : remplacez-les par votre grille tarifaire.
   ===================================================================== */

/* Réglages du jeu (points et pénalités) */
window.ESCAPE_REGLAGES = {
  pointsSalle: 100,        // points d'une salle réussie du premier coup sans indice
  malusErreur: 20,         // points retirés par erreur
  malusIndice: 15,         // points retirés par indice
  minimumSalle: 20,        // une salle réussie rapporte au moins ça
  penaliteErreurSec: 30,   // temps retiré au chrono par erreur
  penaliteIndiceSec: 60,   // temps retiré au chrono par indice
  bonusParMinute: 10       // bonus final par minute restante au chrono
};

/* Numéros de modèle Apple : tableau réutilisé par les salles « identification ».
   ⚠ À VÉRIFIER sur la page Apple « Identifier votre modèle d'iPhone »
   (support.apple.com/fr-fr/108044, anciennement HT201296). */
const MODELES_APPLE = {
  "iPhone 7":                     "A1660, A1778, A1779, A1780",
  "iPhone 8":                     "A1863, A1905, A1906",
  "iPhone SE (2e génération)":    "A2275, A2296, A2298",
  "iPhone XS":                    "A1920, A2097, A2098, A2100",
  "iPhone XR":                    "A1984, A2105, A2106, A2108",
  "iPhone 11":                    "A2111, A2221, A2223",
  "iPhone 11 Pro":                "A2160, A2215, A2217",
  "iPhone 12":                    "A2172, A2402, A2403, A2404"
};
function tableauModeles(noms) {
  return noms.map(n => [n, MODELES_APPLE[n]]);
}
const AVALIDER_MODELES = "Numéros de modèle à vérifier sur la page Apple « Identifier votre modèle d'iPhone ». Emplacement de la gravure : sur iPhone 8 et modèles suivants, Apple indique que le numéro de modèle est gravé dans le logement du tiroir SIM ; il se lit aussi dans Réglages > Général > Informations (toucher la référence pour faire apparaître le numéro « A… »).";

window.MISSIONS = [

  /* =================================================================
     MISSION 1 — iPhone XR qui ne charge plus (niveau standard, 60 min)
     ================================================================= */
  {
    id: "xr-charge",
    titre: "Le téléphone qui ne charge plus",
    niveau: "Standard",
    duree: 60,
    resume: "Un iPhone qui ne charge que si l'on tient le câble penché. Identifier, diagnostiquer, réparer, vendre.",
    client: {
      nom: "Mme Leroy",
      arrivee: "Mme Leroy entre dans la boutique, son téléphone à la main. Elle a l'air pressée.",
      phrase: "« Il ne charge plus, ou alors seulement si je tiens le câble penché. Et j'ai toutes les photos de mes petits-enfants dedans… »"
    },
    epreuves: [

      {
        id: "comptoir",
        salle: "Le comptoir",
        icone: "🤝",
        type: "multi",
        recit: "Première impression, premier contrôle. Tout ce que vous faites (ou oubliez) au comptoir vous suivra jusqu'à la restitution.",
        client: "« Vous pouvez regarder ? Je ne veux surtout pas perdre mes photos. »",
        question: "Que faites-vous à l'accueil ? Cochez TOUT ce qu'il faut faire.",
        choix: [
          { texte: "Vérifier avec la cliente les fonctions du téléphone et les noter sur la fiche de prise en charge", correct: true,
            pourquoi: "Règle de sécurité n°1 : vérifier AVANT (et après) la réparation, devant le client. C'est aussi ce qui protège l'atelier en cas de litige." },
          { texte: "Proposer le diagnostic gratuit", correct: true,
            pourquoi: "Levier de vente : diagnostic gratuit (avec prévente). La cliente n'a rien à perdre à le laisser." },
          { texte: "La rassurer : la réparation se fait avec conservation des données", correct: true,
            pourquoi: "Levier de vente : conservation des données. C'est sa première inquiétude, il faut y répondre tout de suite." },
          { texte: "Ouvrir le téléphone tout de suite devant elle pour gagner du temps", correct: false,
            pourquoi: "On n'ouvre jamais en premier : ni vérification, ni diagnostic. L'ouverture est tout en bas de l'entonnoir." },
          { texte: "Lui dire que tout est garanti à vie, même si elle le fait tomber", correct: false,
            pourquoi: "Faux : la garantie à vie exclut la casse et l'oxydation (et les batteries sont garanties 6 mois)." },
          { texte: "Lui conseiller d'effacer son téléphone avant de le laisser", correct: false,
            pourquoi: "Inutile et anxiogène : la réparation se fait avec conservation des données." }
        ],
        indices: [
          "Il y a 3 bonnes réponses.",
          "Pensez à la règle de sécurité n°1 et à deux leviers de vente.",
          "Les bonnes réponses : vérifier et noter les fonctions, diagnostic gratuit, conservation des données."
        ],
        chiffre: 4,
        explication: "L'accueil, c'est le haut de l'entonnoir (écouter, observer, vérifier) et le premier moment de vente : diagnostic gratuit et conservation des données.",
        securite: "Règle n°1 : vérifier le téléphone avant ET après la réparation.",
        vente: "Diagnostic gratuit (avec prévente) et conservation des données.",
        dossier: "Prise en charge : fonctions vérifiées et notées avec la cliente. Diagnostic gratuit accepté.",
        aValider: null
      },

      {
        id: "identification",
        salle: "L'identification",
        icone: "📱",
        type: "qcm",
        recit: "Pas de commande de pièce sans le modèle EXACT. Le téléphone vient de s'éteindre (batterie vide) : vous n'avez que ce que vous voyez… et ce que vous lisez en retirant le tiroir SIM.",
        constats: [
          "Écran bord à bord avec une encoche (Face ID), pas de bouton home",
          "Une seule caméra au dos",
          "Contour en aluminium, bords arrondis",
          "Port Lightning",
          "En retirant le tiroir SIM, on lit gravé dans le logement : A2105"
        ],
        document: {
          titre: "Extrait du catalogue fournisseur — numéros de modèle",
          colonnes: ["Modèle", "Numéros de modèle"],
          lignes: tableauModeles(["iPhone 8", "iPhone XS", "iPhone XR", "iPhone 11"]),
          note: "⚠ Numéros à vérifier sur la page Apple « Identifier votre modèle d'iPhone »."
        },
        question: "Quel est le modèle de ce téléphone ?",
        choix: [
          { texte: "iPhone XR", correct: true, pourquoi: "Une seule caméra, contour aluminium, Face ID, et le numéro A2105 le confirme." },
          { texte: "iPhone XS", correct: false, pourquoi: "L'iPhone XS a deux caméras et un contour en acier inoxydable. Son numéro n'est pas A2105." },
          { texte: "iPhone 11", correct: false, pourquoi: "L'iPhone 11 a deux caméras dans un bloc carré. Son numéro n'est pas A2105." },
          { texte: "iPhone 8", correct: false, pourquoi: "L'iPhone 8 a un bouton home et pas de Face ID." }
        ],
        indices: [
          "Comptez les caméras au dos, puis cherchez le numéro gravé dans le tableau.",
          "Un seul modèle du tableau a Face ID ET une seule caméra.",
          "A2105 figure sur la ligne de l'iPhone XR."
        ],
        chiffre: 7,
        explication: "Le numéro de modèle (A…) est la preuve. L'aspect extérieur oriente, mais des modèles se ressemblent beaucoup. Retirer le tiroir SIM, c'est aussi la règle de sécurité n°3.",
        securite: "Règle n°3 : retirer le tiroir SIM (et c'est là qu'on lit le numéro de modèle).",
        vente: null,
        dossier: "Modèle : iPhone XR (numéro A2105).",
        aValider: AVALIDER_MODELES
      },

      {
        id: "enquete",
        salle: "Le banc de diagnostic",
        icone: "🔎",
        type: "enquete",
        recit: "Méthode en entonnoir : du plus simple au plus poussé, sans sauter d'étape. Lancez les tests dans l'ordre que vous jugez bon… mais le chef d'atelier vous regarde.",
        question: "Quelle est votre conclusion ?",
        tests: [
          { nom: "Écouter la cliente et observer le téléphone", entonnoir: 0,
            resultat: "Ne charge que si le câble est penché, depuis une semaine environ. Pas de chute, pas de contact avec l'eau selon la cliente. Aucune trace de choc.",
            pourquoi: "Un faux contact qui dépend de la position du câble oriente vers le câble ou la prise." },
          { nom: "Vérifier les fonctions (téléphone posé sur un chargeur sans fil)", entonnoir: 1,
            resultat: "Sur un chargeur sans fil, le téléphone se recharge et s'allume. Écran, tactile, Face ID, son, caméras, réseau : tout fonctionne.",
            pourquoi: "La recharge sans fil fonctionne : la batterie accepte la charge. On s'oriente vers la partie filaire (câble, prise, nappe)." },
          { nom: "Câble et chargeur témoins", entonnoir: 2,
            resultat: "Avec un câble et un chargeur témoins : même problème, la charge ne tient que si on appuie sur la prise.",
            pourquoi: "Le câble et le chargeur de la cliente ne sont pas en cause." },
          { nom: "Inspecter et nettoyer le connecteur (téléphone éteint, outil non conducteur)", entonnoir: 2,
            resultat: "Un peu de poussière retirée. La prise a du jeu et une broche semble abîmée. Le problème persiste.",
            pourquoi: "Le nettoyage était à faire (c'est simple et gratuit), mais il ne suffit pas." },
          { nom: "Mesurer à l'ampèremètre USB en remuant le câble", entonnoir: 3,
            resultat: "Le courant passe d'environ 0,9 A à 0,00 A dès que le câble bouge.",
            mesure: {
              tension: 5.1,
              courbe: [[0, 0.9], [1.5, 0.9], [1.6, 0], [2.6, 0], [2.7, 0.88], [3.4, 0.9], [3.5, 0], [3.9, 0], [4, 0.92], [6, 0.9], [6.1, 0], [7.2, 0], [7.3, 0.9], [8, 0.9]],
              boucle: true, bruit: 0.02, note: "Le câble est remué pendant la mesure"
            },
            pourquoi: "Coupures franches quand on bouge le câble : faux contact, typique d'une prise usée." },
          { nom: "Brancher une nappe de connecteur de charge témoin", entonnoir: 4,
            resultat: "Avec la nappe témoin : charge stable (environ 0,9 A), même en remuant le câble.",
            pourquoi: "La pièce témoin isole la panne : c'est la nappe du connecteur de charge." },
          { nom: "Essayer une batterie témoin", entonnoir: 4,
            resultat: "Même problème avec la batterie témoin : la batterie n'était pas en cause.",
            pourquoi: "Pas une faute, mais du temps perdu : la recharge sans fil montrait déjà que la batterie fonctionne." },
          { nom: "Envoyer la carte mère en micro-soudure", entonnoir: 5, piege: true,
            resultat: "Le chef d'atelier vous arrête : « La carte mère ? Vous n'avez même pas fini l'entonnoir ! »",
            pourquoi: "La micro-soudure est tout en bas de l'entonnoir : on n'y va qu'après avoir tout éliminé avec des pièces témoins." }
        ],
        choix: [
          { texte: "La nappe du connecteur de charge est défectueuse : il faut la remplacer", correct: true,
            pourquoi: "Faux contact à l'ampèremètre, problème identique avec câble et chargeur témoins, résolu par la nappe témoin." },
          { texte: "La batterie est usée", correct: false,
            pourquoi: "La recharge sans fil fonctionne et la batterie témoin ne change rien." },
          { texte: "Le câble de la cliente est défectueux", correct: false,
            pourquoi: "Le problème est le même avec un câble témoin." },
          { texte: "Le circuit de charge de la carte mère est en panne", correct: false,
            pourquoi: "La nappe témoin règle le problème : la carte mère n'est pas en cause." }
        ],
        indices: [
          "Suivez l'entonnoir dans l'ordre : écouter, vérifier, tests externes, ampèremètre, pièces témoins.",
          "La recharge sans fil fonctionne : que peut-on en déduire sur la batterie ?",
          "Regardez le résultat avec la nappe témoin."
        ],
        chiffre: 2,
        explication: "Chaque étape de l'entonnoir élimine des causes : câble et chargeur (tests externes), puis la mesure montre un faux contact, et la pièce témoin désigne la nappe du connecteur de charge.",
        securite: "Nettoyage du connecteur : téléphone éteint, outil non conducteur.",
        vente: "Diagnostic gratuit : on a trouvé la panne sans rien facturer, la vente se fait maintenant.",
        dossier: "Diagnostic : nappe du connecteur de charge défectueuse (confirmée avec une nappe témoin).",
        aValider: "Valeur de courant (environ 0,9 A) indicative : elle dépend du chargeur et du niveau de batterie. Recharge sans fil : disponible sur iPhone 8 et modèles suivants, dont le XR."
      },

      {
        id: "pieces",
        salle: "Le magasin de pièces",
        icone: "🧰",
        type: "multi",
        recit: "Le magasinier vous tend le bac. Une pièce de trop, c'est du stock immobilisé ; une pièce de moins, c'est la cliente qui attend.",
        question: "Quelles pièces sortez-vous du stock pour cette réparation ? Cochez TOUT ce qu'il faut.",
        choix: [
          { texte: "Nappe connecteur de charge — iPhone XR", correct: true,
            pourquoi: "C'est la pièce désignée par le diagnostic, pour le bon modèle." },
          { texte: "Joint adhésif d'écran — iPhone XR", correct: true,
            pourquoi: "L'ouverture abîme l'adhésif d'origine : on en pose un neuf pour refermer proprement." },
          { texte: "Nappe connecteur de charge — iPhone XS", correct: false,
            pourquoi: "Ce n'est pas le bon modèle : la pièce n'est pas la même." },
          { texte: "Nappe connecteur de charge — iPhone 8", correct: false,
            pourquoi: "Ce n'est pas le bon modèle." },
          { texte: "Batterie — iPhone XR", correct: false,
            pourquoi: "Le diagnostic a montré que la batterie fonctionne." },
          { texte: "Écran — iPhone XR", correct: false,
            pourquoi: "L'écran fonctionne : il est seulement déposé puis remonté." }
        ],
        indices: [
          "Il faut 2 pièces.",
          "L'une des deux n'est pas une pièce électronique.",
          "La nappe de charge XR et le joint adhésif d'écran XR."
        ],
        chiffre: 9,
        explication: "On sort la pièce du diagnostic, pour le modèle confirmé par le numéro A…, et les consommables de remontage (joint adhésif).",
        securite: null,
        vente: null,
        dossier: "Pièces : nappe connecteur de charge XR + joint adhésif d'écran XR.",
        aValider: "Un joint neuf aide à refermer proprement, mais l'étanchéité d'origine n'est pas garantie après ouverture : formulez-le selon la politique de votre atelier. Accès à la nappe de charge sur XR : vérifiez les pièces à déposer (haut-parleur, Taptic Engine…) sur votre support."
      },

      {
        id: "devis",
        salle: "Le devis",
        icone: "💬",
        type: "associer",
        recit: "Mme Leroy hésite. À chaque phrase, sa réponse : choisissez le levier de vente qui y répond. Attention, la réponse n'est pas toujours « oui » !",
        question: "Associez chaque phrase de la cliente au bon levier de vente (un levier ne sert qu'une fois, un levier est en trop).",
        paires: [
          { gauche: "« Vous n'allez pas effacer mes photos ? »", droite: "Conservation des données",
            pourquoi: "La réparation se fait avec conservation des données." },
          { gauche: "« Je n'ai que ma pause déjeuner. »", droite: "Réparation express en 30 min",
            pourquoi: "Elle peut attendre ou revenir dans la foulée." },
          { gauche: "« Et si la nouvelle prise lâche dans deux ans ? »", droite: "Garantie à vie (hors casse et oxydation)",
            pourquoi: "La pièce est garantie à vie, sauf casse et oxydation." },
          { gauche: "« Le diagnostic, il m'a coûté combien ? »", droite: "Diagnostic gratuit (avec prévente)",
            pourquoi: "Rien : le diagnostic est gratuit." },
          { gauche: "« Et si un jour je change la batterie, elle sera garantie à vie aussi ? »", droite: "Batteries garanties 6 mois (pas à vie)",
            pourquoi: "Non : les batteries sont garanties 6 mois, pas à vie. Il faut le dire clairement." }
        ],
        intrus: ["Paiement en 3X sans frais dès 150 €"],
        indices: [
          "Le levier en trop n'a rien à voir avec ce que dit la cliente.",
          "La batterie n'a pas la même garantie que les autres pièces.",
          "Photos = conservation des données ; pause déjeuner = express 30 min ; la prise qui lâche = garantie à vie."
        ],
        chiffre: 1,
        explication: "Un levier répond à une inquiétude précise. Et on reste exact : garantie à vie hors casse et oxydation, batteries 6 mois.",
        securite: null,
        vente: "Conservation des données, express 30 min, garantie à vie (hors casse et oxydation), diagnostic gratuit, batteries 6 mois.",
        dossier: "Devis accepté. Garanties expliquées (nappe : à vie hors casse et oxydation ; batteries : 6 mois).",
        aValider: "Express 30 min : vérifiez que le remplacement de la nappe de charge sur iPhone XR fait partie des réparations éligibles dans votre boutique."
      },

      {
        id: "atelier",
        salle: "L'atelier",
        icone: "🛡️",
        type: "ordre",
        recit: "Le téléphone est sur le tapis antistatique. Le chef d'atelier ne laisse passer aucune entorse aux 4 règles de sécurité.",
        question: "Remettez les étapes de la réparation dans le bon ordre.",
        etapes: [
          { texte: "Vérifier les fonctions avant la réparation (fiche de prise en charge)", regle: 1 },
          { texte: "Éteindre le téléphone (si possible)", regle: 2 },
          { texte: "Retirer le tiroir SIM", regle: 3, interchangeableAvecPrecedente: true },
          { texte: "Retirer les vis du bas et ouvrir l'écran à la chaleur" },
          { texte: "Débrancher la batterie", regle: 4 },
          { texte: "Remplacer la nappe du connecteur de charge" },
          { texte: "Rebrancher (la batterie en dernier), poser le joint adhésif et refermer" },
          { texte: "Vérifier les fonctions après la réparation, charge comprise", regle: 1 }
        ],
        indices: [
          "La règle n°1 apparaît deux fois : au début et à la fin.",
          "On débranche la batterie dès que l'accès est possible, avant de toucher à quoi que ce soit d'autre.",
          "Ordre du début : vérifier, éteindre / retirer la SIM (dans un sens ou l'autre), ouvrir, débrancher la batterie."
        ],
        chiffre: 6,
        explication: "Les 4 règles de sécurité encadrent toute réparation : vérifier avant, éteindre, retirer le tiroir SIM, débrancher la batterie dès que possible… et vérifier après.",
        securite: "Les 4 règles, dans l'ordre de la réparation.",
        vente: null,
        dossier: "Réparation faite dans le respect des 4 règles de sécurité.",
        aValider: "Séquence générale : l'accès à la nappe de charge sur XR demande de déposer d'autres pièces (selon votre support). Ordre « éteindre / retirer la SIM » accepté dans les deux sens."
      },

      {
        id: "restitution",
        salle: "La restitution",
        icone: "✅",
        type: "multi",
        recit: "Mme Leroy revient. Dernière ligne droite : rien ne sort de l'atelier sans contrôle.",
        question: "Que faites-vous avant et pendant la restitution ? Cochez TOUT ce qu'il faut faire.",
        choix: [
          { texte: "Vérifier toutes les fonctions notées à l'accueil, devant la cliente", correct: true,
            pourquoi: "Règle n°1 : vérifier après la réparation, et comparer avec la fiche de prise en charge." },
          { texte: "Contrôler la charge à l'ampèremètre en remuant le câble", correct: true,
            pourquoi: "On prouve que la panne est réglée : courant stable même quand le câble bouge." },
          { texte: "Remettre le tiroir SIM et vérifier que le réseau fonctionne", correct: true,
            pourquoi: "Le tiroir a été retiré (règle n°3) : on le remet et on contrôle le réseau." },
          { texte: "Rappeler la garantie à vie de la pièce, hors casse et oxydation", correct: true,
            pourquoi: "Levier de vente et engagement : à dire clairement, avec ses exclusions." },
          { texte: "Lui proposer le paiement en 3X sans frais pour ce devis de 89 € (prix d'exemple)", correct: false,
            pourquoi: "Le paiement en 3X sans frais est possible dès 150 € : pas pour ce montant." },
          { texte: "Lui garantir que le téléphone est à nouveau étanche comme neuf", correct: false,
            pourquoi: "On ne promet pas l'étanchéité d'origine après une ouverture." }
        ],
        indices: [
          "Il y a 4 bonnes réponses.",
          "Regardez bien le montant du devis.",
          "Les deux pièges : le paiement en 3X et l'étanchéité."
        ],
        chiffre: 3,
        explication: "La restitution ferme la boucle : vérification après (règle n°1), preuve que la panne est réglée, garanties exactes, et pas de promesse qu'on ne peut pas tenir.",
        securite: "Règle n°1 : vérifier après la réparation.",
        vente: "Garantie à vie (hors casse et oxydation). Paiement en 3X sans frais seulement dès 150 €.",
        dossier: "Téléphone restitué, fonctions vérifiées avec la cliente.",
        aValider: "Prix de 89 € : exemple à remplacer par votre tarif."
      },

      {
        id: "cadenas",
        salle: "Le casier de restitution",
        icone: "🔐",
        type: "cadenas",
        recit: "Le téléphone réparé attend dans le casier de restitution. Le cadenas demande un code : les chiffres que vous avez gagnés, dans l'ordre des symboles gravés sur la porte.",
        question: "Entrez le code du cadenas.",
        ordre: ["enquete", "comptoir", "atelier", "identification", "restitution", "devis", "pieces"],
        indices: [
          "Chaque symbole correspond au chiffre gagné dans une salle (voir la barre des chiffres).",
          "Lisez les symboles de la porte de gauche à droite.",
          "Le premier chiffre est celui du banc de diagnostic 🔎."
        ],
        chiffre: null,
        explication: "Mission accomplie : identifier, diagnostiquer en entonnoir, choisir les pièces, vendre avec les bons leviers, réparer en sécurité, restituer.",
        securite: null, vente: null, dossier: null, aValider: null
      }
    ]
  },

  /* =================================================================
     MISSION 2 — iPhone 8 écran cassé (niveau découverte, 45 min)
     ================================================================= */
  {
    id: "8-ecran",
    titre: "L'écran en miettes",
    niveau: "Découverte",
    duree: 45,
    resume: "Un iPhone tombé ce matin : vitre fissurée, tache noire, tactile qui ne répond plus en bas. Attention au bouton home.",
    client: {
      nom: "M. Benali",
      arrivee: "M. Benali pose sur le comptoir un téléphone à l'écran étoilé.",
      phrase: "« Je l'ai fait tomber ce matin. Il y a une tache noire et le bas de l'écran ne répond plus. J'ai une réunion à 14 h… »"
    },
    epreuves: [

      {
        id: "comptoir",
        salle: "Le comptoir",
        icone: "🤝",
        type: "multi",
        recit: "Un écran cassé, c'est la réparation la plus courante. Raison de plus pour ne rien oublier.",
        client: "« Vous pouvez me le faire rapidement ? »",
        question: "Que faites-vous à l'accueil ? Cochez TOUT ce qu'il faut faire.",
        choix: [
          { texte: "Vérifier et noter les fonctions avec le client, Touch ID (bouton home) compris", correct: true,
            pourquoi: "Règle n°1. Sur ce modèle, Touch ID est à tester avant : s'il ne marchait déjà plus, il faut le noter et le dire." },
          { texte: "Proposer le diagnostic gratuit", correct: true,
            pourquoi: "Levier de vente : diagnostic gratuit (avec prévente)." },
          { texte: "Annoncer la réparation express en 30 min", correct: true,
            pourquoi: "Levier de vente adapté : il a une réunion à 14 h." },
          { texte: "Lui dire que, s'il le refait tomber, la garantie à vie le couvrira", correct: false,
            pourquoi: "Faux : la garantie à vie exclut la casse et l'oxydation." },
          { texte: "Tester Touch ID seulement après la réparation", correct: false,
            pourquoi: "Non : avant ET après. Sinon, impossible de savoir si un défaut existait déjà." }
        ],
        indices: [
          "Il y a 3 bonnes réponses.",
          "Le client a une réunion à 14 h : quel levier ?",
          "Les bonnes réponses : vérifier et noter (Touch ID compris), diagnostic gratuit, express 30 min."
        ],
        chiffre: 5,
        explication: "Vérifier avant (règle n°1), écouter le besoin du client (sa réunion) et y répondre avec le bon levier.",
        securite: "Règle n°1 : vérifier avant ET après, Touch ID compris.",
        vente: "Diagnostic gratuit (avec prévente), réparation express en 30 min.",
        dossier: "Prise en charge : fonctions notées, Touch ID fonctionne. Client pressé (réunion à 14 h).",
        aValider: "Express 30 min : vérifiez que le changement d'écran iPhone 8 fait partie des réparations éligibles."
      },

      {
        id: "identification",
        salle: "L'identification",
        icone: "📱",
        type: "qcm",
        recit: "Deux modèles se ressemblent comme deux gouttes d'eau. Un seul indice ne trompe pas.",
        constats: [
          "Bouton home rond sous l'écran",
          "Dos en verre, une seule caméra",
          "Écran d'environ 4,7 pouces, port Lightning",
          "En retirant le tiroir SIM, on lit gravé dans le logement : A1905"
        ],
        document: {
          titre: "Extrait du catalogue fournisseur — numéros de modèle",
          colonnes: ["Modèle", "Numéros de modèle"],
          lignes: tableauModeles(["iPhone 7", "iPhone 8", "iPhone SE (2e génération)", "iPhone XR"]),
          note: "⚠ Numéros à vérifier sur la page Apple « Identifier votre modèle d'iPhone »."
        },
        question: "Quel est le modèle de ce téléphone ?",
        choix: [
          { texte: "iPhone 8", correct: true, pourquoi: "A1905 figure sur la ligne de l'iPhone 8." },
          { texte: "iPhone SE (2e génération)", correct: false, pourquoi: "Il lui ressemble beaucoup, mais ses numéros sont A2275, A2296, A2298." },
          { texte: "iPhone 7", correct: false, pourquoi: "L'iPhone 7 a un dos en aluminium, pas en verre." },
          { texte: "iPhone XR", correct: false, pourquoi: "L'iPhone XR n'a pas de bouton home (Face ID)." }
        ],
        indices: [
          "L'aspect ne suffit pas : cherchez le numéro gravé dans le tableau.",
          "Deux modèles ont un bouton home et un dos en verre : seul le numéro les départage.",
          "A1905 figure sur la ligne de l'iPhone 8."
        ],
        chiffre: 8,
        explication: "L'iPhone 8 et l'iPhone SE (2e génération) se ressemblent beaucoup : le numéro de modèle tranche sans hésitation.",
        securite: "Règle n°3 : retirer le tiroir SIM.",
        vente: null,
        dossier: "Modèle : iPhone 8 (numéro A1905).",
        aValider: AVALIDER_MODELES
      },

      {
        id: "enquete",
        salle: "Le banc de diagnostic",
        icone: "🔎",
        type: "enquete",
        recit: "La vitre est cassée, c'est évident. Mais quoi d'autre ? Suivez l'entonnoir, sans sauter d'étape.",
        question: "Quelle réparation proposez-vous ?",
        tests: [
          { nom: "Écouter le client et observer le téléphone", entonnoir: 0,
            resultat: "Vitre fissurée en bas à gauche. Une tache noire s'étend sous la vitre. Pas de trace de liquide.",
            pourquoi: "Une tache noire sous la vitre : la dalle d'affichage (LCD) est touchée, pas seulement la vitre." },
          { nom: "Vérifier les fonctions avec le client", entonnoir: 1,
            resultat: "Tactile : ne répond plus dans le bas de l'écran. Touch ID : l'empreinte est reconnue. Son, micro, caméras, réseau, charge : OK.",
            pourquoi: "Touch ID fonctionne : le bouton home d'origine est en bon état, il faudra le garder." },
          { nom: "Câble et chargeur témoins", entonnoir: 2,
            resultat: "Charge normale. Rien à signaler côté charge.",
            pourquoi: "Pas indispensable ici, mais pas une faute : on confirme que la charge va bien." },
          { nom: "Mesurer à l'ampèremètre USB", entonnoir: 3,
            resultat: "Charge normale, courant stable.",
            mesure: { tension: 5.1, courbe: [[0, 0], [1, 0.4], [2, 0.92], [6, 0.95], [10, 0.93]], boucle: false, bruit: 0.02, note: "Mesure stable après le branchement" },
            pourquoi: "Pas indispensable pour un écran, mais la mesure confirme qu'il n'y a pas d'autre souci." },
          { nom: "Brancher un écran témoin (sans le coller)", entonnoir: 4,
            resultat: "Avec l'écran témoin : affichage parfait, tactile qui répond partout.",
            pourquoi: "La pièce témoin confirme : c'est l'écran, et seulement l'écran." },
          { nom: "Envoyer la carte mère en micro-soudure (puce tactile)", entonnoir: 5, piege: true,
            resultat: "Le chef d'atelier lève les yeux au ciel : « Un écran témoin, d'abord ! »",
            pourquoi: "On ne descend pas au fond de l'entonnoir sans être passé par les pièces témoins." }
        ],
        choix: [
          { texte: "Remplacer l'écran complet (vitre + LCD) et y transférer le bouton home d'origine", correct: true,
            pourquoi: "La dalle est touchée (tache noire) et le bouton home d'origine doit être gardé pour que Touch ID fonctionne." },
          { texte: "Remplacer seulement la vitre", correct: false,
            pourquoi: "La tache noire montre que la dalle LCD est touchée : la vitre seule ne suffit pas." },
          { texte: "Remplacer l'écran avec un bouton home neuf", correct: false,
            pourquoi: "Touch ID est associé à la carte mère : avec un bouton home neuf, il ne fonctionnera plus." },
          { texte: "Faire réparer la puce tactile en micro-soudure", correct: false,
            pourquoi: "L'écran témoin fonctionne parfaitement : la carte mère n'est pas en cause." }
        ],
        indices: [
          "Suivez l'entonnoir : observer, vérifier les fonctions… puis une pièce témoin.",
          "Que signifie une tache noire sous la vitre ?",
          "Touch ID fonctionne : quel bouton home faut-il garder ?"
        ],
        chiffre: 0,
        explication: "Tache noire = dalle touchée, donc écran complet. Touch ID est associé à la carte mère : on transfère le bouton home d'origine sur l'écran neuf.",
        securite: null,
        vente: "Diagnostic gratuit : le client sait exactement ce qui est remplacé et pourquoi.",
        dossier: "Diagnostic : écran complet à remplacer, transfert du bouton home d'origine (Touch ID OK à l'accueil).",
        aValider: null
      },

      {
        id: "pieces",
        salle: "Le magasin de pièces",
        icone: "🧰",
        type: "multi",
        recit: "Le bac est devant vous. Le bouton home, lui, ne vient pas du stock.",
        question: "Quelles pièces sortez-vous du stock ? Cochez TOUT ce qu'il faut.",
        choix: [
          { texte: "Écran complet — iPhone 8", correct: true,
            pourquoi: "La pièce du diagnostic, pour le modèle confirmé par le numéro A1905." },
          { texte: "Joint adhésif d'écran — iPhone 8", correct: true,
            pourquoi: "Pour refermer proprement après ouverture." },
          { texte: "Bouton home neuf", correct: false,
            pourquoi: "Touch ID ne fonctionnerait plus : on garde celui du client." },
          { texte: "Écran complet — iPhone 8 Plus", correct: false,
            pourquoi: "Ce n'est pas le même modèle : l'écran du 8 Plus est plus grand." },
          { texte: "Batterie — iPhone 8", correct: false,
            pourquoi: "Rien n'indique un problème de batterie." }
        ],
        indices: [
          "Il faut 2 pièces.",
          "Le bouton home du client est réutilisé.",
          "L'écran complet iPhone 8 et le joint adhésif d'écran iPhone 8."
        ],
        chiffre: 3,
        explication: "La pièce du diagnostic pour le bon modèle, le consommable de remontage, et rien d'autre : le bouton home d'origine est transféré.",
        securite: null,
        vente: null,
        dossier: "Pièces : écran complet iPhone 8 + joint adhésif. Bouton home d'origine conservé.",
        aValider: "Selon le fournisseur, certains écrans sont livrés avec des pièces pré-montées (caméra avant, haut-parleur…) : adaptez la liste à vos références."
      },

      {
        id: "devis",
        salle: "Le devis",
        icone: "💬",
        type: "associer",
        recit: "M. Benali a des questions. Pour chacune, le bon levier… et la réponse exacte, même quand c'est non.",
        question: "Associez chaque phrase du client au levier de vente concerné (un levier ne sert qu'une fois, un levier est en trop).",
        paires: [
          { gauche: "« Si je le refais tomber, c'est couvert ? »", droite: "Garantie à vie (hors casse et oxydation)",
            pourquoi: "Réponse honnête : non, la casse est exclue de la garantie à vie." },
          { gauche: "« Il me le faut avant 14 h. »", droite: "Réparation express en 30 min",
            pourquoi: "Il peut repartir avec son téléphone avant sa réunion." },
          { gauche: "« Toutes mes conversations sont dedans. »", droite: "Conservation des données",
            pourquoi: "La réparation se fait avec conservation des données." },
          { gauche: "« Vous me faites payer le diagnostic ? »", droite: "Diagnostic gratuit (avec prévente)",
            pourquoi: "Non, il est gratuit." },
          { gauche: "« L'écran fait 119 € (prix d'exemple) : je peux payer en 3 fois ? »", droite: "Paiement en 3X sans frais dès 150 €",
            pourquoi: "Réponse honnête : pas pour 119 €, le paiement en 3X sans frais est possible dès 150 €." }
        ],
        intrus: ["Batteries garanties 6 mois (pas à vie)"],
        indices: [
          "Deux réponses honnêtes sont des « non ».",
          "Le levier en trop concerne une pièce qu'on ne change pas ici.",
          "« Si je le refais tomber » = garantie à vie (hors casse et oxydation) ; « payer en 3 fois » = 3X dès 150 €."
        ],
        chiffre: 6,
        explication: "Un levier bien utilisé répond à la vraie question du client, y compris pour dire non : casse exclue de la garantie, 3X seulement dès 150 €.",
        securite: null,
        vente: "Garantie à vie (hors casse et oxydation), express 30 min, conservation des données, diagnostic gratuit, 3X dès 150 €.",
        dossier: "Devis accepté (119 €, prix d'exemple, payé en une fois). Exclusions de garantie expliquées.",
        aValider: "Prix de 119 € : exemple à remplacer par votre tarif."
      },

      {
        id: "atelier",
        salle: "L'atelier",
        icone: "🛡️",
        type: "ordre",
        recit: "Écran à changer, bouton home à transférer. Le chef d'atelier surveille les 4 règles.",
        question: "Remettez les étapes de la réparation dans le bon ordre.",
        etapes: [
          { texte: "Vérifier les fonctions avant la réparation, Touch ID compris", regle: 1 },
          { texte: "Éteindre le téléphone (si possible)", regle: 2 },
          { texte: "Retirer le tiroir SIM", regle: 3, interchangeableAvecPrecedente: true },
          { texte: "Retirer les 2 vis du bas et ouvrir l'écran à la chaleur" },
          { texte: "Débrancher la batterie", regle: 4 },
          { texte: "Débrancher et déposer l'écran cassé" },
          { texte: "Transférer le bouton home d'origine sur l'écran neuf" },
          { texte: "Brancher l'écran neuf, puis la batterie en dernier, et refermer" },
          { texte: "Vérifier les fonctions après la réparation, Touch ID et tactile sur tout l'écran", regle: 1 }
        ],
        indices: [
          "La règle n°1 ouvre et ferme la réparation.",
          "La batterie est débranchée avant les nappes de l'écran.",
          "Ordre du milieu : ouvrir, débrancher la batterie, déposer l'écran, transférer le bouton home, brancher l'écran neuf."
        ],
        chiffre: 1,
        explication: "Les 4 règles encadrent la réparation, et le bouton home d'origine passe sur l'écran neuf pour garder Touch ID.",
        securite: "Les 4 règles, dans l'ordre de la réparation.",
        vente: null,
        dossier: "Écran remplacé, bouton home d'origine transféré, 4 règles respectées.",
        aValider: "Séquence générale (voir aussi l'outil « Démontage dans l'ordre ») : adaptez le détail à votre support de cours."
      },

      {
        id: "restitution",
        salle: "La restitution",
        icone: "✅",
        type: "multi",
        recit: "13 h 40. M. Benali revient en courant. Pas de précipitation pour autant.",
        question: "Que faites-vous avant de lui rendre son téléphone ? Cochez TOUT ce qu'il faut faire.",
        choix: [
          { texte: "Vérifier toutes les fonctions notées à l'accueil, dont Touch ID et le tactile sur tout l'écran", correct: true,
            pourquoi: "Règle n°1 : vérifier après, en comparant avec la fiche de prise en charge." },
          { texte: "Remettre le tiroir SIM et vérifier que le réseau fonctionne", correct: true,
            pourquoi: "Le tiroir a été retiré (règle n°3) : on le remet et on contrôle." },
          { texte: "Rappeler la garantie à vie de l'écran, hors casse et oxydation", correct: true,
            pourquoi: "On redit clairement l'engagement et ses exclusions." },
          { texte: "Sauter les vérifications pour tenir les 30 minutes", correct: false,
            pourquoi: "Jamais : la vérification après fait partie de la réparation." },
          { texte: "Lui affirmer que l'affichage sera strictement identique à l'origine, True Tone compris", correct: false,
            pourquoi: "On ne promet pas ce qu'on ne maîtrise pas : True Tone peut ne plus être disponible après un changement d'écran." }
        ],
        indices: [
          "Il y a 3 bonnes réponses.",
          "Un piège concerne le temps, l'autre une promesse.",
          "Vérifier (Touch ID et tactile), remettre la SIM, rappeler la garantie hors casse."
        ],
        chiffre: 4,
        explication: "Même pressé, le client repart avec un téléphone vérifié et une garantie bien expliquée.",
        securite: "Règle n°1 : vérifier après la réparation.",
        vente: "Garantie à vie (hors casse et oxydation).",
        dossier: "Téléphone restitué à 13 h 45, fonctions vérifiées avec le client.",
        aValider: "True Tone : après changement d'écran, il disparaît sauf si l'on recopie les données de l'écran d'origine avec un programmateur. À confirmer selon votre matériel et votre fournisseur."
      },

      {
        id: "cadenas",
        salle: "Le casier de restitution",
        icone: "🔐",
        type: "cadenas",
        recit: "Le téléphone est dans le casier. Le cadenas attend les chiffres gagnés, dans l'ordre des symboles gravés sur la porte.",
        question: "Entrez le code du cadenas.",
        ordre: ["identification", "atelier", "comptoir", "devis", "enquete", "restitution", "pieces"],
        indices: [
          "Chaque symbole correspond au chiffre gagné dans une salle (voir la barre des chiffres).",
          "Lisez les symboles de la porte de gauche à droite.",
          "Le premier chiffre est celui de l'identification 📱."
        ],
        chiffre: null,
        explication: "Mission accomplie : écran remplacé, Touch ID conservé, client à l'heure à sa réunion.",
        securite: null, vente: null, dossier: null, aValider: null
      }
    ]
  },

  /* =================================================================
     MISSION 3 — iPhone 11 batterie gonflée (niveau expert, 60 min)
     ================================================================= */
  {
    id: "11-batterie",
    titre: "La batterie qui gonfle",
    niveau: "Expert",
    duree: 60,
    resume: "Un iPhone dont l'écran se soulève et qui s'éteint à 30 %. Sécurité d'abord : ici, certains réflexes sont dangereux.",
    client: {
      nom: "M. Durand",
      arrivee: "M. Durand tend son téléphone du bout des doigts. L'écran ne touche plus le cadre sur un côté.",
      phrase: "« L'écran se décolle tout seul, et il s'éteint à 30 %. Je l'ai laissé en charge toute la nuit pour voir… »"
    },
    epreuves: [

      {
        id: "comptoir",
        salle: "Le comptoir",
        icone: "🤝",
        type: "multi",
        recit: "Un écran qui se soulève sans choc : pensez batterie. Ici, certains gestes réflexes sont dangereux.",
        client: "« Vous pouvez le remettre en charge pendant qu'on parle ? Il est à 12 %. »",
        question: "Que faites-vous à l'accueil ? Cochez TOUT ce qu'il faut faire.",
        choix: [
          { texte: "Refuser de le mettre en charge et expliquer pourquoi", correct: true,
            pourquoi: "Une batterie qui gonfle ne se charge pas : risque d'emballement thermique (chauffe, fumée, feu)." },
          { texte: "Vérifier et noter les fonctions avec le client, sans appuyer sur l'écran", correct: true,
            pourquoi: "Règle n°1, adaptée : on vérifie tout ce qui peut l'être, sans pression sur une batterie gonflée." },
          { texte: "Proposer le diagnostic gratuit", correct: true,
            pourquoi: "Levier de vente : diagnostic gratuit (avec prévente)." },
          { texte: "Appuyer sur l'écran pour le remettre en place", correct: false,
            pourquoi: "Dangereux : on écrase une batterie gonflée." },
          { texte: "Laisser le téléphone sur l'étagère en attendant, au milieu des autres", correct: false,
            pourquoi: "Un téléphone à batterie gonflée se met à l'écart, sur une surface non inflammable, selon la procédure de l'atelier." }
        ],
        indices: [
          "Il y a 3 bonnes réponses.",
          "Deux réponses fausses mettent l'atelier en danger.",
          "Les bonnes réponses : refuser la charge, vérifier sans appuyer, diagnostic gratuit."
        ],
        chiffre: 9,
        explication: "Batterie gonflée = pas de charge, pas de pression, téléphone mis à l'écart. Puis on applique la méthode habituelle : vérifier, diagnostiquer.",
        securite: "Batterie gonflée : ne jamais charger, ne jamais appuyer, ne jamais percer.",
        vente: "Diagnostic gratuit (avec prévente).",
        dossier: "Prise en charge : batterie gonflée suspectée, téléphone NON chargé et mis à l'écart. Fonctions notées.",
        aValider: "Stockage d'une batterie gonflée (bac, sac ignifugé, surface non inflammable) : précisez la procédure de votre atelier."
      },

      {
        id: "identification",
        salle: "L'identification",
        icone: "📱",
        type: "qcm",
        recit: "Pour une batterie, le modèle exact est indispensable : les batteries ne sont pas interchangeables.",
        constats: [
          "Écran bord à bord avec encoche (Face ID), pas de bouton home",
          "Deux caméras dans un bloc carré au dos",
          "Contour en aluminium, bords arrondis",
          "En retirant le tiroir SIM, on lit gravé dans le logement : A2221"
        ],
        document: {
          titre: "Extrait du catalogue fournisseur — numéros de modèle",
          colonnes: ["Modèle", "Numéros de modèle"],
          lignes: tableauModeles(["iPhone XR", "iPhone 11", "iPhone 11 Pro", "iPhone 12"]),
          note: "⚠ Numéros à vérifier sur la page Apple « Identifier votre modèle d'iPhone »."
        },
        question: "Quel est le modèle de ce téléphone ?",
        choix: [
          { texte: "iPhone 11", correct: true, pourquoi: "Deux caméras, contour aluminium, et A2221 figure sur la ligne de l'iPhone 11." },
          { texte: "iPhone 11 Pro", correct: false, pourquoi: "L'iPhone 11 Pro a trois caméras et un contour en acier. Son numéro n'est pas A2221." },
          { texte: "iPhone XR", correct: false, pourquoi: "L'iPhone XR n'a qu'une seule caméra." },
          { texte: "iPhone 12", correct: false, pourquoi: "L'iPhone 12 a des bords plats. Son numéro n'est pas A2221." }
        ],
        indices: [
          "Comptez les caméras, puis cherchez le numéro gravé.",
          "Le 11 Pro a trois caméras.",
          "A2221 figure sur la ligne de l'iPhone 11."
        ],
        chiffre: 2,
        explication: "L'aspect oriente (nombre de caméras, bords), le numéro de modèle confirme.",
        securite: "Règle n°3 : retirer le tiroir SIM.",
        vente: null,
        dossier: "Modèle : iPhone 11 (numéro A2221).",
        aValider: AVALIDER_MODELES
      },

      {
        id: "enquete",
        salle: "Le banc de diagnostic",
        icone: "🔎",
        type: "enquete",
        recit: "L'entonnoir, toujours… mais avec une batterie gonflée, certains tests habituels deviennent dangereux. Réfléchissez avant de cliquer.",
        question: "Quelle est votre conclusion ?",
        tests: [
          { nom: "Écouter le client et observer le téléphone", entonnoir: 0,
            resultat: "L'écran se soulève sur le côté droit, d'environ 1 mm. Aucune trace de choc, pas de contact avec l'eau. Le client l'a laissé en charge toute la nuit.",
            pourquoi: "Un écran qui se soulève sans choc : signe classique d'une batterie qui gonfle." },
          { nom: "Vérifier les fonctions et l'état de la batterie dans les réglages", entonnoir: 1,
            resultat: "Le téléphone s'allume, tout fonctionne. Réglages > Batterie > État de la batterie : capacité maximale 74 %, remplacement recommandé.",
            pourquoi: "Batterie usée (capacité sous 80 %) et gonflée : tout converge." },
          { nom: "Câble et chargeur témoins (mettre en charge)", entonnoir: 2, piege: true,
            resultat: "STOP ! Le chef d'atelier débranche tout : « On ne met JAMAIS en charge une batterie gonflée. »",
            pourquoi: "Charger une batterie gonflée, c'est risquer l'emballement thermique." },
          { nom: "Mesurer à l'ampèremètre USB", entonnoir: 3, piege: true,
            resultat: "STOP ! Brancher l'ampèremètre, c'est mettre le téléphone en charge. Refusé.",
            pourquoi: "L'ampèremètre se branche entre le chargeur et le téléphone : c'est une charge. Interdit avec une batterie gonflée." },
          { nom: "Ouvrir avec précaution et tester avec une batterie témoin", entonnoir: 4,
            resultat: "Batterie nettement gonflée, aucune autre anomalie visible. Avec la batterie témoin : le téléphone démarre et ne s'éteint plus à 30 %.",
            pourquoi: "La pièce témoin confirme : c'est la batterie." },
          { nom: "Envoyer la carte mère en micro-soudure", entonnoir: 5, piege: true,
            resultat: "Le chef d'atelier soupire : « Une batterie gonflée, et vous pensez carte mère ? »",
            pourquoi: "La batterie témoin règle tout : inutile d'aller au fond de l'entonnoir." }
        ],
        choix: [
          { texte: "Batterie gonflée et usée : la remplacer, puis contrôler l'écran", correct: true,
            pourquoi: "Écran soulevé, capacité à 74 %, extinctions, et la batterie témoin règle le problème." },
          { texte: "L'écran est défectueux : le remplacer", correct: false,
            pourquoi: "L'écran se soulève parce que la batterie gonfle derrière : il est poussé, pas en panne." },
          { texte: "Faire plusieurs cycles de charge complets pour recalibrer la batterie", correct: false,
            pourquoi: "Dangereux : on ne charge pas une batterie gonflée." },
          { texte: "Faire une mise à jour du système", correct: false,
            pourquoi: "Une mise à jour ne dégonfle pas une batterie." }
        ],
        indices: [
          "Deux tests de l'entonnoir sont interdits ici : lesquels demandent de brancher le téléphone ?",
          "Un écran qui se soulève sans choc : qu'est-ce qui pousse derrière ?",
          "Regardez le résultat avec la batterie témoin."
        ],
        chiffre: 5,
        explication: "La méthode s'adapte à la sécurité : avec une batterie gonflée, on saute volontairement les tests qui chargent le téléphone. La batterie témoin confirme le diagnostic.",
        securite: "Batterie gonflée : pas de charge, donc pas de test au chargeur ni à l'ampèremètre.",
        vente: null,
        dossier: "Diagnostic : batterie gonflée et usée (74 %), confirmée avec une batterie témoin. Écran à contrôler après remontage.",
        aValider: "Libellés exacts de Réglages > Batterie > État de la batterie selon la version d'iOS. Seuil de 80 % : c'est le repère d'Apple pour une batterie usée, à confirmer pour votre support."
      },

      {
        id: "pieces",
        salle: "Le magasin de pièces",
        icone: "🧰",
        type: "multi",
        recit: "Une batterie, ça ne se pose pas avec du scotch. Préparez tout ce qu'il faut, pour le bon modèle.",
        question: "Quelles pièces sortez-vous du stock ? Cochez TOUT ce qu'il faut.",
        choix: [
          { texte: "Batterie — iPhone 11", correct: true,
            pourquoi: "La pièce du diagnostic, pour le modèle confirmé par le numéro A2221." },
          { texte: "Adhésifs de batterie (languettes) — iPhone 11", correct: true,
            pourquoi: "Pour fixer la batterie neuve comme à l'origine." },
          { texte: "Joint adhésif d'écran — iPhone 11", correct: true,
            pourquoi: "L'écran est ouvert pour accéder à la batterie : joint neuf au remontage." },
          { texte: "Batterie — iPhone 11 Pro", correct: false,
            pourquoi: "Ce n'est pas le même modèle : les batteries ne sont pas interchangeables." },
          { texte: "Écran — iPhone 11", correct: false,
            pourquoi: "Pas à ce stade : l'écran sera contrôlé après remontage. Si besoin, on refera un devis." },
          { texte: "Ruban adhésif pour maintenir la batterie", correct: false,
            pourquoi: "Ce n'est pas une fixation professionnelle : on utilise les adhésifs prévus." }
        ],
        indices: [
          "Il faut 3 pièces.",
          "Deux d'entre elles sont des adhésifs.",
          "Batterie iPhone 11, adhésifs de batterie iPhone 11, joint adhésif d'écran iPhone 11."
        ],
        chiffre: 7,
        explication: "La bonne batterie pour le bon modèle, avec ses adhésifs, et le joint d'écran pour refermer.",
        securite: null,
        vente: null,
        dossier: "Pièces : batterie iPhone 11 + adhésifs de batterie + joint adhésif d'écran.",
        aValider: "Selon le fournisseur, la batterie peut être livrée avec ses adhésifs : adaptez la liste à vos références."
      },

      {
        id: "atelier",
        salle: "L'atelier",
        icone: "🛡️",
        type: "ordre",
        recit: "Opération délicate : une batterie gonflée ne pardonne pas un geste brusque.",
        question: "Remettez les étapes de la réparation dans le bon ordre.",
        etapes: [
          { texte: "Vérifier les fonctions avant la réparation, sans appuyer sur l'écran", regle: 1 },
          { texte: "Éteindre le téléphone (si possible)", regle: 2 },
          { texte: "Retirer le tiroir SIM", regle: 3, interchangeableAvecPrecedente: true },
          { texte: "Retirer les 2 vis du bas et ouvrir l'écran à la chaleur, sans faire levier sur la batterie" },
          { texte: "Débrancher la batterie", regle: 4 },
          { texte: "Retirer la batterie gonflée avec ses languettes, sans la percer ni la plier" },
          { texte: "Mettre la batterie usagée à l'écart, dans le contenant de sécurité de l'atelier" },
          { texte: "Coller la batterie neuve, la rebrancher en dernier et refermer avec un joint neuf" },
          { texte: "Vérifier les fonctions après la réparation, et contrôler l'écran", regle: 1 }
        ],
        indices: [
          "La règle n°1 ouvre et ferme la réparation.",
          "La batterie gonflée est débranchée AVANT d'être retirée, et mise à l'écart tout de suite après.",
          "Ordre du milieu : ouvrir, débrancher, retirer sans percer, mettre à l'écart, coller la neuve."
        ],
        chiffre: 0,
        explication: "Les 4 règles s'appliquent toujours ; la batterie gonflée ajoute des précautions : pas de levier dessus, pas de perçage, mise à l'écart immédiate.",
        securite: "Les 4 règles, plus : ne jamais percer, plier ou écraser une batterie gonflée.",
        vente: null,
        dossier: "Batterie remplacée, ancienne batterie mise à l'écart. 4 règles respectées.",
        aValider: "Ouverture de l'iPhone 11 et outils de retrait de la batterie (languettes, solvant…) : adaptez à votre support et à la procédure de l'atelier."
      },

      {
        id: "devis",
        salle: "Le devis",
        icone: "💬",
        type: "associer",
        recit: "Pendant que la batterie neuve se met en place, M. Durand pose ses questions.",
        question: "Associez chaque phrase du client au bon levier (un levier ne sert qu'une fois, un levier est en trop… et c'est un piège).",
        paires: [
          { gauche: "« La batterie neuve, elle est garantie combien de temps ? »", droite: "Batteries garanties 6 mois (pas à vie)",
            pourquoi: "6 mois : les batteries ne sont pas garanties à vie." },
          { gauche: "« J'ai des notes vocales de mon père, je ne veux pas les perdre. »", droite: "Conservation des données",
            pourquoi: "La réparation se fait avec conservation des données." },
          { gauche: "« Je dois repartir dans une demi-heure. »", droite: "Réparation express en 30 min",
            pourquoi: "Réparation express en 30 min." },
          { gauche: "« Vous facturez le diagnostic ? »", droite: "Diagnostic gratuit (avec prévente)",
            pourquoi: "Non, il est gratuit." },
          { gauche: "« Si l'écran est abîmé, avec l'écran en plus on arrive à 189 € (prix d'exemple). Je peux étaler ? »", droite: "Paiement en 3X sans frais dès 150 €",
            pourquoi: "Oui : au-delà de 150 €, le paiement en 3X sans frais est possible." }
        ],
        intrus: ["Garantie à vie (hors casse et oxydation)"],
        indices: [
          "Le levier en trop est celui qu'on a envie de citer pour la batterie… à tort.",
          "189 € dépasse le seuil d'un des leviers.",
          "Batterie = 6 mois ; 189 € = 3X sans frais dès 150 €."
        ],
        chiffre: 8,
        explication: "Le piège classique : promettre la garantie à vie sur une batterie. C'est 6 mois. Le reste des leviers s'applique normalement.",
        securite: null,
        vente: "Batteries garanties 6 mois (pas à vie), conservation des données, express 30 min, diagnostic gratuit, 3X dès 150 €.",
        dossier: "Devis batterie accepté. Garantie batterie : 6 mois. Option écran (3X possible au-delà de 150 €) si l'écran est abîmé.",
        aValider: "Prix de 189 € : exemple à remplacer par votre tarif. Express 30 min : vérifiez l'éligibilité du changement de batterie iPhone 11."
      },

      {
        id: "restitution",
        salle: "La restitution",
        icone: "✅",
        type: "multi",
        recit: "Le téléphone est remonté. M. Durand attend au comptoir.",
        question: "Que faites-vous avant et pendant la restitution ? Cochez TOUT ce qu'il faut faire.",
        choix: [
          { texte: "Vérifier toutes les fonctions notées à l'accueil, et contrôler que l'écran est bien en place", correct: true,
            pourquoi: "Règle n°1 : vérifier après, en comparant avec la fiche de prise en charge." },
          { texte: "Remettre le tiroir SIM et vérifier que le réseau fonctionne", correct: true,
            pourquoi: "Le tiroir a été retiré (règle n°3) : on le remet et on contrôle." },
          { texte: "Prévenir qu'un message sur la batterie peut apparaître dans les réglages", correct: true,
            pourquoi: "Sur ce modèle, iOS peut afficher un message indiquant qu'il ne peut pas vérifier l'authenticité de la batterie. Mieux vaut l'annoncer que le laisser découvrir." },
          { texte: "Rappeler que la batterie est garantie 6 mois", correct: true,
            pourquoi: "Garantie exacte : 6 mois, pas à vie." },
          { texte: "Annoncer que la batterie est garantie à vie, comme les autres pièces", correct: false,
            pourquoi: "Faux : les batteries sont garanties 6 mois." },
          { texte: "Rendre la batterie gonflée au client pour qu'il la jette chez lui", correct: false,
            pourquoi: "Une batterie gonflée ne repart pas dans une poche ou une poubelle : elle suit la filière de recyclage de l'atelier." }
        ],
        indices: [
          "Il y a 4 bonnes réponses.",
          "Les deux pièges : une garantie et un déchet.",
          "Vérifier, remettre la SIM, prévenir du message batterie, garantie 6 mois."
        ],
        chiffre: 1,
        explication: "Restitution complète : vérification après, information honnête (message batterie, garantie 6 mois), et l'ancienne batterie reste à l'atelier pour le recyclage.",
        securite: "Règle n°1 : vérifier après. Batterie usagée : filière de recyclage.",
        vente: "Batteries garanties 6 mois (pas à vie).",
        dossier: "Téléphone restitué, client informé (message batterie possible, garantie 6 mois).",
        aValider: "Message batterie : sur iPhone XR, XS, 11 et suivants, iOS peut afficher « Message important concernant la batterie » après un remplacement hors réseau Apple. Libellé et modèles concernés à vérifier selon votre version d'iOS et vos pièces. Filière de recyclage : selon l'atelier."
      },

      {
        id: "cadenas",
        salle: "Le casier de restitution",
        icone: "🔐",
        type: "cadenas",
        recit: "Dernière porte. Les chiffres gagnés, dans l'ordre des symboles gravés.",
        question: "Entrez le code du cadenas.",
        ordre: ["devis", "atelier", "enquete", "restitution", "pieces", "comptoir", "identification"],
        indices: [
          "Chaque symbole correspond au chiffre gagné dans une salle (voir la barre des chiffres).",
          "Lisez les symboles de la porte de gauche à droite.",
          "Le premier chiffre est celui du devis 💬."
        ],
        chiffre: null,
        explication: "Mission accomplie : sécurité d'abord, diagnostic adapté, bonne garantie annoncée.",
        securite: null, vente: null, dossier: null, aValider: null
      }
    ]
  }
];
