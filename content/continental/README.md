# Brouillon éditorial des nouveaux pays du Mode Continental

Référence : `fbici/iq-crown`, commit `800a977dad1b172c8a0abf4026be72d497ac5a1e`, `lib/data/continental/questions/`. Comptage du code local (pas de Firestore) : 132 dossiers, 1 057 fichiers ; 131 pays ont 8 catégories, un en a 9. Les catégories ont entre 10 et 12 questions (441 fichiers à 10, 391 à 11, 225 à 12). Les thèmes sont adaptés aux pays : par exemple, le Bénin a les thèmes Vodoun et Dahomey, et pas une grille rigide commune à tous.

Objectif initial : 8 catégories par nouveau pays, au moins 30 questions distinctes par catégorie et des niveaux variés. Avec 63 candidats, cela représente **504 catégories et au moins 15 120 questions**. Les fiches TSV structurent une première question par catégorie (**504 brouillons, 14 616 questions encore à rédiger**). Ces fiches n’ont pas fait l’objet d’une vérification documentaire question par question et ne sont pas prêtes à publier. Les catégories communes couvrent histoire, culture, gastronomie, sport, personnalités, musique, nature et géographie. Revoir le choix des thèmes localement si une catégorie propre à un pays est plus pertinente.

Pour enrichir la banque, rédiger des questions réellement différentes (pas d’inversion ou reformulation du même fait), avec quatre choix plausibles et une seule bonne réponse. Ajouter l’explication, la difficulté 1–3 et une référence vérifiable pour chaque fait ; faire une relecture séparée des faits et des distracteurs. Traiter de façon explicite les questions de terminologie et les dates susceptibles d’avoir plusieurs interprétations. Éviter d’utiliser une qualification géographique ou politique débattue comme seule réponse correcte. Les données se basent sur les pays absents de la configuration précédente ; l’audit live décidera lesquels sont réellement absents de Firestore.

Les questions à importer vivent dans `additions/` (voir `additions/README.md` pour le format, la publication atomique et les contrôles). `drafts/`, `complements/` et `fiches.tsv` sont des brouillons éditoriaux : **jamais lus par l’import**.

```powershell
node scripts/publish-continental.mjs baseline continental-local.json
```

Le rapport expose la banque, les catégories et les déficits par catégorie sans lire ni écrire Firestore. Une fois les questions rédigées et relues, la publication se fait **par pays, de façon atomique** : chaque lot de 240+ questions dépasse la limite d’un seul batch Firestore, avec reprise sur interruption et manifeste vérifié (checksum du lot). Le mode `apply` exige le rapport de simulation, le projet cible exact `iq-arena-b7804`, refuse l’émulateur, et vérifie que chaque catégorie d’un pays nouveau atteint bien 30 questions avant écriture — un pays non complet est **différé**, jamais publié à moitié. Ne pas transmettre de manifeste au mobile avant vérification de production.

## Workflow complet (PowerShell)

```powershell
# 1. Validation hors ligne : plafonds, doublons, sources, statuts, pays différés
node scripts/continental-check.mjs "C:\Users\HP\Downloads\continental_questions_2026-12-26.json"

# 2. Tests (25)
node --test scripts/

# 3. Audit Firestore en lecture seule (ADC requis) — état AVANT
node scripts/publish-continental.mjs bank-audit continental-audit-banque.json

# 4. Rapprochement sans écriture (propositions uniquement)
node scripts/continental-reconcile.mjs continental-audit-banque.json continental-audit-rapprochement.json

# 5. Simulation : rapport + lot, aucune écriture (à relancer après suppression d un ancien rapport)
node scripts/publish-continental.mjs simulate continental-import-rapport.json "C:\Users\HP\Downloads\continental_questions_2026-12-26.json"

# 6. Publication — UNIQUEMENT après approbation, pas en production sans validation
node scripts/publish-continental.mjs apply continental-import-rapport.json iq-arena-b7804 "C:\Users\HP\Downloads\continental_questions_2026-12-26.json"

# 7. Audit APRÈS + comparaison chiffrée avant/après
node scripts/publish-continental.mjs bank-audit continental-audit-apres.json
node scripts/publish-continental.mjs compare continental-audit-banque.json continental-audit-apres.json continental-compare.json
```

Les rapports `continental-audit*.json`, `continental-import*.json` et le lot `.batch.json` sont privés et gitignorés. `apply` n’a pas été exécuté pendant la préparation. Voir aussi `RAPPROCHEMENT.md` (écarts déclaré / mobile / questions, 8 correspondances proposées, 46 cas à trancher).

## Vérifier les anciennes catégories en production

```powershell
node scripts/publish-continental.mjs bank-audit continental-audit-banque.json
```

Cette commande en lecture seule nécessite des ADC autorisées. Elle compte les documents réels de `questions` par pays et catégorie, y compris les catégories déclarées mais vides. Elle distingue le nombre de documents du nombre de questions structurellement valides aux textes distincts après normalisation. Elle ne détecte pas toutes les reformulations ni les erreurs factuelles. Le rapport ne contient pas les textes et n’utilise aucun compteur d’interface. Côté Flutter, le commit inspecté mélange les réponses de la catégorie et prend **15** questions, pas 12 ; l’objectif produit pour la prochaine passe mobile est **12 questions tirées sans remise parmi au moins 30**.

## Préparer le rapprochement sans accès Firebase

```powershell
node scripts/continental-reconcile.mjs continental-audit-banque.json continental-audit-rapprochement.json
```

Utiliser le rapport complet. `matches` propose les variantes orthographiques et les alias de pays explicitement connus, seulement entre une catégorie déclarée vide et une catégorie non déclarée avec des questions valides. `review` isole les cas non résolus, sans fusionner des thèmes seulement proches. `editorial` donne les besoins des catégories déclarées et déjà alimentées, hors rapprochements. Aucun changement n’est appliqué : confirmer les identifiants attendus par le mobile et la progression avant toute migration. Le rapport d’audit reçu indique un déficit brut de 21 251 avant rapprochement. Le résultat consolidé et les décisions attendues sont dans `RAPPROCHEMENT.md`.

## Dépendances Flutter (hors périmètre de ce dépôt)

Le dépôt `fbici/iq-crown` (lecture seule pendant cette préparation) doit être mis à jour **avant** toute publication des 63 pays nouveaux, faute de quoi leurs questions resteront invisibles :

1. Ajouter chaque pays nouveau dans les **deux** listes de `lib/models/country_model.dart` : `ContinentalCategories.categoriesByCountry` (liste jouable, lue par `continental_quiz_screen.dart:535`) **et** `ContinentalCountries.allCountries` (source de l’import Firestore). Les deux listes divergent déjà pour 13 pays existants — voir `RAPPROCHEMENT.md`.
2. Charger les questions du pays au démarrage : `firestore_question_repository.dart` lit Firestore ; l’objectif produit est **12 questions tirées sans remise parmi ≥ 30**, alors que le commit inspecté prend `loadQuestions(limit: 15)` et mélange les réponses de la catégorie.
3. Aucun champ `mode` ni `status` n’est lu côté jeu : le mode est implicite (`continentId` + `countryId`).

## Champs des documents `categories`

Les documents `categories` écrits par `apply` portent les champs de fiche (`icon`, `order`, `enabled`, `countryIds`, `questionCount`) et **pas** `iconCodePoint` / `isLocked`. C’est toléré : le jeu mobile ne lit pas Firestore `categories`, l’admin Flutter retombe sur l’icône par défaut `0xe065`, et l’admin React n’affiche pas les icônes. Aligner ces champs reste possible lors d’une migration dédiée, sans bloquer la publication des questions.
