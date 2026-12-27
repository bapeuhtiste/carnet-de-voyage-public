# Mapstep
## Mise en ligne
1. Crée un dépôt sur GitHub.
2. « Add file » > « Upload files » : glisse le contenu du dossier (tous les fichiers), puis « Commit ».
3. Settings > Pages > « Deploy from a branch », branche `main`, dossier `/ (root)`.
4. Ouvre `https://TON-PSEUDO.github.io/NOM-DU-DEPOT/`. Sur iPhone : Safari > Partager > Sur l’écran d’accueil.

## Tes voyages restent privés
Le site est public, mais il ne contient aucun voyage : ils sont enregistrés seulement sur l'appareil où tu les crées.
Pense à « Mes voyages > Sauvegarder », puis « Importer » pour les mettre sur un autre appareil.
N'ajoute pas de fichier de voyage dans ce dépôt : il serait publié avec le site.

## Test local
`python3 -m http.server`, puis http://localhost:8000

## Voyager à plusieurs
Crée une base Firebase Realtime Database, colle `firebase-regles.json` dans son onglet « Règles », puis mets son adresse dans `config.js`.

Pour les comptes : active « E-mail/Mot de passe » dans Firebase Authentication, puis mets la clé API web du projet dans `AUTH_KEY` et une adresse de contact dans `CONTACT`. Les voyages sont chiffrés avant l'envoi ; la clé du compte est dans la base, elle-même chiffrée. Ce qui l'ouvre est rangé dans Firebase Authentication (champ « displayName », à ne pas modifier) : la base seule ne permet pas de lire les voyages, mais la personne qui gère tout le projet Firebase pourrait réunir les deux.
Les voyages y sont chiffrés : la clé se trouve seulement dans le lien d’invitation et sur les appareils des membres.

## Licence
Code sous licence MIT (fichier `LICENSE`). Les bibliothèques du dossier `vendor` gardent leur propre licence, jointe à chacune.
