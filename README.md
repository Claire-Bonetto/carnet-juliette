# Carnet de Juliette

Une petite app web pour aider Juliette à trier ses tâches au haras, en peu de mots.

- **Ma journée** : déposer une tâche dès qu'elle y pense, les urgences, 3 tâches maximum pour aujourd'hui, le reste plus tard. Chaque tâche a un tag Terrain, Bureau ou Perso.
- **Mails** : coller les mails reçus (école, chorale, mairie…). La page repère les dates et la phrase qui va avec, puis demande « Ajouter à l'agenda ? ». Oui : la tâche passe dans Perso avec sa date. Non : elle est oubliée.
- **Pourquoi je le fais** : un mantra du jour et les objectifs long terme.

Tout tourne dans le navigateur : pas de serveur, pas de compte. Les tâches sont gardées dans le navigateur de Juliette (sur un autre téléphone, elle repart de zéro).

## Mettre en ligne avec GitHub Pages

1. Dans le dépôt : **Settings → Pages**.
2. Source : **Deploy from a branch**, branche `main`, dossier `/ (root)`, puis **Save**.
3. Après une minute, l'adresse s'affiche en haut de la page (du type `https://<compte>.github.io/carnet-juliette/`). C'est le lien à donner à Juliette.

Sur son téléphone, elle peut l'ajouter à l'écran d'accueil (menu de partage → « Sur l'écran d'accueil »).

## Fichiers

- `index.html` : la structure de la page
- `style.css` : les couleurs et la mise en page (clair et sombre)
- `app.js` : les règles de tri, les tags, la lecture des mails

## À faire

- Remplacer les objectifs et mantras d'exemple par ceux de Juliette (en haut de `app.js` : `GOALS` et `MANTRAS`).
