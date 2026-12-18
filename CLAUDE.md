# IQ Crown — Projet Complet

## Résumé

**IQ Crown** est un jeu mobile de quiz/trivia multi-mode développé en Flutter. Le projet comprend :

1. **Le jeu** (`C:\Users\HP\AndroidStudioProjects\iq_arena`) — l'app mobile jouable
2. **Le back-office admin React** (`C:\Users\HP\AndroidStudioProjects\iq_arena_admin_web`) — projet actif, React + Vite + Firebase
3. **Le back-office admin Flutter** (`C:\Users\HP\AndroidStudioProjects\iq_arena_admin`) — **DÉPRÉCIÉ**, à supprimer

Les deux apps admin pointent vers le **même projet Firebase** : `iq-arena-b7804`

---

## Projet Firebase

| Info | Valeur |
|---|---|
| Project ID | `iq-arena-b7804` |
| Auth Domain | `iq-arena-b7804.firebaseapp.com` |
| Storage Bucket | `iq-arena-b7804.firebasestorage.app` |
| Messaging Sender | `503709796263` |

---

## Collections Firestore

### Collections qui existent et contiennent des données

| Collection | Nombre docs | Description |
|---|---|---|
| `admins` | 1+ | Comptes admin (doc ID = UID Firebase Auth) |
| `questions` | ~11 747 | Questions du quiz (tous modes confondus) |
| `categories` | ~20 | Catégories standard (football, cinéma, etc.) |
| `events` | 1+ | Événements en cours |
| `announcements` | 1+ | Annonces |
| `game_config` | 1 (doc `current`) | Config: maintenance, versions, features |
| `leaderboards/global/users` | variable | Classement global par XP |
| `users` | 0 (vide) | **Le jeu n'écrit pas encore ici** — à corriger côté jeu |
| `continents` | 7 | Métadonnées des continents |
| `countries` | ~100 | Métadonnées des pays avec categoryIds |
| `versions` | 3 | Versions par plateforme (android, ios, windows) |

### Structure des documents

#### `admins/{uid}`
```json
{
  "name": "Super Admin",
  "email": "souleymansalaou5@gmail.com",
  "role": "super_admin",
  "permissions": { "manage_users": true, "manage_content": true, ... },
  "created_at": Timestamp,
  "last_login_at": Timestamp
}
```

#### `questions/{id}`
```json
{
  "id": "question_id",
  "text": "Quelle est la capitale de la France ?",
  "options": ["Paris", "Lyon", "Marseille", "Toulouse"],
  "correctIndex": 0,
  "category": "geographie",
  "difficulty": 2,
  "timeLimitSeconds": 30,
  "explanation": "Paris est la capitale...",
  "continentId": "europe",        // UNIQUEMENT pour les questions continentales
  "countryId": "france",          // UNIQUEMENT pour les questions continentales
  "createdAt": Timestamp,
  "updatedAt": Timestamp
}
```

**Pas de champ `mode`** — le mode est implicite :
- Questions avec `continentId` + `countryId` → Mode Continental
- Questions sans → Mode Standard (Quiz / Millionnaire / Défi du jour)

**Pas de champ `status`** dans les données réelles du jeu.

**Pas de champ `isDeleted`** — le jeu ne fait pas de soft delete.

#### `categories/{id}`
```json
{
  "id": "football",
  "name": "Football",
  "description": "...",
  "iconCodePoint": 59550,
  "color": 7549764,
  "questionCount": 42,
  "isLocked": false,
  "createdAt": Timestamp,
  "updatedAt": Timestamp
}
```

#### `game_config/current`
```json
{
  "maintenance": false,
  "adsEnabled": true,
  "quizEnabled": true,
  "millionaireEnabled": true,
  "dailyChallengeEnabled": true,
  "dailyRewardXp": 50,
  "dailyRewardCoins": 100,
  "minimumVersion": "1.0.0",
  "latestVersion": "1.0.0",
  "forceUpdate": false,
  "createdAt": Timestamp,
  "updatedAt": Timestamp
}
```

#### `users/{uid}` — **VIDE** — le jeu doit y écrire
```json
{
  "id": "uid_firebase",
  "username": "Joueur1",
  "email": "joueur@email.com",
  "totalXp": 12500,
  "coins": 3400,
  "gamesPlayed": 42,
  "gamesWon": 28,
  "bestScore": 950,
  "averageAccuracy": 0.75,
  "averageResponseTime": 18,
  "level": 63,
  "league": "gold",
  "status": "active",
  "createdAt": Timestamp,
  "lastActiveAt": Timestamp,
  "updatedAt": Timestamp
}
```

Le `level` et `league` sont calculés :
- `level = (totalXp / 200).floor() + 1`
- `league` = bronze(0) / silver(500) / gold(2000) / platinum(5000) / diamond(10000) / legend(25000)

#### `leaderboards/global/users/{uid}`
```json
{
  "uid": "...",
  "username": "...",
  "level": 63,
  "league": "gold",
  "totalXp": 12500,
  "coins": 3400,
  "bestScore": 950,
  "gamesPlayed": 42,
  "gamesWon": 28,
  "averageAccuracy": 0.75,
  "updatedAt": Timestamp
}
```

---

## Firestore Rules (à publier)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /admins/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow update: if request.auth != null && request.auth.uid == uid;
    }
    match /users/{uid} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == uid;
    }
    match /questions/{qid} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    match /categories/{cid} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    match /events/{eid} { allow read: if request.auth != null; allow write: if request.auth != null && exists(/databases/$(database)/documents/admins/$(request.auth.uid)); }
    match /announcements/{aid} { allow read: if request.auth != null; allow write: if request.auth != null && exists(/databases/$(database)/documents/admins/$(request.auth.uid)); }
    match /game_config/{cid} { allow read: if request.auth != null; allow write: if request.auth != null && exists(/databases/$(database)/documents/admins/$(request.auth.uid)); }
    match /versions/{platform} { allow read: if request.auth != null; allow write: if request.auth != null && exists(/databases/$(database)/documents/admins/$(request.auth.uid)); }
    match /leaderboards/{lid} {
      allow read: if request.auth != null;
      match /users/{uid} { allow read: if request.auth != null; allow write: if request.auth != null && request.auth.uid == uid; }
    }
    match /game_sessions/{sid} { allow read: if request.auth != null; allow create: if request.auth != null; }
  }
}
```

---

## Le Jeu IQ Crown (`C:\Users\HP\AndroidStudioProjects\iq_arena`)

### 4 Modes de jeu

| Mode | Filtre questions | Provider |
|---|---|---|
| Quick Quiz | `category` | `QuizProvider` |
| Millionaire | `difficulty` (5 easy + 5 medium + 5 hard) | `MillionaireProvider` |
| Défi du jour | Random avec seed date | `DailyChallengeProvider` |
| Continental | `continentId` → `countryId` → `category` | `ContinentalProvider` |

### Hiérarchie Continental
```
Continent (7: africa, asia, europe, north_america, south_america, oceania, antarctica)
  └── Country (~100 pays)
        └── ContinentalCategory (histoire, culture, gastronomie, sport, etc.)
              └── Question (category = "{country}_{topic}", continentId, countryId)
```

### Fichiers clés du jeu

| Fichier | Rôle |
|---|---|
| `lib/models/user_model.dart` | UserModel avec computed level/league |
| `lib/models/question_model.dart` | QuestionModel avec continentId/countryId optionnels |
| `lib/repositories/user_repository.dart` | SharedPreferences (local source of truth) |
| `lib/repositories/firebase/firestore_user_repository.dart` | Sync Firestore users/{uid} |
| `lib/repositories/firebase/leaderboard_repository.dart` | Sync leaderboards/global/users/{uid} |
| `lib/repositories/firebase/firestore_question_repository.dart` | Read questions |
| `lib/features/auth/providers/firebase_auth_provider.dart` | Auth + sync user |
| `lib/features/auth/providers/user_provider.dart` | Local user + updateAfterGame |

### Faille critique identifiée

`UserProvider.updateAfterGame()` écrit UNIQUEMENT dans SharedPreferences. Il n'appelle PAS `syncUserToFirestore()` ni `updateLeaderboardEntry()` après chaque partie. Les données Firestore restent stale.

**Fix appliqué** : `user_provider.dart` modifié pour appeler `syncUserToFirestore()` et `updateLeaderboardEntry()` après chaque partie.

---

## Back-office Admin Flutter (`C:\Users\HP\AndroidStudioProjects\iq_arena_admin`)

### Pages construites

| Page | Route | Status |
|---|---|---|
| Login | `/login` | Premium |
| Splash | `/` | Premium (logo animé) |
| Dashboard | `/dashboard` | Sidebar + header + KPI + graphiques |
| Users | `/users` | Liste + détail profil + actions admin |
| Questions | `/questions` | Liste + filtres hiérarchiques + CRUD |
| Question Detail | `/questions/:id` | Vue détaillée + actions |
| Categories | `/categories` | 2 onglets (Standard/Continental) + CRUD |

### Design System Admin

| Composant | Fichier |
|---|---|
| `AdminStatCard` | `lib/widgets/admin_stat_card.dart` |
| `AdminButton` | `lib/widgets/admin_button.dart` |
| `AdminChartCard` | `lib/widgets/admin_chart_card.dart` |
| `AdminSectionTitle` | `lib/widgets/admin_section_title.dart` |
| `AdminSearchField` | `lib/widgets/admin_search_field.dart` |
| `AdminSidebar` | `lib/widgets/admin_sidebar.dart` |
| `AdminHeader` | `lib/widgets/admin_header.dart` |
| `AdminEmptyState` | `lib/widgets/admin_empty_state.dart` |
| `AdminLoading` | `lib/widgets/admin_loading.dart` |
| `AnimatedCard` | `lib/widgets/animated_card.dart` |
| `UserAvatar` | `lib/widgets/user_avatar.dart` |
| `UserStatusBadge` | `lib/widgets/user_status_badge.dart` |
| `AdminConfirmDialog` | `lib/widgets/admin_confirm_dialog.dart` |
| `QuestionFormDialog` | `lib/widgets/question_form_dialog.dart` |

### Palette

- Violet: `#8B5CF6` (principal)
- Or: `#F59E0B`
- Bleu: `#3B82F6`
- Vert: `#10B981`
- Rouge: `#EF4444`
- Gris dark: `#0A0A12` → `#12121E` → `#16162A`

---

## Back-office Admin React (`C:\Users\HP\AndroidStudioProjects\iq_arena_admin_web`)

### Pages construites

| Page | Route | Status |
|---|---|---|
| Login | `/login` | Premium (gradient, orbs, logo) |
| Dashboard | `/dashboard` | 8 KPI + graphiques recharts temps réel + état système |
| Questions | `/questions` | Table + filtres hiérarchiques (mode/continent/pays/catégorie) + CRUD + détail |
| Users | `/users` | Table + détail profil dialog |
| Categories | `/categories` | 2 onglets (Standard/Continental) + formulaire création + continental interactif |
| Events | `/events` | Table + CRUD |
| Announcements | `/announcements` | Table + CRUD |

### Fichiers source

```
src/
├── styles.css                    → Design system CSS complet
├── App.tsx                       → Auth guard + Sidebar + Routes
├── main.tsx                      → Entry point
├── config/firebase.ts            → Config Firebase
├── providers/
│   ├── firebaseDataProvider.ts   → CRUD Firestore
│   └── firebaseAuthProvider.ts   → Auth email + admin check
├── interfaces/index.ts           → Types TypeScript
├── pages/
│   ├── login.tsx                 → Login premium
│   ├── dashboard.tsx             → Dashboard + graphiques
│   ├── questions/
│   │   ├── list.tsx              → Liste + filtres avancés
│   │   └── create.tsx            → Formulaire + détail
│   ├── users/list.tsx            → Liste + détail
│   ├── categories/list.tsx       → 2 onglets + formulaire
│   ├── events/list.tsx           → CRUD événements
│   └── announcements/list.tsx    → CRUD annonces
```

### Pour lancer

```bash
cd C:\Users\HP\AndroidStudioProjects\iq_arena_admin_web
npm install --legacy-peer-deps
npm run dev
```

Ouvre http://localhost:3000

### Stack technique

- React 18 + TypeScript
- Vite (dev server ultra-rapide)
- Firebase JS SDK (auth + firestore)
- Recharts (graphiques)
- CSS custom dark premium
- Icônes SVG Material Design inline

---

## Ce qui reste à faire

### Priorité 1 — Synchronisation Jeu ↔ Firestore

| Tâche | Status |
|---|---|
| **Sauvegarder les users dans Firestore** | Fix appliqué dans le jeu — `syncUserToFirestore()` après chaque partie |
| **Mettre à jour le leaderboard** | Fix appliqué — `updateLeaderboardEntry()` après chaque partie |
| **Écrire les game_sessions** | Pas encore fait — le `GameSessionModel` existe mais n'est jamais écrit |
| **Corriger les timestamps** | Fix appliqué — `createdAt`/`lastActiveAt` utilisent maintenant `FieldValue.serverTimestamp()` |

### Priorité 2 — Back-office React

| Tâche | Status |
|---|---|
| **Dashboard graphiques** | ✅ Fait — Recharts avec données réelles Firestore |
| **Events CRUD** | ✅ Fait |
| **Announcements CRUD** | ✅ Fait |
| **Filtres questions hiérarchiques** | ✅ Fait — mode/continent/pays/catégorie |
| **Formulaire catégorie continental** | ✅ Fait — continent → pays → catégorie |
| **Import CSV/JSON** | ❌ À faire |
| **Export CSV/JSON** | ❌ À faire |
| **Game Config** | ❌ Page de configuration à créer |
| **User Detail complet** | ❌ Page détail avec actions admin (bannir, suspendre, modifier XP/coins) |
| **Gestion des admins** | ❌ Page pour inviter/modifier/supprimer des admins |

### Priorité 3 — Améliorations

| Tâche | Détail |
|---|---|
| **Pagination côté serveur** | Pour 11k+ questions, paginer avec cursors Firestore |
| **Upload images** | Firebase Storage pour les images de questions |
| **Audit trail** | Historique des modifications admin |
| **Notifications** | Push notifications depuis le panel admin |
| **Traduction multilingue** | FR, EN, ES, AR pour les questions |
| **Workflow de révision** | Brouillon → En révision → Publié |

---

## Règles importantes

1. **Ne jamais changer le code du jeu** — le jeu est finalisé, c'est le back qui s'adapte
2. **Toutes les données viennent de Firestore** — pas de mock, pas de données fictives
3. **Les champs Firestore doivent matcher exactement** ce que le jeu écrit
4. **Le design system doit rester cohérent** entre Flutter et React
5. **Firebase Auth** — le même compte admin fonctionne sur les deux apps
