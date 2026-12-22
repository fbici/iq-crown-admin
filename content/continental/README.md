# Brouillon éditorial des nouveaux pays du Mode Continental

Référence : `fbici/iq-crown`, commit `800a977dad1b172c8a0abf4026be72d497ac5a1e`, `lib/data/continental/questions/`. Comptage du code local (pas de Firestore) : 132 dossiers, 1 057 fichiers ; 131 pays ont 8 catégories, un en a 9. Les catégories ont entre 10 et 12 questions (441 fichiers à 10, 391 à 11, 225 à 12). Les thèmes sont adaptés aux pays : par exemple, le Bénin a les thèmes Vodoun et Dahomey, et pas une grille rigide commune à tous.

Objectif initial : 8 catégories par nouveau pays, au moins 30 questions distinctes par catégorie et des niveaux variés. Avec 63 candidats, cela représente **504 catégories et au moins 15 120 questions**. Les fiches TSV structurent une première question par catégorie (**504 brouillons, 14 616 questions encore à rédiger**). Ces fiches n’ont pas fait l’objet d’une vérification documentaire question par question et ne sont pas prêtes à publier. Les catégories communes couvrent histoire, culture, gastronomie, sport, personnalités, musique, nature et géographie. Revoir le choix des thèmes localement si une catégorie propre à un pays est plus pertinente.

Pour enrichir la banque, rédiger des questions réellement différentes (pas d’inversion ou reformulation du même fait), avec quatre choix plausibles et une seule bonne réponse. Ajouter l’explication, la difficulté 1–3 et une référence vérifiable pour chaque fait ; faire une relecture séparée des faits et des distracteurs. Traiter de façon explicite les questions de terminologie et les dates susceptibles d’avoir plusieurs interprétations. Éviter d’utiliser une qualification géographique ou politique débattue comme seule réponse correcte. Les données se basent sur les pays absents de la configuration précédente ; l’audit live décidera lesquels sont réellement absents de Firestore.

```sh
node scripts/publish-continental.mjs baseline continental-local.json
```

Le rapport expose la banque, les catégories et les déficits par catégorie sans lire ni écrire Firestore. Une fois les questions rédigées et relues, prévoir une publication atomique **par pays**, chaque lot de 240+ questions dépassant collectivement la limite d’un seul batch Firestore, avec reprise sur interruption et manifeste vérifié. L’ancien mode `apply` est volontairement bloqué pour empêcher le déploiement du brouillon. Ne pas transmettre de manifeste au mobile avant vérification de production.

## Vérifier les anciennes catégories en production

```sh
node scripts/publish-continental.mjs bank-audit continental-audit-banque.json
```

Cette commande en lecture seule nécessite des ADC autorisées. Elle compte les documents réels de `questions` par pays et catégorie, y compris les catégories déclarées mais vides. Elle distingue le nombre de documents du nombre de questions structurellement valides aux textes distincts après normalisation. Elle ne détecte pas toutes les reformulations ni les erreurs factuelles. Le rapport ne contient pas les textes et n’utilise aucun compteur d’interface. Côté Flutter, le commit inspecté mélange les réponses de la catégorie et prend **15** questions, pas 12 ; l’objectif produit pour la prochaine passe mobile est **12 questions tirées sans remise parmi au moins 30**.

## Préparer le rapprochement sans accès Firebase

```sh
node scripts/continental-reconcile.mjs continental-audit-banque.json continental-audit-rapprochement.json
```

Utiliser le rapport complet. `matches` propose les variantes orthographiques et les alias de pays explicitement connus, seulement entre une catégorie déclarée vide et une catégorie non déclarée avec des questions valides. `review` isole les cas non résolus, sans fusionner des thèmes seulement proches. `editorial` donne les besoins des catégories déclarées et déjà alimentées, hors rapprochements. Aucun changement n’est appliqué : confirmer les identifiants attendus par le mobile et la progression avant toute migration. Le rapport d’audit reçu indique un déficit brut de 21 251 avant rapprochement.
