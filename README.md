# Outils de formation — réparation smartphone

Outils HTML interactifs en français pour la formation des techniciens.
Aucune installation, aucune connexion Internet nécessaire : ouvrez `index.html` dans un navigateur
(double-clic), en salle sur le vidéoprojecteur ou sur téléphone.

## Outils

| Outil | Dossier | État |
|---|---|---|
| Simulateur ampèremètre USB | `ampermetre/` | ✅ Disponible |
| Démontage dans l'ordre | `demontage/` | ✅ Disponible |
| Bonne ou mauvaise soudure | `soudure/` | ✅ Disponible |
| Quiz buzzer en équipes | `buzzer/` | ✅ Disponible |
| Escape game de fin de formation | — | à venir |
| Carte des vis par modèle | `vis/` | ✅ Disponible (exemple fictif, en attente des relevés) |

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
soudure/
  cas.js              ➜ LES SOUDURES ET LES FICHES DÉFAUT : seul fichier à modifier pour le contenu
  dessins.js          dessins SVG des soudures (aucune photo)
  index.html, app.js, soudure.css
buzzer/
  questions.js        ➜ LES QUESTIONS DU QUIZ : seul fichier à modifier pour le contenu
  index.html, app.js, buzzer.css
vis/
  modeles.js          ➜ LES MODÈLES, PHOTOS ET VIS : seul fichier à modifier pour le contenu
  index.html, app.js, vis.css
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
- Glisser-déposer à la souris ou au doigt (poignée ⠿), ou flèches ▲ ▼.
- Les 4 règles de sécurité font partie de chaque séquence (badge 🛡️ en correction).
- Niveau Expert : des **intrus** (mauvaises pratiques) à écarter avec ✖.
- Points au prorata des étapes bien placées ; séquence parfaite = bonus de rapidité + combo.
- Mode correction (votre ordre / bon ordre, explications, sécurité, levier de vente)
  et « Voir toutes les fiches » pour le formateur.

### Modifier une séquence

Ouvrez `demontage/sequences.js` : les étapes s'écrivent **dans le bon ordre**, le jeu les
mélange. `interchangeableAvecPrecedente: true` accepte deux étapes dans un sens ou dans
l'autre (ex. éteindre / retirer la SIM). `regle: 1..4` relie l'étape à une règle de sécurité.

### ⚠ Précision technique

L'ordre exact dépend du modèle précis. Les séquences restent au niveau des grandes étapes,
et tout point incertain est marqué `aValider` (affiché avec ⚠ dans les fiches formateur).

## Bonne ou mauvaise soudure

- 3 niveaux (Débutant, Confirmé, Expert) + parcours complet, 25 soudures dessinées
  (vues de dessus au microscope, vues en coupe, pattes de circuit, composant traversant).
- Deux temps : 👍 bonne / 👎 mauvaise (touches B / M), puis le défaut parmi 3 ou 4 choix (A–D).
- 50 points pour le verdict, 50 pour le défaut ; réponse parfaite = bonus de rapidité + combo.
- 10 défauts : soudure froide, pont, manque, excès, composant décalé, composant dressé,
  pastille arrachée, billes d'étain, surchauffe, patte soulevée.
- Après chaque réponse, l'image affiche des repères (cercles) sur ce qu'il fallait voir.
- Pause (P) : le chrono s'arrête et la soudure est floutée.
- Mode correction, « Voir toutes les fiches » et **📖 Catalogue des défauts** (une fiche par
  défaut avec un exemple, à projeter avant de jouer).

### Modifier une soudure ou un défaut

Ouvrez `soudure/cas.js` : `DEFAUTS` contient les fiches (signes, causes, risque, remède),
`CAS` les soudures à juger. Chaque cas choisit une vue et un dessin (paramètres décrits en tête
de `dessins.js`), le bon défaut et les leurres proposés.

### ⚠ Précision technique

Les dessins sont des schémas qui exagèrent les défauts pour qu'on les voie en salle. L'aspect
réel dépend de l'alliage (le sans plomb est plus mat), de l'éclairage et du grossissement.
Tout point incertain est marqué `aValider` et s'affiche avec ⚠ dans les fiches.

## Quiz buzzer en équipes

- 2 à 6 équipes (nom modifiable, une couleur et une touche de buzzer chacune).
- 3 manches : Échauffement (100 pts), Confirmé (200 pts), Expert (300 pts) ; 50 questions
  sur 6 thèmes (sécurité, leviers de vente, entonnoir, ampèremètre, démontage, soudure).
- Déroulé : temps de lecture (buzzers fermés), puis la première équipe qui buzze répond à l'oral
  et le formateur valide. Mauvaise réponse ou temps écoulé : l'équipe est bloquée, rebond pour
  les autres. QCM, vrai ou faux, et questions ouvertes jugées par le formateur.
- Pénalité facultative (−50 % des points), bonus de série (+50 à partir de 3 bonnes réponses
  d'affilée), ajustement manuel des scores entre les manches.
- Classement entre les manches, podium, statistiques par équipe, mode correction (qui a buzzé,
  quelle réponse) et fiches formateur filtrables et imprimables.
- Touches formateur : 1–4 réponse annoncée (Vrai = 1, Faux = 2), O / X question ouverte,
  R révéler, Entrée ouvrir les buzzers / question suivante, P pause.

### Buzzer en salle

Tout fonctionne sur **un seul appareil**, sans Internet : touches du clavier (clavier sans fil
ou pavé USB posé entre les équipes), gros boutons à l'écran (écran tactile, tablette), ou
formateur qui clique sur l'équipe la plus rapide. Des buzzers sur le téléphone de chaque équipe
demanderaient un serveur : ce n'est pas prévu ici.

### Modifier une question

Ouvrez `buzzer/questions.js` : chaque question indique sa manche (`niveau`), son thème, son type
(`qcm`, `vraifaux`, `ouverte`), les réponses et l'explication. Les réponses des QCM sont mélangées
à chaque partie.

### ⚠ Précision technique

Les questions reprennent le contenu des outils 1 à 3 et de `shared/contenu.js`. Les points
incertains (13 questions) sont marqués `aValider` et s'affichent avec ⚠ dans la correction et
dans les fiches (filtre « ⚠ À valider »).

## Carte des vis par modèle

- **🗺️ Mémo d'atelier** : choisir le modèle, puis la vue (plaque, bas du téléphone…). Chaque vis
  est une pastille numérotée sur la photo ; même couleur = vis identiques et interchangeables.
  Toucher une vis affiche sa fiche : longueur, empreinte, tête, ce qu'il y a dessous, conseil.
  La vis la plus longue de chaque vue porte un **!** rouge (alerte « vis longue »).
- **Entraînement** en 3 niveaux + parcours complet :
  1. *Où va cette vis ?* : une vis est montrée, toucher un trou où elle va.
  2. *Quelle vis va ici ?* : un trou clignote, choisir la bonne vis parmi 4 (touches 1–4).
  3. *Remontage complet* : remettre toutes les vis d'une vue depuis le bac.
  Une vis trop longue mise dans un trou plus court compte comme **💥 dégât**. Chrono, combo,
  record par modèle, pause (P), mode correction.
- **✏️ Relever un modèle** (formateur) : charger une photo par vue, cliquer sur chaque vis et
  remplir sa fiche (la vis suivante reprend la longueur et l'empreinte de la précédente). Le
  brouillon est gardé sur l'appareil et utilisable tout de suite. « Télécharger modeles.js »
  produit le fichier complet, photos intégrées, à mettre à la place de `vis/modeles.js`.
- **📋 Fiches à imprimer** : la carte et le tableau des vis de chaque modèle.

### ⚠ Précision technique

Le seul modèle livré est un **exemple fictif** (bandeau rayé sur chaque écran) : il ne sert qu'à
montrer l'outil. Les vrais modèles doivent venir de relevés d'atelier (photos + longueurs au pied
à coulisse). Une longueur non mesurée peut rester vide : elle s'affiche « longueur ? ».
