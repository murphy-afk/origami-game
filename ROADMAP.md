# ROADMAP.md

Origami game webapp — React + Three.js (client), Express (server), MySQL + Prisma (data).

Rules for this plan (see AGENTS.md): plans are divided into **small sessions**, one session at a time, and commits only with permission.

---

## Session 1 — Project scaffold & tooling

- Init git repo, `.gitignore`, root workspace layout (`client/`, `server/`).
- Create React app (Vite) in `client/`.
- Create Express app (TypeScript) in `server/`.
- Add Prisma package to `server/` with `mysql` datasource placeholder.
- Verify both dev servers start.
- **Deliverable:** empty React page + Express health endpoint running.

## Session 2 — Prisma schema & database

- Connect to a **local MySQL** server (no Docker yet — keep everything local).
- Write initial Prisma schema: `User`, `Progress`, `Fold` models.
- Run first migration, generate client.
- Seed script with sample data.
- **Deliverable:** migrations apply cleanly, client can query DB.

## Session 3 — Express API basics

- Express app structure: routes/, controllers/, services/.
- Health + version routes.
- Error handling middleware, CORS, env config (`dotenv`).
- Basic input validation setup (zod or similar).
- **Deliverable:** testable API endpoints returning JSON.

## Session 4 — Auth (minimal)

- Register / login endpoints using the `User` model.
- Password hashing, JWT issue/verify middleware.
- Protected route example.
- **Deliverable:** can register and call a protected endpoint.

## Session 5 — Three.js scene bootstrap

- React + Three.js setup (`@react-three/fiber` or raw three, decide here).
- Basic camera, lights, resize handling.
- Placeholder interactive object (a flat paper plane) in the scene.
- **Deliverable:** rotating paper object in browser.

## Session 6 — Paper/fold model

- Data model for a sheet: vertices, faces, fold edges.
- Pure functions to apply a fold (crease + reflect vertices).
- Unit tests for fold math.
- **Deliverable:** fold a square in half programmatically.

## Session 7 — Folding interaction (client)

- Raycasting to select paper edges/vertices.
- Drag gesture → preview fold line.
- Animate fold execution using Session 6 math.
- **Deliverable:** user folds paper with mouse/touch.

## Session 8 — Level / puzzle definition

- Prisma models + API for levels (target shape, allowed folds, par).
- JSON level format consumed by client.
- Fetch levels list + single level from Express.
- **Deliverable:** one hardcoded level loaded via API.

## Session 9 — Game loop & win condition

- Client state machine: idle → folding → solved.
- Compare folded shape against level target.
- Win feedback UI, reset level button.
- **Deliverable:** complete play loop for one level.

## Session 10 — Progress persistence

- Save completed levels / move counts to `Progress` via API.
- Load progress on login.
- Simple progress screen (list of levels with status).
- **Deliverable:** progress survives reload.

## Session 11 — Polish & UI shell

- React layout: menu, level select, game view.
- Basic styling (CSS modules or plain CSS — no Prettier).
- Loading and error states for API calls.
- **Deliverable:** navigable app shell.

## Session 12 — Deployment prep (moved to the end — local-only until now)

- Add `docker-compose.yml` for a reproducible database (only now, not before).
- Production build scripts (client static serve from Express or separate).
- Environment variable docs.
- README with setup + migration + run instructions.
- **Deliverable:** `npm run build && npm start` works locally.

> All deployment/container work is deferred to this final session. Earlier sessions run against local MySQL only.

---

### Session sizing rule

If any session above turns out too large while working, **split it into two sessions** before continuing. Never carry an oversized session forward.
