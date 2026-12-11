# Campus Sports Booking — frontend

Web app (React, Vite, Tailwind) for booking campus sports facilities.
Course project, USV "Ingineria programelor".

Status: see `docs/STATUS.md`.

## Run locally

Needs Node.js 24 and the backend (`campus-sports-booking-backend`) running on
http://localhost:3000; see its README.

1. `npm install`
2. Optional: copy `.env.example` to `.env` if the backend runs elsewhere
   (`VITE_BACKEND_URL`).
3. `npm run dev` and open http://localhost:5173. Sign in with a seed account,
   e.g. `ana@campus.test` / `parola123` (student) or `prof.radu@campus.test` /
   `parola123` (teacher).

Other scripts: `npm run build`, `npm run lint`, `npm run format`.

- Design and decisions: `docs/DESIGN.md`
- Progress: `docs/STATUS.md`
- API contract: `docs/openapi.yaml`
- Data model: `docs/erd.png`
- Working agreement for contributors and AI tools: `AGENTS.md`

## End-to-end test (Cypress)

`cypress/e2e/login-calendar.cy.js` signs in as Ana, opens the calendar, picks a
free football slot for tomorrow and logs out, against the real API (no mocks).

1. In the backend: start it and load the demo data (`npm run db:demo`, or
   `docker compose exec api npm run db:demo` with Docker).
2. Here: `npm run dev` (the test expects http://localhost:5173).
3. `npm run cypress:run` (headless) or `npm run cypress:open` (watch it in a
   browser). To test the Docker build instead:
   `CYPRESS_BASE_URL=http://localhost:8080 npm run cypress:run`.

## Run with Docker

The frontend has no compose file of its own: the backend's compose files build
this repo (it must be cloned next to the backend, as
`campus-sports-booking-frontend`) and serve it with nginx, together with the
API and PostgreSQL. `docker-compose.yml` runs it behind Pangolin;
`docker-compose-alt.yml` runs it locally on http://localhost:8080. See "Run
with Docker" in the backend README.
