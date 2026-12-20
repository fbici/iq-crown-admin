# Suppression définitive d’un joueur — contrat de transition

Le back-office est prêt à utiliser `POST adminDeleteUser` dans `us-central1` sur le projet Firebase de sa session, avec un jeton Firebase Auth en `Authorization: Bearer` et un corps JSON `{ "uid": "…" }`. Il n’affiche un succès que si le serveur renvoie un statut 2xx et `{ "ok": true }`. Il n’effectue pas de suppression Firestore en repli et ne duplique pas le journal serveur.

| Acteur | Suppression définitive |
|---|---|
| Non connecté / compte joueur | Refus serveur |
| Admin sans `manage_users: true` | Refus serveur, sauf rôle `super_admin` |
| Admin avec `manage_users: true` ou `super_admin` | Autorisé pour un joueur cible valide, jamais pour son propre compte |

## À implémenter dans `fbici/iq-crown` avant activation

- Accepter POST et les requêtes préliminaires CORS nécessaires. Vérifier le jeton, charger la fiche admin et appliquer la matrice côté serveur. Ne pas traiter la condition d’affichage du bouton comme une autorisation.
- Valider le corps et la cible. Réserver la gestion des comptes administrateurs au processus dédié ; refuser une fiche admin comme cible de ce service de suppression de joueurs.
- Renvoyer `401` en l’absence de session valide, `403` pour un droit insuffisant, `400` pour une cible invalide, et `{ "ok": true }` uniquement après une purge confirmée. Prévoir une reprise sûre après une suppression partielle, sans exposer les détails internes au navigateur. Journaliser l’acteur, la cible et le résultat côté serveur.
- Tester en émulateur ou préproduction avec des données synthétiques : accès par rôle, propre compte et cible admin, échec partiel, réussite et requête répétée. Vérifier Auth, données du joueur, classements, sous-collections et médias selon la politique de purge.

`VITE_ENABLE_ADMIN_USER_DELETION` reste désactivé par défaut. Ne l’activer pour un build qu’après déploiement et validation du serveur correspondant, d’abord en préproduction. Cette étape ne modifie ni les règles Firebase ni le fonctionnement du jeu mobile.
