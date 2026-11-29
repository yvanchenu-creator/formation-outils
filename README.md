# Outils de formation — réparation smartphone

Outils HTML interactifs en français pour la formation des techniciens.
Aucune installation, aucune connexion Internet nécessaire : ouvrez `index.html` dans un navigateur
(double-clic), en salle sur le vidéoprojecteur ou sur téléphone.

## Outils

| Outil | Dossier | État |
|---|---|---|
| Simulateur ampèremètre USB | `ampermetre/` | ✅ Disponible |
| Démontage dans l'ordre | `demontage/` | ✅ Disponible |
| Bonne ou mauvaise soudure | — | à venir |
| Quiz buzzer en équipes | — | à venir |
| Escape game de fin de formation | — | à venir |
| Carte des vis par modèle | — | à venir |

## Organisation

```
index.html            page d'accueil listant les outils
shared/style.css      style commun à tous les outils (couleurs dans :root)
shared/contenu.js     4 règles de sécurité, leviers de vente, étapes de l'entonnoir
shared/commun.js      chrono, sons, plein écran, mode projection
ampermetre/
  scenarios.js        ➜ LES QUESTIONS : seul fichier à modifier pour le contenu
  index.html, app.js, amperemetre-appareil.js, ampermetre.css
demontage/
  sequences.js        ➜ LES SÉQUENCES : seul fichier à modifier pour le contenu
  index.html, app.js, demontage.css
```

## Simulateur ampèremètre USB

- 3 niveaux (Débutant, Confirmé, Expert) + parcours complet, 17 cas.
- Chrono par question (désactivable), bonus de rapidité, combo, étoiles, record par niveau.
- Bouton Pause (touche P) pour discuter en groupe.
- Mode correction en fin de partie, et « Voir toutes les fiches » pour le formateur.
- Clavier : 1–4 ou A–D pour répondre, Entrée pour continuer, flèches en correction.
- 🖥️ mode projection (textes plus grands), ⛶ plein écran, 🔊 son.

### Modifier une question

Ouvrez `ampermetre/scenarios.js` : chaque cas est décrit en clair (client, constats,
courbe de courant, question, 4 réponses avec explication). La courbe est une liste de
points `[seconde, ampères]` ; l'appareil relie les points.

### ⚠ Précision technique

Les valeurs de courant sont **indicatives** : elles dépendent du modèle, de la batterie,
du chargeur et de l'ampèremètre. Chaque point incertain est marqué `aValider` dans
`scenarios.js` et s'affiche avec ⚠ dans les fiches formateur. Remplacez-les par vos relevés d'atelier.

## Démontage dans l'ordre

- 3 niveaux (Débutant, Confirmé, Expert) + parcours complet, 9 séquences
  (iPhone 8, iPhone 11, Samsung Galaxy S, Samsung Galaxy A).
- 3 modes de jeu :
  - **👆 Touchez dans l'ordre** (par défaut, le plus simple) : on touche l'étape qui vient
    ensuite. Retour immédiat, série 🔥, et après 2 erreurs la bonne carte clignote. Chaque carte
    porte une lettre : en salle, le groupe annonce la lettre et le formateur la tape au clavier.
  - **👣 Pas à pas** : choisir la bonne étape parmi 3 cartes, 3 vies par séquence.
  - **🧩 Remettre dans l'ordre** : glisser-déposer (souris ou doigt) puis valider, 3 indices par partie.
- **👥 Duel en 2 équipes** (A et B jouent à tour de rôle), confettis sur les séquences parfaites.
- Les 4 règles de sécurité font partie de chaque séquence (badge 🛡️).
- Niveau Expert : des **intrus** (mauvaises pratiques) se cachent parmi les étapes.
- Mode correction (bon ordre, vos erreurs, explications, sécurité, levier de vente)
  et « Voir toutes les fiches » pour le formateur.

### Modifier une séquence

Ouvrez `demontage/sequences.js` : les étapes s'écrivent **dans le bon ordre**, le jeu les
mélange. `interchangeableAvecPrecedente: true` accepte deux étapes dans un sens ou dans
l'autre (ex. éteindre / retirer la SIM). `regle: 1..4` relie l'étape à une règle de sécurité.

### ⚠ Précision technique

L'ordre exact dépend du modèle précis. Les séquences restent au niveau des grandes étapes,
et tout point incertain est marqué `aValider` (affiché avec ⚠ dans les fiches formateur).
