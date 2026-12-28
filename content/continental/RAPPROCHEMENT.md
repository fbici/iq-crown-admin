# Rapprochement des catégories continentales — déclaré, mobile, questions

Document de revue. **Aucune écriture n’a été appliquée** : tout ce qui suit est une proposition à confirmer avant toute migration Firestore. Les rapports bruts (`continental-audit-banque.json`, `continental-audit-rapprochement.json`) restent privés et non versionnés ; ce document ne contient que des identifiants et des comptes, jamais de textes de questions.

## Méthode et sources

Quatre ensembles de catégories sont comparés, tous à 1 056 entrées :

| Ensemble | Source | Rôle |
|---|---|---|
| **A — jouable** | `ContinentalCategories.categoriesByCountry` (`country_model.dart:83`), copie `src/data/continental-mobile-categories.json` | Ce que le joueur voit : l’écran de quiz lit cette liste (`continental_quiz_screen.dart:535`) |
| **B — mobile pays** | `ContinentalCountries.allCountries[].categoryIds` (`country_model.dart:1436`), copie `src/data/continental-mobile-countries.json` | Sert de source au script d’import Firestore du dépôt Flutter |
| **D — déclaré** | Firestore `countries.categoryIds` (audit `bank-audit`) | Ce que l’admin et les audits considèrent comme existant |
| **Q — questions** | Firestore `questions` (comptées après normalisation, textes distincts) | 11 329 questions distinctes valides, 1 054 catégories peuplées |

Reproduction :

```powershell
node scripts/publish-continental.mjs bank-audit continental-audit-banque.json
node scripts/continental-reconcile.mjs continental-audit-banque.json continental-audit-rapprochement.json
```

Les listes A et B sont hardcodées côté Flutter (dépôt `fbici/iq-crown`, commit `800a977d`) et ne sont **pas** modifiées ici ; le dépôt Flutter n’a pas été touché.

## Écarts entre les trois listes

| Comparaison | Écarts | Portée |
|---|---|---|
| A ↔ B (interne au mobile) | 21 × 2 = 42 catégories | **13 pays** : algeria, burkina_faso, cameroon, ethiopia, ghana, guinea, ivory_coast, mali, niger, south_africa, tanzania, togo, uganda |
| B ↔ D (mobile vs Firestore) | 9 × 2 = 18 catégories | uniquement `dr_congo` ↔ `congo_kinshasa` (8) et `uruguay_littérature` ↔ `uruguay_litterature` (1) |
| A ↔ D (jouable vs déclaré) | 30 × 2 = 60 catégories |union des deux écarts ci-dessus |

Les deux listes mobiles A et B divergent elles-mêmes : par exemple l’Algérie joue `algeria_geographie` et `algeria_guerre` (A) alors que B (et Firestore) déclare `algeria_berbere` et `algeria_sahara`. Le joueur suit A ; l’import Firestore suit B. **Il faut trancher quelle liste fait foi pour les 13 pays concernés.**

Côté Firestore, la correspondance B ↔ D est nette : les seuls écarts sont l’alias de pays `dr_congo` (Firestore, vide) contre `congo_kinshasa` (mobile, peuplé) et la faute d’orthographe `littérature` (Firestore) contre `litterature` (mobile). Les questions existent déjà sous les identifiants du mobile : **les corrections portent uniquement sur les documents `countries`, pas sur les questions.**

## Les 8 correspondances proposées (`matches`)

| Catégorie déclarée (vide, 0 question) | Catégorie peuplée (questions valides) | Déficit si confirmé | Type |
|---|---|---|---|
| `dr_congo_culture` | `congo_kinshasa_culture` (10) | 20 | alias pays |
| `dr_congo_gastronomie` | `congo_kinshasa_gastronomie` (10) | 20 | alias pays |
| `dr_congo_histoire` | `congo_kinshasa_histoire` (12) | 18 | alias pays |
| `dr_congo_musique` | `congo_kinshasa_musique` (10) | 20 | alias pays |
| `dr_congo_nature` | `congo_kinshasa_nature` (10) | 20 | alias pays |
| `dr_congo_personnalites` | `congo_kinshasa_personnalites` (11) | 19 | alias pays |
| `dr_congo_sport` | `congo_kinshasa_sport` (10) | 20 | alias pays |
| `uruguay_littérature` | `uruguay_litterature` (11) | 19 | orthographe |

Déficit brut avant rapprochement : **21 251** ; sauvegarde si les 8 correspondances sont confirmées : **240** (8 catégories rendues complètes) ; besoin éditorial sur les 1 024 catégories déclarées et déjà alimentées : **19 724**. `dr_congo_rumba` (vide) et `congo_kinshasa_minerais` (10 questions) **ne sont pas appariés : ce sont deux thèmes distincts, ne pas les fusionner.**

## Cas non résolus (`review` : 46 entrées sur 16 pays)

| Pays | Déclarées vides | Peuplées mais non déclarées |
|---|---|---|
| algeria | berbere, sahara | geographie (12), guerre (12) |
| burkina_faso | artisanat, fespaco | film (12), langues (12) |
| cameroon | langues | sport (12) |
| congo_kinshasa | — | minerais (10) |
| dr_congo | rumba | — |
| ethiopia | musique | geographie (12) |
| ghana | forts | sport (12) |
| guinea | fouta_djalon | langues (12) |
| guinea_bissau | — | iles (10) |
| ivory_coast | abidjan | sport (12) |
| mali | sahel, tombouctou | langues (12), mande (12) |
| niger | hausа, personnalites, sahara, sport, uranium | langues (12), nature (9) |
| south_africa | football, nature | geographie (10), sport (10) |
| tanzania | kilimanjaro, wildlife | geographie (10), zanzibar (10) |
| togo | artisanat, vodoun | langues (12), nature (12) |
| uganda | gorilles | geographie (12) |

Cas particuliers :

- **`guinea_bissau_iles`** : 10 questions, ni déclarée ni jouable — catégorie orpheline, ni dans A ni dans D.
- **`niger`** : cinq déclarées vides, dont `niger_sport` et `niger_personnalites` qui sont **jouables et à zéro question** — les ajouts préparés dans `content/continental/additions/` les couvrent (30 chacune). `niger_tuareg` est jouable, non déclarée et vide : 30 questions à écrire ou catégorie à retirer du mobile. `niger_hausa`, `niger_sahara`, `niger_uranium` sont déclarées mais non jouables.
- **83 questions `congo_kinshasa` n’ont aucun document pays** (Firestore ne connaît que `dr_congo`) : c’est exactement le contrepoids des 83 questions de ce pays dans `withoutCountryDocument`.

## Impact joueur — le fond

| Situation | Nombre | Détail |
|---|---|---|
| Jouable sans aucune question | **3** | `niger_sport`, `niger_personnalites` (comblés par les ajouts préparés), `niger_tuareg` (reste) |
| Peuplé mais jamais joué | **1** | `guinea_bissau_iles` (10 questions) |
| Déclaré mais jamais joué | **30** | vus dans l’admin, absents du mobile (dont les 8 `dr_congo`/`uruguay` ci-dessus) |
| Joué mais non déclaré | **30** | joués réellement, absents de `countries.categoryIds` : les audits sous-estiment leur progression |

## Décisions requises avant toute migration

1. Confirmer l’alias **`dr_congo` → `congo_kinshasa`** dans Firestore (les deux listes mobiles utilisent déjà `congo_kinshasa`), ou aligner le mobile sur `dr_congo` — décision à prendre côté Flutter, hors périmètre de ce dépôt.
2. Corriger **`uruguay_littérature` → `uruguay_litterature`** dans le document pays `uruguay`.
3. Statuer sur **`guinea_bissau_iles`** (déclarer + rendre jouable, ou retirer les questions).
4. Trancher les **21 écarts A ↔ B** pour les 13 pays : quelle liste mobile sera la référence de l’import Firestore.
5. Écrire **`niger_tuareg`** (30 questions) ou la retirer de la liste jouable.
6. Après confirmation : régénérer l’audit (`bank-audit`), puis `compare` avant/après pour mesurer l’écart résiduel.

## État des ajouts préparés (ce dépôt)

- `content/continental/additions/` : 280 questions vérifiées en ligne, 14 catégories portées à 30 (11 pays existants), 63 fiches de pays nouveaux (0 question, différées : 15 120 questions encore à écrire).
- Contrôles : `node scripts/continental-check.mjs <export>` puis `node scripts/publish-continental.mjs simulate …` — voir `content/continental/README.md`.
- `apply` n’a pas été exécuté : rien n’est publié en production pendant la préparation.
