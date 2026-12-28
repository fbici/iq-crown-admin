# Ajouts continentaux — lot d’import additions uniquement

Ce dossier contient les seules questions, fiches et catégories destinées à être importées dans Firestore. Un fichier = un pays : `content/continental/additions/<countryId>.json`.

Aucun fichier de ce dossier n’est publié tant que les contrôles n’ont pas passé et que l’approbation n’a pas été donnée. Les brouillons de `drafts/` et `complements/` ne sont **pas** lus par l’import.

## Format

```json
{
  "countryId": "algeria",
  "continentId": "africa",
  "status": "draft",
  "questions": [
    {
      "category": "algeria_culture",
      "text": "…?",
      "options": ["…", "…", "…", "…"],
      "correctIndex": 0,
      "explanation": "…",
      "difficulty": 2,
      "timeLimitSeconds": 30,
      "source": "https://…"
    }
  ]
}
```

- `status` : `fiche` (pays nouveau sans question), `draft` (lot partiel), `ready` (toutes les catégories du fichier atteignent 30).
- `category` : doit figurer dans la liste jouable du pays (voir `src/data/continental-mobile-categories.json`, copie de `ContinentalCategories.categoriesByCountry` du jeu).
- `options` : exactement 4 valeurs distinctes, y compris après normalisation ; une seule bonne réponse via `correctIndex` (0-3).
- `difficulty` : 1, 2 ou 3. `timeLimitSeconds` : 10 à 120 (30 par défaut).
- `source` : URL HTTP(S) consultée qui confirme précisément le fait demandé. Une question sans source consultée n’est pas une question vérifiée.
- `explication` : une phrase qui rappelle le fait et la réponse.
- Énoncés distincts : deux formulations du même fait ne comptent pas pour deux questions. Les doublons exacts sont détectés par script, les reformulations et ambiguïtés par relecture.

## Pays nouveaux

Le fichier doit contenir en plus `country` et `categories` (8 entrées) :

```json
{
  "countryId": "iceland",
  "continentId": "europe",
  "status": "fiche",
  "country": {
    "id": "iceland", "name": "Islande", "countryCode": "IS", "continentId": "europe",
    "capital": "Reykjavik", "enabled": true, "flagEmoji": "🇮🇸", "color": 4280191205,
    "categoryIds": ["iceland_histoire", "…"]
  },
  "categories": [
    { "id": "iceland_histoire", "name": "Histoire", "description": "Histoire · Islande",
      "color": 4280191205, "icon": "", "order": 0, "enabled": true, "countryIds": ["iceland"] }
  ],
  "questions": []
}
```

- `id` et `countryCode` doivent correspondre à `src/data/continental-roster.json` ; `flagEmoji` est dérivé du code ISO ; pas de `questionCount` (recalculé).
- Un thème local prime sur une catégorie générique quand il est plus pertinent (ex. `iceland_volcans` plutôt qu’un `nature` vague), à condition de rester explicite pour le joueur.
- **Publication atomique** : un pays nouveau n’entre dans le lot que si ses 8 catégories atteignent 30 questions chacune (`status: "ready"`). Sinon il est listé comme *différé* dans le rapport de simulation et n’est jamais écrit dans Firestore. `status: "ready"` sans catégories complètes, ou l’inverse, fait échouer la validation.
- Le jeu mobile ignore encore ces pays : voir la section « Dépendances Flutter » du rapport de revue.

## Contrôles

```powershell
# 1. Validation hors ligne (plafonds, doublons, sources, identifiants)
node scripts/continental-check.mjs "C:\Users\HP\Downloads\continental_questions_2026-12-26.json"

# 2. Simulation : rapport + lot, aucune écriture Firestore
node scripts/publish-continental.mjs simulate continental-import-rapport.json "C:\Users\HP\Downloads\continental_questions_2026-12-26.json"

# 3. Tests
node --test scripts/
```

`apply` n’est exécutable qu’après simulation, avec le rapport et la confirmation du projet cible ; il n’a pas été exécuté en production pendant la préparation. Voir `content/continental/README.md`.
