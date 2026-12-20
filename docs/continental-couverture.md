# Couverture du Mode Continental

Périmètre : 193 États membres de l’ONU et les deux États observateurs (Saint-Siège et Palestine). La liste ne supprime et ne requalifie aucune entrée du jeu existant. Taïwan et l’Antarctique sont conservés hors du décompte de ce référentiel. Références : [États membres](https://www.un.org/en/about-us/member-states), [États observateurs](https://www.un.org/en/about-us/non-member-states), [codification géographique M49](https://unstats.un.org/unsd/methodology/m49/). Le rattachement dans le jeu conserve ses groupes historiques, notamment Caraïbes en Amérique du Nord et Türkiye en Europe. Le référentiel d’interface n’est pas un indicateur de publication.

| Groupe du jeu | Absents de la configuration précédente |
| --- | ---: |
| Afrique | 0 |
| Asie | 27 |
| Europe | 24 |
| Amérique du Nord et Caraïbes | 8 |
| Amérique du Sud | 0 |
| Océanie | 4 |
| Total | 63 |

La comparaison porte sur la liste TypeScript précédente, pas sur une lecture de la production. Les 63 lots proposés comportent chacun un pays, une catégorie `culture` et une ou deux questions d’amorçage (120 questions). Ce ne sont pas huit catégories ni des parties complètes de 15 questions par pays. Relire le contenu avant mise en ligne et prévoir son enrichissement éditorial. Pour les cas particuliers, les questions portent sur des faits géographiques ou culturels plutôt que sur des capitales contestées ou ambiguës.

## Prévisualisation et publication

```sh
npm ci
node --test scripts/continental-plan.test.mjs
node scripts/publish-continental.mjs baseline continental-local.json
```

Le mode `baseline` ne contacte pas Firebase. Pour publier, utiliser un poste autorisé à lire et créer des documents dans `iq-arena-b7804`, avec Application Default Credentials déjà configurées (par exemple via `gcloud auth application-default login`, avec un compte habilité). `firebase login` seul ne fournit pas ces ADC. Ne pas copier de secrets dans le dépôt. Les rapports sont des fichiers locaux à ne pas versionner.

```sh
node scripts/publish-continental.mjs audit continental-audit.json
# Examiner les absents, les identifiants multiples, les cas non résolus et chaque question.
node scripts/publish-continental.mjs apply continental-audit.json iq-arena-b7804
```

L’audit lit `countries` et projette uniquement `countryId` dans `questions`. Il distingue les pays déjà référencés sans questions, les absents sans contenu préparé, et les entrées hors périmètre. Il ne tente pas de réaffecter les identifiants existants. Pour éviter une duplication, l’application refuse les identités non résolues, incohérentes ou multiples ; compléter les alias après vérification, plutôt que supprimer des entrées existantes. Faire l’import pendant une fenêtre sans autre import concurrent de pays ou questions continentales. L’application refait l’audit, compare le rapport et utilise des créations atomiques à identifiants déterministes (`countries`, `country_categories`, `questions`), sans mise à jour ni suppression des documents existants. En cas de doute après une interruption, relancer d’abord l’audit dans un nouveau fichier. Le manifeste `continental-audit.json.published.json` ne fait foi pour le mobile que si `status` vaut `verified`. Le déploiement Hosting reste séparé de cette publication.

## Prompt à copier dans la session Flutter

> Dans `fbici/iq-crown`, prends en charge les nouveaux pays du Mode Continental à partir de `continental-audit.json.published.json`, uniquement s’il porte `status: verified`. Ce manifeste contient les pays, leurs codes ISO, les catégories exactes, les chemins vérifiés et les questions déjà publiées dans Firestore. Ne réimporte pas les questions et ne renomme aucun identifiant existant. Le référentiel admin est dans `src/data/continental-roster.json` de `fbici/iq-crown-admin` si tu as besoin de la liste complète.
>
> Vérifie notamment `ContinentalCountries`, `CountryModel`, `ContinentalProvider.selectCountryById`, la sélection des continents/pays et le chargement strict des questions par `category`. Vérifie si la catégorie affichée provient du modèle statique, de `country_categories` ou de `countries.categoryIds`, puis fais en sorte que la catégorie `${countryId}_culture` ouvre bien les questions Firestore. Préserve les identifiants historiques, la progression et les entrées hors référentiel déjà jouables. Prévois un drapeau lisible et un repli par code, et ne suppose pas que chaque nouveau pays propose huit catégories ou quinze questions. Vérifie avec les règles Firestore réellement déployées ; ne les affaiblis pas pour contourner un refus d’accès. Teste un nouveau pays de chaque groupe concerné, un ancien pays, et les cas sans questions ou sans réseau. Tant que le manifeste vérifié n’est pas disponible, fais l’audit du code et teste avec des fixtures sans publication.
