# Campus Sports Booking (frontend) — design record

Everything agreed with the owner before implementation started. This is the reference for
what the project *is* and *why*. When a decision here changes, change it here first, with a
dated note on what changed and why.

> **Status:** agreed 2026-11-12. Milestones in §7; progress in `docs/STATUS.md`.

---

## 1. What it is

A web platform where the students and teachers of one university (USV) book campus sports
facilities (halls, courts) without overlaps and under fairness rules. University course project
("Ingineria programelor"), team of two: Galan Albert and Butnariu Alexandru. There are two
repositories: `campus-sports-booking-backend` (Node.js/Express REST API, PostgreSQL) and
`campus-sports-booking-frontend` (React SPA, mobile first). Run locally only (no deployment in
scope). The full background lives in `docs/backend-context.md` and `docs/frontend-context.md`;
the API contract is `docs/openapi.yaml`; the data model is `docs/erd.puml` / `docs/erd.png`.

Sources: Confluence space "Proiect_lab_IP" (techthieves.atlassian.net), Jira project **CB**
"Campus booking" (same site; CB-n = the old TEC-n), Figma prototype
`T0Jv1Xx6X947N9zoyUwLuC` ("Prototip – Rezervare facilități sportive"; pages Utilizator,
Componente, Administrator).

**Precedence:** where the context files and this record differ (they still say "TO CONFIRM"
or "OPEN" for several points decided here), this record wins.

## 2. Names and glossary

| Term | Meaning / notes |
| --- | --- |
| Captain (căpitan) | The user who made a booking. A role of a booking, not an account type. |
| Facility (facilitate) | A hall or court. Status `active`, `maintenance` or `inactive`. |
| Slot (interval) | A time slot of a facility (`time_slots`); availability `free`, `occupied`, `closed`. |
| Opening hours (program) | `facilities.opens_at`–`closes_at`; NULL = no restriction. |
| Soft delete | "Dezactivează" = `status = inactive`; there is no hard delete of facilities. |
| Booking rules | The single `booking_rules` row; business limits are read from it, never hard-coded. |
| Planificator | The scheduler (node-cron jobs), not an endpoint. |

UI copy is Romanian; code identifiers, comments and commit messages are English.

---

## 3. Agreed requirements

The business rules and open questions from the context files stand (`docs/backend-context.md`
§5, `docs/frontend-context.md` §5). Open questions (teacher vs student, auctions, exact sanction
rule, refunds, displaced users) stay configurable and are **not** invented. Below: what was
decided on top of them during planning (2026-11-12).

### Facilities (schema v3)

- **Facilities carry description, opening hours, status and images.** *Why:* the Figma admin
  screens show them and the team (Albert + Alexandru) chose to bring the database up to the
  prototype. *Rejected:* implementing only the v2 fields (would leave Figma fields unbacked).
- **`status` enum (`active`, `maintenance`, `inactive`) replaces the `active` boolean.** *Why:*
  one field, no impossible combinations. *Rejected:* a second boolean `under_maintenance`.
- **`maintenance`: the facility stays listed with its badge, its slots show `closed` and nobody
  can book them (`FACILITY_CLOSED`).** `inactive`: hidden from everyone but the admin.
  `facility_closures` stays for dated closures.
- **Price is per hour (`price_per_hour`); `requires_payment` is dropped; price 0 = free.**
  Slot price = slot duration in hours × `price_per_hour`; an open-match place = slot price /
  `total_places`, rounded to 2 decimals. A booking is created `pending` when its price > 0,
  otherwise `confirmed`. *Why:* matches Figma ("Preț / oră") and keeps one source of truth.
  *Rejected:* keeping `price_per_slot`; keeping `requires_payment` next to the price.
- **Opening hours limit students only.** Students and anonymous visitors do not see slots outside
  the opening hours (GET /slots leaves them out); if a student books one by id the answer is
  404 `NOT_FOUND`, as if the slot did not exist. Teachers and admins see and book them. The admin
  may create slots outside the hours. *Rejected:* display-only hours; a dedicated
  `OUTSIDE_OPENING_HOURS` error code.
- **Several images per facility (`facility_images`), uploaded to the backend's disk.** JPG/PNG,
  ≤ 5 MB, ≤ 5 per facility; the first image (lowest `position`) is the thumbnail; files are
  served from `/uploads`. *Rejected:* image URLs only (Figma shows drag-and-drop upload); a single
  image column.
- **No hard delete of facilities.** "Dezactivează" sets `status = inactive`, "Reactivează" sets
  it back. *Why:* bookings and reports reference facilities; a delete would cascade into history.
  *Rejected:* DELETE restricted to unused facilities.
- **GET /facilities filters with `status` = `active` (default) | `maintenance` | `inactive` |
  `all`;** values other than `active` are admin-only. *Rejected:* a separate admin route.
- **Facility search ("Caută facilitate") is client-side** (name and location, diacritics
  ignored). *Why:* a handful of facilities; no contract change. *Rejected:* a `q` parameter.

### Process

- **Lab 6 first (skeleton + facilities CRUD with images, FE↔BE demo), then the MVP from Jira
  CB.** Albert sets up both repos and the first steps; then Alexandru joins.
  *Changed 2026-11-20:* the minimal setup arrives with Alexandru's login and main page branch
  (§5, "Decided during implementation", 1).
- **One branch per task, `feature/CB-<n>-<slug>`, PR into `main`, reviewed by the teammate.**
  PRs are opened only after asking. The planning docs use `feature/CB-1-planning-docs`.
  *Changed 2026-11-20:* a branch may group several tasks when they ship together, with one
  commit per step (§5, "Decided during implementation", 2).
- **Jira is updated directly** (the import CSV is no longer maintained). `docs/openapi.yaml` in
  the repos is the canonical contract; the Confluence attachment mirrors it.
- **Coding style: Google JavaScript style, enforced with current tools.** ESLint 10 flat config
  (`@eslint/js` recommended + prefer-const, no-var, eqeqeq, camelcase) and Prettier configured to
  Google formatting (2 spaces, single quotes, 80 columns, semicolons, trailing commas), plus
  `eslint-config-prettier`. *Rejected:* `eslint-config-google` (last release 2019, eslintrc only,
  uses rules ESLint 9 removed); pinning ESLint 8 (end of life).
- **Node.js 24 LTS** (`engines >=24`, `.nvmrc`), falling back to `>=22` only if 24 cannot be
  installed in the dev container.

### Non-negotiables

- Business limits come from `booking_rules`; money amounts are computed on the server.
- The API enforces permissions; hiding UI elements is never the only protection.
- Errors always use the `Error` body (`code`, `message` in Romanian, optional `details`).
- No secrets or `.env` in git; `.env.example` with placeholders only.
- No mock data or fallbacks in app code to make something look like it works.

---

## 4. Architecture

### Stack

Vite 8 + React 19 (JavaScript), `react-router`, `axios` (baseURL `/api/v1`, token added
automatically from the MVP on), TanStack Query 5, React Hook Form + `zod` 4,
**Tailwind CSS 4** (`@tailwindcss/vite`), `@fontsource/gentium-plus`, Vitest + React Testing
Library + jsdom + **MSW** for tests, `prettier-plugin-tailwindcss`. Later (MVP):
`react-day-picker` (Romanian locale), `date-fns`. Exact versions are pinned when each package is
added; every package is checked on npm first.

- **The MVP stack is used from Lab 6 on.** *Why:* no rewrite later; Lab 6 covers most of CB-5.
  *Rejected:* a minimal Lab 6 (fetch only) upgraded later.
- **Tailwind for styling,** with the Figma tokens as `@theme` variables in
  `src/styles/tokens.css`: principala `#1d4ed8`, accent `#f97316`, fundal `#f5f7fb`, text
  `#111827`, text-secundar `#6b7280`, bordura `#11182724`, suprafata `#ffffff`; font Gentium
  Plus (Bold 32/24/16/15/14, Regular 16/14 at line-height 1.4). *Rejected:* CSS Modules.
- **Font self-hosted via `@fontsource/gentium-plus`** so the demo works offline. *Rejected:*
  Google Fonts link.
- **MSW in tests** so the axios client and its error handling are exercised. *Rejected:*
  `vi.mock` of the API module.
- **The app talks to the real local backend from Lab 6 on; no mock API layer in app code.**
  *Why:* both repos are developed in parallel, Lab 6 asks for a working FE↔BE demo, and the
  working agreement forbids mock data in app code. Simulated APIs exist only in tests (MSW).
  *Rejected:* the fixtures/mock layer the frontend context allowed.
- **Same-origin calls through the Vite dev proxy** (`/api`, `/uploads` → backend, target set in
  `.env` as `VITE_BACKEND_URL`, default `http://localhost:3000`); axios uses the relative
  `baseURL` `/api/v1`. *Why:* no CORS setup needed in development and image URLs from the API
  (`/uploads/...`) work unchanged. *Rejected:* an absolute `VITE_API_URL` base URL in the client.

### Structure

```
src/  main.jsx  App.jsx (router)  api/ (axios client, facilities.js, sports.js, errors.js)
      layouts/ (AdminLayout)  pages/admin/ (FacilitiesPage …)  components/  hooks/
      styles/ (index.css, tokens.css)
tests/ (or *.test.jsx next to the code)   docs/
```

The dev server proxies `/api` and `/uploads` to the backend (default `http://localhost:3000`).

### Key flows

- **Lab 6 admin Facilities (`/admin/facilitati`)**, following the Figma frames "Admin –
  Facilități" (list, empty state, add, edit, saved; desktop 1440 and mobile 390): table on
  desktop, cards on mobile; Tip (sport) and Stare filters; client-side search; drawer (desktop) /
  full-screen panel (mobile) for add/edit; Dezactivează/Reactivează with confirmation; toast
  "Facilitatea a fost salvată"; image upload with previews and "× Șterge"; loading, empty and
  error states.
- **Admin layout as in Figma** (blue sidebar on desktop, bottom bar on mobile); in Lab 6 only
  "Facilități" is shown, the other items appear with their tasks. Guarded by `AdminRoute`
  (§5, 8).

---

## 5. Decisions

### Ruled during planning

1. **The Figma prototype wins over the older wireframe** (per the frontend context); screens are
   built at 390 px and 1440 px.
2. **Figma prices and hours in the mock rows are sample data;** real values come from the API.

### Decided during implementation

1. **Login and main page before the rest of M1, with the setup they need (2026-11-20).**
   Alexandru asked for the login page (CB-11) and the main page (CB-16) while `main` held
   only the planning docs, so branch `feature/CB-11-login-and-home-pages` brings the minimal
   setup with them: CB-2 configs, CB-5 React app (Tailwind tokens, font, router, Query, axios,
   user layout), then CB-11, the protected route from CB-12 and CB-16. The API side is
   backend branch `feature/CB-7-login-and-home-api`. The admin screens (CB-45, CB-46) build on
   this setup instead of redoing it. *Rejected:* waiting for the setup from Albert (blocks
   the pages); building on the `demo/login-booking` branch (no React Hook Form, structure
   differs from §4).
2. **Commit rules for task branches (2026-11-20).** Message
   `feat(<Jira task name>):CB-<n> -- <short description>`, several small commits per branch
   (one per step), no source file over 600 lines in a commit. `package-lock.json` is the
   exception: npm generates it and it stays in git so everybody installs the same versions.
   Each repo gets one PR into `main` for Albert's review. *Rejected:* leaving the lockfile
   out of git (installs would drift between us).
3. **Login backdrop drawn in CSS (2026-11-20).** Screen 01 in Figma shows a photo of a
   pitch behind the card; the repo has no licensed photo, so `.login-backdrop` in
   `src/styles/index.css` draws sky and a striped pitch in the same colours. Swap in the
   photo once the team has one. *Rejected:* a stock photo of unknown licence.
4. **Profile shows only data the API has (2026-11-20, CB-48).** Screen 09 leaves out the
   "Notificări prin email" switch (no column stores it) and, on a blocked account, the
   "Plătește amenda" button (fine payments do not exist yet); both are `TODO(M2)`. The
   no-show count comes from `noShowCount` in `GET /users/me`. *Rejected:* showing them as
   disabled or non-working controls (fake UI); adding the setting to the database now.
5. **Phone bar: "Profil" instead of "Ieșire" (2026-11-20, CB-48).** As in Figma, the last
   item of the phone bar opens the profile, which has "Deconectare". On desktop the avatar
   and name link to `/profil`; the "Ieșire" button stays in the top bar.
6. **"Schimbă parola" screen and a shared text field (2026-11-20, CB-50).** Figma has no
   frame for it, so `/profil/parola` is a card in the app's style: current, new and repeated
   password, then a success message in place of the form. The client checks repeat the
   server's simple rules (required, 8+ characters, differs from current, repeat matches); the
   72-byte limit stays on the server, whose field messages are shown under the fields. The
   login form's field became `src/components/TextField.jsx` (optional hint, label class)
   so the password screens share it. *Rejected:* a copy of the field in every form.
7. **Password reset screens in the login style (2026-11-20, CB-51).** No Figma frames
   either: "Ai uitat parola?" on screen 01 opens `/parola-uitata`, and the emailed link opens
   `/resetare-parola?token=...` (the path the backend puts in the email). Both use the login
   card (`src/components/AuthCard.jsx`, extracted from screen 01). After a request the page
   shows the same text for every address, as the API does; after a reset the user lands on
   login with a notice. An expired or used link (410) shows a message and "Cere un link nou".
   *Rejected:* signing the user in right after the reset (the API returns no token, and a
   fresh login confirms the new password).
8. **Admin area next to the user pages (2026-11-25, CB-12).** The admin keeps the student
   and teacher pages and lands on screen 00 after login, like everybody else; the user menu
   gets an "Administrare" entry (admin only) that opens `/admin`, which goes to
   `/admin/facilitati`. `AdminLayout` follows the Figma frames "Admin – Facilități": blue
   sidebar on desktop, blue bottom bar on phones, the active item in the accent colour. Figma
   has no way back or out of the admin area, so both get "‹ Înapoi la aplicație" (to `/`)
   and "Ieșire" (sidebar bottom on desktop; last two items of the phone bar, where the
   "‹" becomes an arrow icon like the other items). Only
   "Facilități" is listed; Rapoarte, Rezervări and Utilizatori și reguli come with their
   tasks. A signed-in non-admin on an `/admin` page sees "Acces interzis" (`AdminRoute`);
   the API refuses their admin requests anyway. *Rejected:* sending the admin straight to
   `/admin` after login (the admin also books facilities); redirecting non-admins to `/`
   without a message.
9. **Opening hours in the admin form and list (2026-11-25, CB-45).** The API takes either
   all 7 days or no schedule (`hours: null`, no limit). The drawer adds a "Program pe zile"
   switch above the Figma day rows: off sends `null`, on shows the 7 rows (each with an
   "Închis" switch and the opening and closing times). A new facility starts with it on and
   08:00–22:00 every day. The list's "Program" column shows the range when every open day has
   the same hours (closed days ignored), "Program variabil" when they differ, "Închis" when
   every day is closed, and "Fără restricție" with no schedule. *Rejected:* always sending 7
   days (no way to set "no limit" from the UI); showing Monday's hours (misleading).
10. **Images in the facility drawer (2026-11-25, CB-46).** Images belong to a saved facility
    (`POST /facilities/{id}/images`), so in "Adaugă" the "Imagini" section only says
    "Salvează facilitatea ca să adaugi imagini"; after the first save the drawer stays open
    as "Editează facilitate" with the toast, so images can be added right away. Uploads and
    "× Șterge" take effect at once, independent of "Salvează facilitatea" / "Anulează"
    (the section says so). Several files can be picked or dropped; they are sent one by one
    and each failure shows the server's message next to the file name. The limits (JPG/PNG,
    5 MB, 5 images) are only shown as text; the API decides. "× Șterge" deletes without a
    confirmation, as in Figma. *Rejected:* keeping picked files in the form and uploading
    them on save (a create that succeeds with a failed upload leaves a half-saved state);
    hiding the section until the facility exists (Figma shows it in "Adaugă").
11. **Screen 02 Calendar și filtre (2026-11-26, CB-17).** Built from the Figma frames
    "02 Acasă – mobil / desktop" against backend CB-15 (`GET /slots`, `GET /sports`); `GET /facilities` (shared with
    screen 00) adds the capacity and the price per hour.
    - **A rolling week from today** in the day strip, instead of Figma's Monday–Sunday
      week, so no past day is ever offered and the strip works before the date panel (CB-18)
      exists. The phone header shows the range ("26 noiembrie – 2 decembrie 2026"), the
      desktop one the chosen day, as in Figma.
    - **Filters: sport and time range only**, the two the API takes. The ranges split the
      day in four (08–12, 12–16, 16–20, 20–24; Figma shows only "16:00–20:00"); "20:00–24:00"
      is sent as `toTime=23:59`, the API's last minute. Desktop shows chip lists in a side
      card, phones chip-shaped menus (native `select`, as Figma's chips open choices).
      "Preț / oră" and "Dotări" from Figma are left out: the API cannot filter by them and
      Figma does not show their options.
    - **Slot states:** free (white, can be chosen), selected (blue), occupied and closed
      (grey, disabled; the legend says "Ocupat / închis" because the API's `closed` has no
      Figma colour). "Prioritar" is left out: no API field says a slot is a priority one.
    - Phones show four slots per facility and "+N intervale"; desktop rows show all.
    - A chosen slot shows its price per hour and "Continuă" (fixed above the phone bar, a
      card under the list on desktop), which opens `/facilitati/:id?interval=<slotId>` for
      screen 03 (CB-19). Changing the day or a filter drops the choice.
    *Rejected:* Figma's Monday–Sunday strip (past days, and no way to the next week until
    CB-18); filtering price and amenities on the client (options not in Figma, and closed
    facilities are missing from `GET /facilities`).
12. **Panel 02a Alege data (2026-11-26, CB-18).** The calendar button next to the date on
    screen 02 opens the Figma frames "02a Alege data – mobil / desktop": a bottom sheet on
    phones, a small dialog on desktop, with `react-day-picker` 10 in Romanian (its own `ro`
    locale, built on date-fns, which it brings itself), month and year menus, arrows, days
    before today disabled, a "Data selectată" box and "Alege data". ×, Escape and a click
    outside close it without a change.
    - **A chosen day outside the strip starts a new rolling week on that day;** one inside
      the strip only moves the selection.
    - **Dots under days with free slots** (Figma): one `GET /slots?from&to&available=true`
      per shown month. Romania's midnight is 21:00 or 22:00 UTC, so the request starts at
      21:00 UTC on the last day of the month before and lasts 31 days (the API's maximum);
      a slot after 23:00 on the 31st may miss its dot, which no facility's hours reach.
    - Days are handed to the picker as local noon of the calendar day, so the device's time
      zone cannot shift them; the picker's experimental `timeZone` prop is not used.
    - The panel is loaded on first open (`React.lazy`): react-day-picker and date-fns
      would add about 75 kB to the main bundle.
    *Rejected:* a dependency on date-fns of our own (react-day-picker brings it, and the app
    does not need it); the native `<input type="date">` (does not look like Figma and cannot
    show the dots).
13. **One time zone for days and hours: Europe/Bucharest (2026-11-27).** The app serves one
    campus in Romania, so "today", the day strip, the date panel and slot times use Romanian
    local time (`src/lib/dates.js`), whatever the device's time zone, matching the days of
    `GET /slots?date=` (backend DESIGN §5, 9). Daylight saving time follows the time zone
    rules. Owner's decision. *Rejected:* the device's time zone (a visitor abroad would see
    days that differ from the API's); UTC days.
14. **Docker image: built app served by nginx (2026-11-27).** The `Dockerfile` builds the app
    with Node 24 and serves `dist/` with nginx (`nginx.conf`), which falls back to
    `index.html` for client-side routes and proxies `/api` and `/uploads` to the API, as the
    Vite dev server does, so the app keeps same-origin calls. The image is started by the
    backend's `docker-compose.yml` (backend DESIGN §5, 10), which reaches the API under the
    service name `api`. Owner's decision. *Rejected:* running the Vite dev server in the
    container (not meant for serving a build); calling the API on another origin (needs CORS
    and helmet's same-origin policy relaxed for `/uploads`).
15. **Screen 03 Detalii facilitate (2026-12-10, CB-19).** `/facilitati/:facilityId`, from
    `GET /facilities/{id}` and `GET /slots?date&facilityId`: the pictures, details and, in
    the "Rezervă" card, the day's slots; on phones the button is fixed above the menu.
    - **"Rezervă" (Figma also says "Continuă") needs a free slot** and opens
      `/rezervare/:slotId`, screen 04 (CB-33), which makes the booking; opening this screen
      or choosing a slot holds nothing.
    - `?interval=<slotId>` from screen 02 chooses that slot and its day at first; a slot that
      is unknown, taken or of another facility is ignored. Another day drops the choice.
      Slots that have started are not shown.
    - **The limit text** takes the limit from `GET /rules` and the count from
      `GET /users/me`; a null `monthlyLimit` there means no limit (teachers). A day in
      another month shows only the limit, because `bookingsThisMonth` says nothing about it.
      A blocked account sees until when instead. Reaching the limit does not disable the
      button: the API decides. If the rules cannot be read, the text says so.
    *Rejected:* making the booking here (its five-minute hold would start before the summary).
16. **End-to-end tests with Cypress (2026-12-11, CB-77).** Lab 10 asks for a Cypress UI
    test, so `cypress` (16.4) is a dev dependency (agreed with the owner). The tests run
    against the real backend with the demo data, not MSW: they check the whole stack, and the
    names and prices they expect come from the backend's `db/seed.sql`. They live in
    `cypress/e2e/` (`.cy.js`, so Vitest does not pick them up); `supportFile` is off until a
    second test needs shared commands. `baseUrl` is the Vite dev server; `CYPRESS_BASE_URL`
    switches to the Docker build.
    *Rejected:* Playwright (the lab names Cypress); MSW fixtures (would only repeat the
    Vitest tests).
17. **Screen 04 Sumar și plată and a simulated payment page (2026-12-13, CB-33).**
    - `/rezervare/:slotId` follows Figma (steps "1 Selecție · 2 Plată · 3 Confirmare",
      the "Rezervarea ta" card) and makes the booking with "Confirmă rezervarea"
      (`POST /bookings`): a free slot goes to screen 05, a paid one to
      `/rezervari/:id/plata`.
    - **No card form (owner's decision):** Figma's payment methods and card fields are left
      out. The payment page shows the amount, the hold deadline and a box "Procesator de
      plăți (simulat)" (`TODO(CB-29)`) with "Plătește X lei" and "Simulează plată
      refuzată"; the backend simulates the processor (backend DESIGN §5, 17). Accepted →
      "Plata a fost acceptată" and "Vezi rezervarea"; declined → the message with "Încearcă
      din nou" or "Anulează rezervarea" (back to the facility to pick another interval).
    - Screen 05 gets "Plătește" for the captain of a pending booking.
    - "Anulare gratuită până la …" is shown only once the booking exists (`freeCancelUntil`),
      not computed on screen 04 from the rules.
    *Rejected:* a fake card form; a page that only shows "accepted" without telling the
    server (the booking would expire after its hold).

---

## 6. Interface / client

Romanian UI, mobile first. The frontend shows the server's answers for rules (limits, windows)
and never decides them. Every screen handles loading, empty, error and "taken meanwhile" states.
Error codes from the API map to Romanian messages in one place (`src/api/errors.js`).

---

## 7. Milestones

| | Scope |
| --- | --- |
| **M0** | Planning: docs, contract update, Jira sync. |
| **M1** | Lab 6: CB-2 repo setup, CB-5 React app (Tailwind, tokens, font, router, Query, axios, admin layout), CB-45 admin Facilities CRUD screen, CB-46 facility images in the form. |
| **M2** | MVP (Jira CB): CB-11, CB-12, CB-16…19, CB-26, CB-27, CB-33, CB-38, CB-41, CB-42, CB-43. Planned in detail after M1. |

**Gate for M1:** `npm run lint`, `npm test` and `npm run build` pass; against the local backend
the admin creates, edits, deactivates/reactivates a facility and uploads/removes images, on both
390 px and 1440 px.
