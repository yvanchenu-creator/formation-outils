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
| Escape game de fin de formation | `escape/` | ✅ Disponible |
| Carte des vis par modèle | — | à venir |

## Diffuser aux stagiaires (sans compte)

Le site est publié avec GitHub Pages : https://yvanchenu-creator.github.io/formation-outils/

- `stagiaires/index.html` : page pour les stagiaires avec l'ampèremètre, le démontage et l'escape game,
  un QR code par outil (cliquer pour l'afficher en grand au vidéoprojecteur) et un QR unique pour la page.
  Lien à donner : https://yvanchenu-creator.github.io/formation-outils/stagiaires/
- Les QR codes sont des images fixes dans `stagiaires/qr/`. Si l'adresse du site change, il faut les refaire.
- Activer Pages : dépôt GitHub → Settings → Pages → Source « Deploy from a branch », branche `main`,
  dossier `/ (root)` → Save. Le site est à jour une à deux minutes après chaque fusion dans `main`.
- Attention : le site est public. Les fiches formateur (solutions, code du cadenas de l'escape game)
  sont accessibles à qui ouvre l'outil.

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
escape/
  missions.js         ➜ LES MISSIONS ET LES SALLES : seul fichier à modifier pour le contenu
  index.html, app.js, escape.css (réutilise l'ampèremètre de ampermetre/)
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

## Escape game de fin de formation

- 3 missions, un téléphone client chacune : **iPhone XR qui ne charge plus** (standard, 60 min),
  **iPhone 8 écran cassé** (découverte, 45 min), **iPhone 11 batterie gonflée** (expert, 60 min).
- 8 salles par mission : le comptoir, l'identification du modèle, le banc de diagnostic
  (enquête en entonnoir), le magasin de pièces, le devis (leviers de vente), l'atelier
  (4 règles de sécurité), la restitution, puis le cadenas final.
- Chaque salle réussie donne un chiffre ; le cadenas s'ouvre avec ces chiffres, dans l'ordre des
  symboles gravés sur la porte.
- Chrono global (durée de la mission, 30 à 90 min, ou sans chrono). Erreur : −30 s et −20 pts.
  Indice (3 par salle, avec confirmation) : −1 min et −15 pts. Bonus de 10 pts par minute restante.
  Temps écoulé : on peut finir, sans bonus. Pause (P).
- Banc de diagnostic : l'équipe lance les tests qu'elle veut (résultats, mesure à l'ampèremètre
  animée). Sauter une étape de l'entonnoir ou lancer un test interdit (micro-soudure trop tôt,
  mise en charge d'une batterie gonflée) compte comme une erreur.
- Dossier de réparation qui se remplit au fil des salles, mode correction (erreurs de l'équipe,
  solution, sécurité, levier de vente) et fiches formateur imprimables avec le code du cadenas.
- Plusieurs équipes en parallèle : chacune sur son téléphone ou ordinateur (nom d'équipe), ou toute
  la salle ensemble sur le vidéoprojecteur.
- Clavier : 1–9 choisir, Entrée valider / salle suivante, I indice, P pause.

### Modifier une mission

Ouvrez `escape/missions.js` : le format de chaque type de salle (`qcm`, `multi`, `ordre`,
`associer`, `enquete`, `cadenas`) est décrit en tête du fichier. Les salles s'enchaînent dans
l'ordre du tableau, le chiffre de chaque salle se change avec `chiffre`, l'ordre du code avec
`ordre` dans la salle cadenas. Les points et pénalités sont dans `ESCAPE_REGLAGES`.

### ⚠ Précision technique

Les **prix** (89 €, 119 €, 189 €) sont des exemples à remplacer par votre grille. Les numéros de
modèle Apple, l'éligibilité à l'express 30 min, les valeurs de courant et quelques libellés iOS sont
marqués `aValider` et s'affichent avec ⚠ dans la correction et les fiches.
