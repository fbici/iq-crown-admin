# Déploiement du back-office

Depuis un environnement déjà autorisé dans Firebase, fournir la configuration Web de production par variables d’environnement ou dans `.env.production.local` (non versionné ; voir `.env.example`). Garder la suppression définitive désactivée jusqu’à la validation de son [contrat serveur](contrat-admin-suppression.md).

Avec Firebase CLI installé et authentifié sur le projet cible, exécuter `npm ci` puis `npm run deploy`. Ce script vérifie la configuration du build et sa concordance avec `.firebaserc`, recompile et déploie **uniquement Hosting**. Ne pas utiliser `deploy:only` pour un build non vérifié : ce raccourci publie directement le contenu de `dist`. Les règles et Functions ne sont pas déployées.

Après publication : ouvrir la connexion, se connecter avec un compte admin de test, ouvrir le tableau de bord et recharger une route interne ; vérifier aussi la navigation sur mobile et les thèmes clair/sombre. En cas de régression, restaurer la version Hosting précédente depuis l’historique des releases Firebase.
