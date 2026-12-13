# Status

Where the project actually stands, kept up to date as milestones land and issues get fixed.
`docs/DESIGN.md` is the decision record and changes rarely; this file changes often.

_Last updated: 2026-12-13._

## Current work

_None._

## Milestones

| | Scope | Status |
| --- | --- | --- |
| **M0** | Planning: docs, schema v3, contract update, Jira sync (done 2026-11-12: CB-2, 4, 14, 15, 21, 30 edited; CB-44, 45, 46 created) | Done 2026-11-13 (PR #1 merged; openapi also on Confluence "Document swagger", attachment v2) |
| **M1** | Lab 6: CB-2 repo setup, CB-5 React app, CB-45 admin Facilities CRUD screen, CB-46 facility images UI | Done 2026-11-27: CB-2, CB-5 with CB-11 (PR #2, 2026-11-20, DESIGN §5, 1); CB-12 admin area (PR #6); CB-45 admin Facilities (PR #7); CB-46 facility images (PR #8) |
| **M2** | MVP frontend tasks from Jira CB (planned after M1) | In progress: CB-17 calendar (PR #9), CB-18 date panel (PR #10), both merged 2026-11-27; CB-19 facility details (screen 03, PR #13, merged 2026-12-11); CB-27 my bookings (screen 06) and CB-26 booking confirmed (screen 05), 2026-12-11; CB-77 Cypress e2e test login → calendar (Lab 10); CB-33 screen 04 and the simulated payment page (2026-12-13) |

## Bugs found and fixed

- **Frontend, CB-12:** after signing in from a protected page, the app opened `/` instead
  of that page. Cause: `LoginPage` redirected to `/` as soon as the user was set, before the
  submit handler navigated to the saved page. Fix: one redirect, to `location.state.from`
  or `/`.
- **Frontend, CB-78:** after signing out from a protected page, the next login (any user)
  opened that page instead of "Acasă" (admin → `/profil`, Ana → `/admin/facilitati` with
  "Acces interzis"). Found by the Playwright run on the live site (Testiny TR-1). Cause:
  after sign-out `ProtectedRoute` sent the page as `state.from` to `/login`. Fix:
  `AuthContext` keeps a `signedOut` flag set by `logout` and cleared by `login`;
  `ProtectedRoute` drops `from` while it is set. A first fix (navigate to `/login` in
  `logout`) did not work: React Router applies the navigation as a transition, after the
  signed-out render.

## Open issues

- Payment page (CB-33): after a declined payment, "Anulează rezervarea" answers 422
  `CANCEL_WINDOW_PASSED` when the slot starts in under 4 hours, because the captain's free
  cancellation window (backend CB-24) also covers unpaid pending bookings. The user can retry
  the payment, or the hold releases the slot after 10 minutes. Accepted by the owner
  (2026-12-13); not fixed for now.
- Three "edit mode" upload tests in `src/pages/admin/FacilityImages.test.jsx` fail on this
  machine, on an untouched `main` too (seen 2026-12-10, CB-19): in the mocked server,
  Node's form parser fails an assertion on jsdom's `File`. The app itself is not affected.
- `docs/openapi.yaml` (backend): `location` is not marked `nullable` in `Facility` and
  `FacilityInput`, but the API accepts `null` / `''` and returns `null` for an empty location;
  the admin form sends `null`. To fix in the backend contract and sync.
- `docs/openapi.yaml` has 5 lint errors and 6 warnings under `redocly lint` (`nullable-type-sibling` ×3, `struct` ×2, missing 4XX on 4 operations, no license, example server). They were already in the team's original file; the v3 edits added none. To fix in a separate change once the team agrees.

## Still to do

- `TODO(polish)` in `src/pages/admin/useModalBehavior.js`: the drawer and the confirmation
  dialog do not trap focus or give it back to the button that opened them; Escape closes the
  drawer without asking about unsaved changes.
- The production bundle is over Vite's 500 kB warning (520 kB, 163 kB gzipped) since the
  admin screen; splitting the admin routes with `React.lazy` would fix it. Not urgent for a
  local-only app.
- `TODO(CB-31)` in `src/pages/BookingPage.jsx`: screen 05 shows a "QR code not available yet"
  note to the captain of a confirmed booking; the QR image comes with backend CB-31
  (`GET /bookings/{id}/qr`).
- `TODO(CB-29)` in `src/pages/SummaryPage.jsx` and `src/pages/PaymentPage.jsx`: payments go
  through the backend's simulated processor (DESIGN §5, 17); the real provider replaces the
  box. The payment page needs backend CB-30 (branch `feature/CB-30-payments`).
- `src/pages/NotReadyPage.jsx` is unused since CB-33; kept until someone agrees to delete it.
- Screen 03 needs `GET /rules` (backend CB-25, PR #14); against an older backend its limit
  text only says that the limit could not be read.
- The production bundle is 502 kB, just over Vite's 500 kB warning, with the calendar
  (499 kB without CB-18; the date panel itself is loaded on demand). Splitting more routes
  with `React.lazy` would fix it; not urgent for a local-only app.
- Screen 02 leaves out Figma's "Preț / oră" and "Dotări" filters and the "Prioritar" slot
  state, which the API cannot back yet (DESIGN §5, 11).
- `TODO(M2)` in `src/pages/ProfilePage.jsx`: the "Plătește amenda" button on a blocked
  account (needs fine payments) and the "Notificări prin email" switch (nothing stores the
  setting yet); left out instead of shown as fake controls (DESIGN §5, 4).
- CB-41: the Vitest + React Testing Library + MSW setup landed with CB-48; the full booking
  flow tests are still to write. Screens 00 and 01 have no automated tests yet.

## Not yet verified

- Cypress e2e test (CB-77): passes against the Vite dev server and the local API with the demo
  data (2026-12-11); not run against the Docker build (`CYPRESS_BASE_URL=http://localhost:8080`).
- Screens 06 (CB-27) and 05 (CB-26) were only tested with MSW; not opened in a browser, not
  run against the real backend and not compared with Figma by eye. Figma shows three tabs (Viitoare, Trecute, Anulate) and a
  facility image; the task and the API give two tabs (Viitoare, Istoric) and the booking list
  has no image, so both are left out. Screen 05 leaves out Figma's "Adaugă în calendar",
  "Descarcă bilet", "Publică locuri libere", "Invită jucători", "Check-in" and "Gestionează
  echipa" (other tasks, no API use yet); "Anulează" on the screen 06 card is also left out
  (cancelling is on screen 05). Screen 05 shows the deadline from the API's `freeCancelUntil`
  instead of computing it from `GET /rules`.
- Screen 03 was compared with the Figma frames "03" by eye at 390 and 1440 px, against the
  real API, not with the inspector.
- Docker image (CB-52): not built in the dev container (no Docker or nginx). The owner ran the
  stack on 2026-11-27 and logged in; reloading on a client-side route and image upload
  through nginx were not reported. To check: from the backend,
  `docker compose -f docker-compose-alt.yml up -d --build`, then open http://localhost:8080,
  reload on `/admin/facilitati` and upload an image.
- Facility images (CB-46): closing the drawer during a multi-file upload stops the files not
  sent yet (the one in flight still finishes); not checked in the browser. Dropping a file
  outside the drop zone lets the browser open it.
- Admin Facilities (CB-45) compared with the Figma frames by eye at 390 and 1440 px, not with
  the inspector. The time inputs showed AM/PM in the headless browser of the dev container
  (its system locale); a browser set to Romanian should show 24-hour times, not checked.
- Panel 02a was compared with the Figma frames "02a Alege data – mobil / desktop" by eye at
  390 and 1440 px, not with the inspector; keyboard use inside the month grid (arrows) is
  react-day-picker's own and was not tested.
- Screen 02 was compared with the Figma frames "02 Acasă – mobil / desktop" by eye at 390
  and 1440 px, not with the inspector; the phone sport and time menus were checked only in
  tests (native `select`), not on a real phone.
- The reset link was opened from a token made locally, not from a real email (the dev
  container cannot send email); the backend PR #5 lists how to check Ethereal delivery.
- Figma frames were read through screenshots and layer names only (figma.com is blocked by the container network), so exact spacing and sizes still need checking with the Figma inspector during CB-5.
- Screen 09 (and 09b, blocked account) was compared with Figma by eye at 390 px and 1440 px,
  with the seed accounts `ana@campus.test` and `dan@campus.test`.
- Screens 00 and 01 were compared with the Figma frames by eye at 390 px and 1440 px, not
  with the inspector. The seed facilities have no images, so the cards show a placeholder
  until images are uploaded (CB-44, CB-46).
