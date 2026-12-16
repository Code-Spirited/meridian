# Meridian

A calm, premium online learning platform, built with MongoDB, Express, React and Node.js (MERN) in TypeScript.

- **Plan and architecture:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Lessons, phase by phase:** [docs/learning/](docs/learning/)

## Status

| Phase                                                                                                    | State                                                                 |
| -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 0. Foundations: project set-up, design system, light/dark mode, API health check                         | ✅ Done                                                               |
| 1. Accounts: sign-up/in, sessions and devices, email links, password reset, profile, sidebar             | ✅ Done                                                               |
| 2. Catalog: Explore with search and filters, course and instructor pages, 3 starter courses              | ✅ Done                                                               |
| 3. Learning: free enrollment, lesson player (articles, quizzes), progress, notes, streaks, My Learning   | ✅ Done                                                               |
| 4. Instructor Studio: course builder, article/quiz/video editors, uploads, admin review                  | ✅ Done                                                               |
| 5. Payments: Razorpay checkout, verified payments, purchases, refunds                                    | ✅ Built (connect Razorpay to use)                                    |
| 6. Community: reviews and ratings, wishlist, lesson Q&A, notifications, instructor questions inbox       | ✅ Done                                                               |
| 7. AI tutor: lesson-grounded answers that stream in, Gemini with Groq backup, daily limits               | ✅ Done (needs AI keys in `.env`)                                     |
| 8. Certificates and analytics: PDF certificates, public check page, instructor analytics, admin overview | ✅ Done                                                               |
| 9. Quality and launch: browser journey tests, accessibility, speed, security, hosting set-up             | ✅ Quality done; launch: see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |

## Requirements

- **Node.js 22.15 or newer** (developed on Node 24; the API uses `--use-system-ca`)
- **MongoDB 8** running locally on port 27017 (or any MongoDB address set in `.env`)

## Getting started

```powershell
npm install
```

```powershell
Copy-Item .env.example .env
```

```powershell
npm run seed -w @meridian/api
```

```powershell
npm run dev
```

`seed` loads the starter courses (safe to run again). Then open http://localhost:5173. The footer should say **All systems normal**: that means the website reached the API, and the API reached the database.

## Commands

| Command          | What it does                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------- |
| `npm run dev`    | Starts the API (port 4000) and the website (port 5173), and restarts them when files change |
| `npm run check`  | Runs every quality check: types, lint, formatting, tests                                    |
| `npm test`       | Runs the automated tests only                                                               |
| `npm run e2e`    | Runs the browser journey tests with accessibility scans (own database, ports 4100/5174)     |
| `npm run build`  | Builds the production version of both apps                                                  |
| `npm start`      | Runs the built API                                                                          |
| `npm run format` | Formats all code with Prettier                                                              |

## Project layout

```
apps/web         Frontend: React single-page app (Vite, Tailwind CSS)
apps/api         Backend: Express API connected to MongoDB
packages/shared  Validation rules and types used by both
docs/            Architecture and learning guides
```

## Useful commands for development

- Make an existing account an admin (admins review and publish courses at `/admin/reviews`): `npm run set-role -w @meridian/api -- you@example.com admin`
- Emails (confirmation, password reset) are printed in the API log until `SMTP_URL` is set in `.env`.

## Development-only pages

- `/design`: the living design system (colors, type, buttons, surfaces). It isn't included in production builds.
