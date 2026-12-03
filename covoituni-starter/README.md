# CovoitUni — starter

Student carpooling app: Angular (frontend) + Node/Express/TypeScript (API, Swagger UI) + PostgreSQL (later) + Docker.

## Run locally (no Docker, no database)

    cd backend  && npm install && npm run dev     # API on http://localhost:5000, Swagger on /swagger
    cd frontend && npm install && npm start       # app on http://localhost:4200 (proxies /api to :5000)
    cd frontend && npm test                       # unit tests

Demo accounts (demo data only): samir@covoituni.tn / Passw0rd!, yasmine@covoituni.tn / Passw0rd!, admin@covoituni.tn / Admin123!

## Run with Docker

    docker compose up --build
    # app: http://localhost:4200   Swagger: http://localhost:5000/swagger

Data is in memory for now (lost on restart). The `db` service in docker-compose.yml is not used yet.
