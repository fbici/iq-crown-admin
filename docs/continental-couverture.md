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

La comparaison porte sur la liste TypeScript précédente, pas sur une lecture de la production. Le lot d’amorçage de la PR #5 est remplacé par un **brouillon non publiable**. Voir [l’état éditorial et le geste de prévisualisation](../content/continental/README.md). Chaque pays candidat a huit catégories proposées et une question de travail dans chacune. Le mode `apply` est bloqué tant que ce lot ne satisfait pas le niveau de contenu attendu et sa relecture. Le mode `audit` reste disponible en lecture seule depuis un poste ayant des Application Default Credentials (ADC) autorisées sur `iq-arena-b7804`.

## Notes pour le futur prompt Flutter (ne pas transmettre avant publication vérifiée)

> Dans `fbici/iq-crown`, prends en charge les nouveaux pays du Mode Continental à partir de `continental-audit.json.published.json`, uniquement s’il porte `status: verified`. Ce manifeste contient les pays, leurs codes ISO, les catégories exactes, les chemins vérifiés et les questions déjà publiées dans Firestore. Ne réimporte pas les questions et ne renomme aucun identifiant existant. Le référentiel admin est dans `src/data/continental-roster.json` de `fbici/iq-crown-admin` si tu as besoin de la liste complète.
>
> Vérifie notamment `ContinentalCountries`, `CountryModel`, `ContinentalProvider.selectCountryById`, la sélection des continents/pays et le chargement strict des questions par `category`. Vérifie si la catégorie affichée provient du modèle statique, de `country_categories` ou de `countries.categoryIds`, puis fais en sorte que chaque catégorie publiée `${countryId}_${theme}` ouvre bien les questions Firestore. Préserve les identifiants historiques, la progression et les entrées hors référentiel déjà jouables. Prévois un drapeau lisible et un repli par code, et ne suppose pas que chaque nouveau pays propose huit catégories ou quinze questions. Vérifie avec les règles Firestore réellement déployées ; ne les affaiblis pas pour contourner un refus d’accès. Teste un nouveau pays de chaque groupe concerné, un ancien pays, et les cas sans questions ou sans réseau. Tant que le manifeste vérifié n’est pas disponible, fais l’audit du code et teste avec des fixtures sans publication.
