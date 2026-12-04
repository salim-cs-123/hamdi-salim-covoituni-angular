# 🚗 CovoitUni

**Plateforme de covoiturage pour étudiants** : les conducteurs publient leurs trajets (domicile → campus), les passagers demandent des places, et le conducteur accepte ou refuse chaque demande.

![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

> Projet individuel du module **Développement Angular** : application Angular connectée à une API REST documentée avec Swagger UI, déployée dans des conteneurs Docker.
> **Auteur :** `<NOM Prénom>` · **Enseignant :** `<nom de l'enseignant>`

---

## 📑 Sommaire

1. [Présentation](#-présentation)
2. [Fonctionnalités](#-fonctionnalités)
3. [Aperçu](#-aperçu)
4. [Architecture](#-architecture)
5. [Principes Angular mis en œuvre](#-principes-angular-mis-en-œuvre)
6. [API REST et Swagger UI](#-api-rest-et-swagger-ui)
7. [Modèle de données et règles métier](#-modèle-de-données-et-règles-métier)
8. [Lancer le projet](#-lancer-le-projet)
9. [Tests](#-tests)
10. [Structure du dépôt](#-structure-du-dépôt)
11. [Organisation du travail](#-organisation-du-travail)
12. [Sécurité](#-sécurité)
13. [Périmètre et limites](#-périmètre-et-limites)
14. [Sources et crédits](#-sources-et-crédits)

---

## 🎯 Présentation

Les étudiants qui n'ont pas de voiture dépendent des transports en commun, alors que de nombreuses voitures font le même trajet chaque jour avec des places libres. **CovoitUni** met ces deux populations en relation.

- Un **conducteur** publie un trajet : départ, arrivée, date et heure, nombre de places, prix par place, informations sur la voiture.
- Un **passager** recherche un trajet, puis envoie une demande de réservation pour un nombre de places donné.
- Le **conducteur** accepte ou refuse la demande. Les places restantes sont recalculées automatiquement.
- Un **administrateur** gère les comptes.

L'application est pensée pour les étudiants, mais **elle reste ouverte à tout utilisateur** : aucune restriction technique n'est appliquée au statut du compte (le champ « université » est facultatif).

---

## ✨ Fonctionnalités

| Fonctionnalité | Statut |
|---|---|
| Inscription et connexion (JWT) | API ✅ · Page de connexion ✅ · Page d'inscription 🚧 |
| Recherche de trajets (départ, arrivée, date, prix max, places min) | ✅ |
| Publication d'un trajet (formulaire réactif + validateurs personnalisés) | ✅ |
| Modification, annulation et suppression d'un trajet | API ✅ · Interface 🚧 |
| Détail d'un trajet et demande de places (`/trips/:id`) | API ✅ · Interface 🚧 |
| Gestion des demandes par le conducteur (accepter / refuser) | API ✅ · Interface 🚧 |
| Mes réservations (suivi et annulation) | API ✅ · Interface 🚧 |
| Tableau de bord personnel (statistiques calculées avec des Signals) | 🚧 |
| Administration des utilisateurs (rôle `ADMIN`) | 🚧 |

> ✅ terminé · 🚧 en cours. *(Mettre à jour ce tableau au fur et à mesure.)*

### Rôles

| Rôle | Droits |
|---|---|
| **Visiteur** | Rechercher et consulter les trajets, s'inscrire, se connecter |
| **Utilisateur** (`USER`) | Publier des trajets, demander des places, répondre aux demandes reçues, gérer ses réservations |
| **Administrateur** (`ADMIN`) | Tout ce qui précède sur n'importe quelle ressource, plus la gestion des comptes |

Un même utilisateur peut être conducteur sur un trajet et passager sur un autre : « conducteur » est une relation (`trip.driverId`), pas un rôle.

---

## 🖼️ Aperçu

<!-- Ajouter vos captures dans docs/screenshots/ puis garder ces lignes -->

| Recherche de trajets | Publication d'un trajet |
|---|---|
| ![Recherche](docs/screenshots/recherche.png) | ![Publication](docs/screenshots/publication.png) |

### Swagger UI

![Swagger UI](docs/screenshots/swagger.png)

---

## 🏗️ Architecture

```mermaid
flowchart LR
  B["Navigateur"] -->|":4200"| W["web : Nginx + Angular"]
  W -->|"/api/* (proxy)"| A["api : Node.js / Express :5000"]
  A -->|"Prisma"| D[("db : PostgreSQL 16")]
  B -.->|":5000/swagger"| A
```

- **`web`** sert l'application Angular compilée avec Nginx et redirige les appels `/api/*` vers l'API (même origine, donc pas de problème CORS). Nginx renvoie `index.html` pour toutes les routes Angular.
- **`api`** applique les règles métier, valide les données (zod), authentifie par JWT et documente chaque route avec OpenAPI.
- **`db`** stocke les données dans un volume Docker persistant.

Côté API, les responsabilités sont séparées : `routes/` (HTTP + documentation Swagger) → `services/` (règles métier) → accès aux données (Prisma).

---

## 🅰️ Principes Angular mis en œuvre

Tous les chemins sont relatifs à `frontend/src/app/`.

| Principe | Mise en œuvre | Fichiers |
|---|---|---|
| **Composants réutilisables** (`@Input` / `@Output`) | `TripCard` reçoit un trajet et émet l'événement `book` ; `TripForm` reçoit un trajet à modifier et émet `submitted` | `shared/trip-card/trip-card.component.ts`, `trips/trip-form.component.ts` |
| **Directives structurelles** | `@if`, `@else`, `@for … track`, `@empty` | `trips/trip-list.component.ts`, `shared/trip-card/…` |
| **Pipes personnalisés** | `dt` (3,500 DT), `timeUntil` (« dans 2 h 10 min ») | `shared/dt.pipe.ts`, `shared/time-until.pipe.ts` |
| **Services et injection de dépendances** | Toute la logique d'accès aux données est dans des services `providedIn: 'root'`, injectés avec `inject()` | `trips/trip.service.ts`, `core/auth.service.ts` |
| **Routage et paramètres** | Routes chargées à la demande (`loadComponent`), paramètre `:id`, paramètre de requête `returnUrl` | `app.routes.ts` |
| **Formulaires réactifs** | `FormBuilder`, `Validators`, messages d'erreur par champ | `trips/trip-form.component.ts`, `auth/login.component.ts` |
| **Validateurs personnalisés** | `futureDate` (départ au moins 1 h dans le futur), `originNotEqualDestination` (validateur de groupe), `phoneNumber`, `passwordsMatch` | `core/validators.ts` |
| **HttpClient (CRUD complet)** | `GET`, `POST`, `PUT`, `PATCH`, `DELETE` sur les trajets et les réservations | `trips/trip.service.ts` |
| **Gestion d'état (Signals)** | `signal`, `computed`, `asReadonly` : `TripStore` (liste, filtres, chargement, erreurs, totaux dérivés) et `AuthService` (session) | `trips/trip.store.ts`, `core/auth.service.ts` |
| **Tests unitaires** | Un service (avec `HttpTestingController`), un composant, les validateurs | `trips/trip.service.spec.ts`, `shared/trip-card/trip-card.component.spec.ts`, `core/validators.spec.ts` |
| **Bonus : Guards** | `authGuard` (redirige vers `/login` avec `returnUrl`) et `adminGuard` (rôle `ADMIN`) | `core/auth.guard.ts` |
| **Bonus : Interceptors** | `authInterceptor` ajoute le JWT ; `errorInterceptor` centralise les erreurs (401 → déconnexion, 5xx, messages de l'API) | `core/auth.interceptor.ts`, `core/error.interceptor.ts` |

---

## 📚 API REST et Swagger UI

La documentation interactive est disponible sur **http://localhost:5000/swagger** (spécification brute : `/swagger.json`). Chaque route documente sa description, ses paramètres, son corps de requête et ses codes de réponse. L'authentification se fait avec le bouton **Authorize** (jeton obtenu via `POST /api/auth/login`).

| Groupe | Route | Accès |
|---|---|---|
| **Auth** | `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` | public / connecté |
| **Trips** | `GET /api/trips` (filtres : `origin`, `destination`, `date`, `maxPrice`, `minSeats`, `page`) | public |
| | `GET /api/trips/{id}` | public |
| | `GET /api/trips/mine` | connecté |
| | `POST /api/trips` | connecté |
| | `PUT /api/trips/{id}` · `DELETE /api/trips/{id}` · `POST /api/trips/{id}/cancel` | conducteur ou admin |
| **Bookings** | `GET /api/bookings` (mes réservations) · `POST /api/bookings` | connecté |
| | `PATCH /api/bookings/{id}/status` (`CONFIRMED`, `REJECTED`, `CANCELLED`) | conducteur (confirmer/refuser) ou passager (annuler) |
| | `DELETE /api/bookings/{id}` (réservation clôturée) | passager ou admin |
| | `GET /api/trips/{id}/bookings` (demandes reçues) | conducteur ou admin |
| **Users** 🚧 | `GET /api/users` · `PATCH /api/users/{id}/status` | admin |

**Codes de réponse utilisés :** `200`, `201`, `204`, `400` (validation), `401` (non authentifié), `403` (interdit), `404`, `409` (règle métier violée : plus de places, doublon…).

---

## 🗄️ Modèle de données et règles métier

```mermaid
erDiagram
  USER ||--o{ TRIP : "conduit"
  USER ||--o{ BOOKING : "réserve"
  TRIP ||--o{ BOOKING : "reçoit"

  USER {
    int id PK
    string firstName
    string lastName
    string email UK
    string passwordHash
    string phone
    string university
    enum role
    boolean isActive
    datetime createdAt
  }
  TRIP {
    int id PK
    int driverId FK
    string origin
    string destination
    datetime departureAt
    int seatsTotal
    decimal pricePerSeat
    string carModel
    string carColor
    string plate
    string description
    enum status
    datetime createdAt
  }
  BOOKING {
    int id PK
    int tripId FK
    int passengerId FK
    int seats
    enum status
    datetime createdAt
  }
```

Les places disponibles ne sont **pas stockées** : `seatsAvailable = seatsTotal − somme des places des réservations CONFIRMED`.

### Règles métier

1. Le départ doit avoir lieu au moins **1 heure** après la création, et le départ doit différer de l'arrivée.
2. Un trajet propose entre **1 et 8** places.
3. On ne peut pas réserver **son propre trajet**, ni avoir **deux réservations actives** sur le même trajet.
4. Le nombre de places demandé ne peut pas dépasser les places disponibles (revérifié à la confirmation).
5. Cycle de vie d'une réservation : `PENDING → CONFIRMED | REJECTED` (conducteur) et `PENDING | CONFIRMED → CANCELLED` (passager, avant le départ).
6. Un trajet ayant des réservations confirmées **ne peut pas être supprimé** : il doit être annulé, ce qui annule aussi ses réservations.
7. Le nombre de places d'un trajet ne peut pas être inférieur aux places déjà confirmées.
8. Chacun ne modifie que ses propres données (`403` sinon) ; l'administrateur peut agir sur toutes.

---

## 🚀 Lancer le projet

### Prérequis

- **Docker Desktop** (avec Compose) en cours d'exécution
- **Git**

### Démarrage

```bash
git clone https://github.com/Angluar-ICE4/nom-prenom-covoituni.git
cd nom-prenom-covoituni
docker compose up --build
```

Aucune configuration n'est nécessaire : `docker-compose.yml` contient des valeurs par défaut de **démonstration**. Pour les remplacer, copier `.env.example` en `.env` et modifier les valeurs (le fichier `.env` n'est jamais versionné).

| Service | URL |
|---|---|
| Application Angular | http://localhost:4200 |
| API REST | http://localhost:5000/api |
| **Swagger UI** | http://localhost:5000/swagger |

Au démarrage, l'API applique les migrations Prisma et charge des données de démonstration.

### Comptes de démonstration

| Email | Mot de passe | Rôle |
|---|---|---|
| `samir@covoituni.tn` | `Passw0rd!` | Utilisateur |
| `yasmine@covoituni.tn` | `Passw0rd!` | Utilisateur |
| `admin@covoituni.tn` | `Admin123!` | Administrateur |

> Comptes de démonstration uniquement. Ne pas les utiliser en production.

### Arrêt

```bash
docker compose down        # arrête les conteneurs (les données sont conservées)
docker compose down -v     # arrête et supprime aussi la base de données
```

### Variables d'environnement (`.env.example`)

| Variable | Rôle |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Identifiants de la base PostgreSQL |
| `JWT_SECRET` | Clé de signature des jetons JWT (longue et aléatoire en production) |

### Lancer sans Docker (développement)

Prérequis : **Node.js ≥ 22.22.3** (exigence d'Angular 22) et une base PostgreSQL accessible via `DATABASE_URL`.

```bash
# Terminal 1 : API (http://localhost:5000)
cd backend
npm install
npx prisma migrate dev
npm run dev

# Terminal 2 : application (http://localhost:4200, /api redirigé vers :5000)
cd frontend
npm install
npm start
```

---

## 🧪 Tests

```bash
cd frontend
npm test
```

- `TripService` : paramètres de requête, corps des requêtes, méthodes HTTP (avec `HttpTestingController`)
- `TripCardComponent` : affichage, événement `@Output`, état « complet »
- Validateurs personnalisés : `futureDate`, `originNotEqualDestination`, `phoneNumber`, `passwordsMatch`

---

## 📁 Structure du dépôt

```text
nom-prenom-covoituni/
├── README.md
├── docker-compose.yml
├── .env.example
├── frontend/                 # Angular + Dockerfile (build multi-étapes Node → Nginx) + nginx.conf
│   └── src/app/
│       ├── core/             # auth, guards, interceptors, validateurs, modèles
│       ├── shared/           # composants et pipes réutilisables
│       ├── trips/            # services, store (Signals), pages trajets
│       └── auth/             # connexion
├── backend/                  # API Express + Prisma + Dockerfile
│   ├── prisma/               # schéma et migrations
│   └── src/                  # routes/, services/, middleware/, swagger.ts
├── docs/                     # captures d'écran, maquettes, conception
├── rapport/                  # rapport (PDF)
└── presentation/             # support de soutenance
```

---

## 🗂️ Organisation du travail

- **Branches** : une branche par fonctionnalité (`feature/login`, `feature/liste-trajets`, …), intégrée par **Pull Request**.
- **Commits** réguliers avec des messages clairs tout au long du semestre.
- **Suivi** : projet GitHub **« Suivi du projet - CovoitUni »** (colonnes : 📌 Backlog, 📝 À faire, 🔄 En cours, 👀 En revue, ✅ Terminé). Chaque tâche est une Issue.

---

## 🔒 Sécurité

- Mots de passe **hachés avec bcrypt** (jamais stockés en clair).
- Authentification par **JWT** (validité 2 h) ; le rôle est relu en base à chaque requête, pas seulement lu dans le jeton.
- Un compte désactivé ne peut plus se connecter ni utiliser un jeton existant.
- **Validation de toutes les entrées** côté API (zod), en plus de la validation côté formulaire.
- Aucun secret dans le dépôt : `.env` est ignoré, seul `.env.example` est versionné.

---

## 🧭 Périmètre et limites

Volontairement **hors périmètre** : paiement en ligne, messagerie instantanée, cartes et GPS, notation entre utilisateurs, notifications.

Pistes d'évolution : entité `Place` (liste de lieux gérée par l'administrateur), trajets récurrents, tableau de bord administrateur.

---

## 📖 Sources et crédits

- [Angular](https://angular.dev) : framework frontend, Signals, formulaires réactifs
- [Express](https://expressjs.com), [Prisma](https://www.prisma.io), [PostgreSQL](https://www.postgresql.org)
- [swagger-jsdoc](https://github.com/Surnet/swagger-jsdoc) et [swagger-ui-express](https://github.com/scottie1984/swagger-ui-express) : documentation OpenAPI
- [zod](https://zod.dev), [bcryptjs](https://github.com/dcodeIO/bcrypt.js), [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken)
- [Docker](https://docs.docker.com), [Nginx](https://nginx.org)
- Assistant IA (Claude, Anthropic) : aide à la conception, à l'explication des concepts et à la génération de squelettes de code. `<À adapter à votre usage réel.>`
