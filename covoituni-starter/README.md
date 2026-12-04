# CovoitUni — starter

Student carpooling app: Angular (frontend) + Node/Express/TypeScript (API, Swagger UI) + PostgreSQL via Prisma + Docker.

## Run locally

Start PostgreSQL, then configure the API and apply its migration:

    cd backend
    copy .env.example .env
    npm install
    npm run build
    npm run db:migrate
    npm run db:seed
    npm run dev

In another terminal:

    cd frontend
    npm install
    npm start

The API is at http://localhost:5000 and the app is at http://localhost:4200. Swagger UI is at /swagger.
New users can select **Créer un compte** from the navigation or login page; registration signs them in automatically.

Demo accounts (development only): samir@covoituni.tn / Passw0rd!, yasmine@covoituni.tn / Passw0rd!, admin@covoituni.tn / Admin123!

## Run with Docker

    docker compose up --build
    # app: http://localhost:4200   Swagger: http://localhost:5000/swagger

The API container applies pending migrations and seeds demo records before starting. PostgreSQL data persists in the `db_data` volume.
