# Phase 0 — Foundations

> **What this lesson covers:** how the project is organized, how the backend and frontend start up, how a request travels from the browser to the database and back, and how the design system and light/dark mode work.
>
> **How to read it:** start with §1 and §2 for the big picture. Each later section zooms into one part. 🧭 boxes explain decisions (why, essential or optional, alternatives, and a one-line interview answer).

---

## 1. The big picture: what Phase 0 is

Building a website is like building a house. Before any room is furnished, you need a **foundation**, **plumbing** and **wiring** that every room will use. Phase 0 is that foundation. It has no courses or accounts yet. What it does have:

| What exists now                                                                               | Why it matters later                                    |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| A project structure with three parts: website, API, shared code                               | Every future feature has a clear place to live          |
| Quality tools: type checking, linting, formatting, automated tests                            | Mistakes are caught in seconds, not by users            |
| A backend that starts safely, checks its settings, connects to MongoDB and reports its health | Every future feature is a new route on this same server |
| A design system: colors, font, spacing, buttons, cards                                        | Every future page looks consistent automatically        |
| **Light and dark mode with a one-click switch**                                               | Works on every page we will ever add                    |
| The first full trip: browser → API → database → browser                                       | The pattern every feature follows                       |

**What you can see right now** at http://localhost:5173:

- The home page, with the brand promise
- The theme switch (moon/sun icon, top right)
- A status line in the footer: **All systems normal**. That small line is real: the website asked the API, the API asked MongoDB, and the answer travelled back
- `/design`: the living design system page (development only)
- Any wrong address (try `/abc`) shows a friendly "page not found" page

---

## 2. The map: how the project is organized

```
meridian/
├─ apps/
│  ├─ web/          ← FRONTEND: what runs in the browser (React)
│  └─ api/          ← BACKEND: the server (Express + MongoDB)
├─ packages/
│  └─ shared/       ← code BOTH sides use (validation rules, types, constants)
├─ docs/            ← the plan and these lessons
├─ package.json     ← the "control panel" of the whole project
├─ .env             ← secret settings (never shared, never in Git)
└─ …config files    ← rules for the quality tools
```

The three code folders are called **workspaces**: separate sub-projects living in one **repository** (one project folder whose history is tracked by Git). This layout is a **monorepo**.

How they relate:

```
          apps/web  ──────HTTP requests──────▶  apps/api ──▶ MongoDB
              │                                     │
              └──────────▶ packages/shared ◀────────┘
                     (both import the same rules)
```

> 🧭 **Decision: monorepo with npm workspaces**
>
> - **Why:** frontend and backend must agree on data shapes. In one repository, a change to a shared rule updates both sides in the same moment, and one command (`npm run dev`) starts everything.
> - **Essential?** Optional. Separate repositories also work.
> - **Without it:** you would publish the shared code as a package and update it in two places. Mismatches between frontend and backend would be more likely.
> - **Alternatives:** separate repositories; monorepo tools like Turborepo or Nx (useful at large scale, unnecessary here); pnpm workspaces instead of npm (faster, one more tool to learn).
> - **In an interview:** "A monorepo with npm workspaces lets the client and server share Zod schemas and types from one source of truth, with one install and one dev command."

---

## 3. The project root: the control panel

### `package.json`

Every JavaScript project has a `package.json`. It names the project, lists the **packages** (reusable code written by others) it depends on, and defines **scripts**: short names for longer commands.

```json
"workspaces": ["packages/*", "apps/*"],
"scripts": {
  "dev": "concurrently … api … web",
  "check": "npm run typecheck && npm run lint && npm run format:check && npm run test"
}
```

- `workspaces` tells npm that the folders under `apps/` and `packages/` are sub-projects. npm installs all their packages into one shared `node_modules` folder (where downloaded packages live) and links the workspaces together. That is how `apps/api` can `import … from '@meridian/shared'`.
- `npm run dev` uses **concurrently** to start the API and the website at the same time in one terminal, with colored labels (`[api]`, `[web]`).
- `npm run check` runs every quality check in a row. It is the command to run before saving work.

### `package-lock.json`

Records the **exact** version of every package that was installed. Anyone who runs `npm install` later gets the exact same versions, so "it works on my machine" also means it works on theirs. It is generated automatically; we never edit it by hand.

### `.env` and `.env.example`

**Environment variables** are settings given to a program from outside its code, such as the database address. Locally they are stored in `.env`.

- `.env` holds your real values. It is listed in `.gitignore`, so it is **never** saved to Git. Later it will hold secret keys.
- `.env.example` is the same list without secret values. It _is_ in Git, so a new developer knows which settings exist.

> 🧭 **Decision: configuration from the environment, not from code**
>
> - **Why:** the same code runs on your laptop, in tests and in production, each with different settings. Secrets never end up in the code history, where they could leak.
> - **Essential?** Essential for secrets; best practice for everything else. It is one of the "Twelve-Factor App" principles (a well-known list of rules for building online services).
> - **In an interview:** "Config lives in environment variables, validated at start-up, so the app fails fast with a clear error instead of misbehaving later."

### `.gitignore`

A list of things Git must not track: `node_modules` (re-downloadable), `dist` (rebuildable), `.env` (secret), `storage/` (uploaded files).

### `tsconfig.base.json`

Settings for **TypeScript** (JavaScript plus types). The important line is `"strict": true`: TypeScript checks as carefully as it can. We also turned on `noUncheckedIndexedAccess`, which makes us handle the case "this list item might not exist", which is a very common source of crashes.

Each workspace has a small `tsconfig.json` that **extends** (inherits) this base and adds what is specific to it. For example, the website adds the browser's built-in features (`DOM`), and the API adds Node.js's.

### Quality tools: Prettier, ESLint, EditorConfig

| File                              | Tool                    | What it does                                                                                       |
| --------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------- |
| `.prettierrc.json`                | **Prettier**            | Formats code automatically: quotes, spacing, line length. Nobody argues about style.               |
| `eslint.config.js`                | **ESLint**              | Reads code and flags likely bugs: unused variables, broken React rules, mixing up types and values |
| `.editorconfig`, `.gitattributes` | Editor and Git settings | Same indentation and line endings on Windows, Mac and Linux                                        |

> 🧭 **Decision: automated formatting and linting from day one**
>
> - **Why:** they catch whole groups of mistakes in seconds and keep code consistent, which matters when a project grows or a team joins.
> - **Essential?** Optional (the site runs without them). For professional quality, expected.
> - **Alternatives:** Biome (one fast tool doing both jobs; newer, smaller ecosystem).

---

## 4. The shared package: one set of rules for both sides

`packages/shared/src/` contains:

- `app.ts`: product constants such as `APP_NAME = 'Meridian'` and `API_PREFIX = '/api/v1'`. Rename the product here, and both apps follow.
- `api.ts`: **Zod schemas**: descriptions of what valid data looks like. For example, the health answer must have a `status` that is exactly `'ok'` or `'degraded'`.

```ts
export const healthSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  database: z.enum(['connected', 'disconnected']),
  …
});
export type Health = z.infer<typeof healthSchema>;
```

That last line is the clever part. `z.infer` turns the runtime rule into a TypeScript **type**, automatically. So one definition gives us **two** protections:

1. **At runtime** (while the program runs), `healthSchema.parse(data)` checks real data and rejects anything wrong.
2. **While writing code**, the `Health` type makes the editor warn us if we use the data incorrectly.

The backend uses the type to build its answer; the frontend uses the schema to check what it receives. They can never drift apart.

---

## 5. The backend: following a request through the files

The backend lives in `apps/api/src/`. The best way to understand it is to follow what happens when it starts, and then when a request arrives.

### 5.1 Start-up: `server.ts`

`npm run dev` runs **tsx**, a tool that runs TypeScript directly and restarts the server whenever a file changes. It starts `server.ts`, which does three things in order:

1. **Load and check the settings** (`config/env.ts`, see 5.2).
2. **Connect to MongoDB** (`db/connect.ts`). If the database cannot be reached within 5 seconds, the server stops with a clear message rather than running half-broken.
3. **Start listening** for requests on port 4000. A **port** is a numbered "door" on a computer. Several programs can run on one computer as long as each uses its own door.

It also sets up a **graceful shutdown**: when the server is asked to stop, it first finishes the requests it is working on, then closes the database connection, then exits. Without this, a learner saving their progress at that exact moment could lose it.

### 5.2 Settings checked at start-up: `config/env.ts`

```ts
const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z.string().startsWith('mongodb').default('mongodb://127.0.0.1:27017/meridian'),
  …
});
```

The same Zod idea, applied to settings. If `.env` contains `PORT=abc`, the server refuses to start and prints exactly what is wrong. This is called **failing fast**: problems appear at the earliest, cheapest moment.

### 5.3 The middleware chain: `app.ts`

`createApp()` builds the Express application as a **chain of middleware**. Middleware are functions that every request passes through, in order, like stations on an assembly line. Each one can inspect the request, add something, or stop it.

```
request arrives
   │
   ├─ 1. helmet()        adds security headers to every answer
   ├─ 2. pinoHttp()      gives the request an ID and logs it
   ├─ 3. express.json()  reads the JSON body (max 100 KB)
   ├─ 4. routes          /api/v1/health → healthRouter
   ├─ 5. notFound        nothing matched → "404 Not Found"
   └─ 6. errorHandler    anything went wrong → one standard error shape
   │
answer sent
```

What each one does, and why:

| Middleware                  | Purpose                                                                                                                                                                                                                        | Without it                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| **Helmet**                  | Adds protective HTTP **headers** (extra information sent with every answer), for example telling browsers not to guess file types, and removing the `X-Powered-By: Express` header that advertises our technology to attackers | The site is more exposed to several well-known attacks                                            |
| **pino-http**               | Logs each request with a unique **request ID**, also returned in the `X-Request-Id` header. If a user reports a problem, the ID finds the exact request in the logs                                                            | Debugging production problems becomes guesswork                                                   |
| **express.json**            | Turns the text body of a request into a JavaScript object. The 100 KB limit stops anyone from sending huge bodies to overload the server                                                                                       | We could not read JSON at all                                                                     |
| **notFound / errorHandler** | Every error, expected or not, becomes `{ "error": { "code", "message" } }`. Unexpected errors are logged in full on the server but shown to users as a calm, general message                                                   | Users could see raw technical errors, and the frontend would have to handle many different shapes |

> 🧭 **Decision: `createApp()` builds the app; `server.ts` starts it**
>
> - **Why:** tests can create the app and send it requests **without** opening a real port or connecting to a real database. That is what makes our API tests fast and reliable.
> - **In an interview:** "I separate app construction from server start-up so the app is testable in isolation with Supertest."

### 5.4 The health route: `modules/health/health.routes.ts`

```ts
healthRouter.get('/', (_req, res) => {
  const database = isDatabaseConnected() ? 'connected' : 'disconnected';
  res
    .status(database === 'connected' ? 200 : 503)
    .json({ status, version, uptimeSec, database, time });
});
```

A tiny endpoint answering "is the server alive, and can it reach the database?". Hosting platforms call it every few seconds and restart the server if it stops answering. **503** is the status code for "service unavailable". We use it when the database is down, so monitoring tools notice.

_Why a `modules/health` folder for one small file?_ Every product area gets its own folder (`modules/auth`, `modules/courses`… in later phases), holding its routes, logic and tests together. This is **grouping by feature**.

### 5.5 The database connection: `db/connect.ts`

Two safety settings, applied to every query in the whole app:

- `sanitizeFilter`: blocks **query injection**, a trick where someone sends `{ "$ne": null }` ("not equal to nothing") instead of a normal value, to make a query match things it shouldn't. For example, logging in without the right password.
- `strictQuery`: ignores query fields that are not part of the data's defined shape.

---

## 6. The frontend: from an empty page to the app

The website lives in `apps/web/`. Follow what happens when you open http://localhost:5173.

### 6.1 Vite serves `index.html`

**Vite** is the development server and build tool. It sends the browser `index.html`, which is almost empty: a `<div id="root">` where the app will be drawn, and one script.

Before anything else, a tiny **theme script** inside `index.html` runs:

```js
var saved = localStorage.getItem('meridian-theme');
var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
if (dark) document.documentElement.classList.add('dark');
```

In words: _"If the person chose a theme before, use it. Otherwise, use the device's light/dark setting."_ `localStorage` is a small storage area inside the browser; `prefers-color-scheme` is how the browser tells a website about the device's setting.

> 🧭 **Decision: apply the theme in a tiny script before the app loads**
>
> - **Why:** React takes a moment to load. If React applied the theme, a dark-mode user would see a white flash first, on every visit. Running these few lines first makes the very first frame correct.
> - **Essential?** Essential for a polished dark mode.
> - **Alternatives:** render on the server with the theme already applied (needs server-side rendering or a cookie); accept the flash (looks unprofessional).
> - **In an interview:** "I apply the theme with a blocking inline script before first paint, so there is no flash of the wrong theme, then React takes over the state."

### 6.2 `main.tsx`: the starting point

`main.tsx` finds `<div id="root">` and draws the app inside it, wrapped in layers:

```
<StrictMode>              extra development-time checks from React
  <Providers>             shared services
    QueryClientProvider     ← TanStack Query: fetching and caching server data
    ThemeProvider           ← the current theme, available everywhere
      <RouterProvider>    which page to show for the current URL
```

A **provider** makes a value or service available to every component inside it, without passing it down by hand through every level. React calls this mechanism **context**.

### 6.3 The router and the layout

`app/router.tsx` is the route table: `/` shows `HomePage`, `/design` shows the design system (development only), and anything else shows `NotFoundPage`. All of them sit inside `PublicLayout`, the visitor frame from ARCHITECTURE.md §6: the top bar, the page in the middle (`<Outlet />` marks where), and the footer.

Details worth noticing in `PublicLayout.tsx`:

- **"Skip to content" link.** Invisible until you press Tab. Keyboard and screen-reader users can jump straight to the content instead of passing the navigation on every page.
- **Navigation links appear only for pages that exist.** "Explore" and "Log in" arrive with their pages in later phases. No link ever leads nowhere.
- The design system page is loaded **lazily**: its code is downloaded only when someone opens it (**code splitting**), and it is left out of production builds completely.

### 6.4 Design tokens and dark mode: `styles/index.css`

This file is the design system in code. Three layers:

```css
:root { --surface: #ffffff;  --ink: #1b1a17; … }   /* 1. light values */
.dark { --surface: #1b1a18;  --ink: #eeebe6; … }   /* 2. dark values  */
@theme inline { --color-surface: var(--surface); … } /* 3. connect to Tailwind */
```

1. **CSS variables** (named values) hold every color for the light theme.
2. When the `<html>` element has the `dark` class, the same names get dark values.
3. `@theme` connects these names to **Tailwind CSS**, so components can write short class names like `bg-surface text-ink`.

So a component written as `<div className="bg-surface text-ink">` is **automatically correct in both themes**. It never needs its own dark-mode code. That is why every page we add from now on supports dark mode for free.

**The theme switch** (`features/theme/`), split into three files, each with one job:

| File                | Job                                                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `theme.ts`          | Plain logic, no React: read, apply and save the theme. Easy to test.                                                                                       |
| `ThemeProvider.tsx` | Holds the current theme for the whole app; if you never chose, it follows the device when its setting changes (for example, automatic dark mode at sunset) |
| `ThemeToggle.tsx`   | The button. Its accessible label says what it will **do** ("Switch to dark theme"), which is what screen-reader users need to hear                         |

When you click: `dark` is added or removed on `<html>` → every token changes at once → a 200-millisecond color fade → the choice is saved in `localStorage`. If your device asks for reduced motion, the fade is skipped.

### 6.5 Components: `components/ui/`

- `button.tsx`: four looks (main saffron, secondary, quiet, danger) and three sizes. `buttonStyles()` is exported separately so that **links** which should look like buttons share exactly the same style. A link and a button are different things for accessibility: a link goes somewhere, a button does something.
- `logo.tsx`: the Meridian mark (a horizon arc crossed by a meridian line), drawn in SVG (_Scalable Vector Graphics_, images described by shapes, so they are sharp at any size and can change color with the theme).

### 6.6 The API client: `lib/api.ts`

The **one** function through which the website will talk to the backend. Later it will also handle "your login expired" by refreshing it silently. Because every request goes through it, that logic is written once. It also turns every failure, including "no internet", into a clear, human message.

---

## 7. The full trip: "All systems normal"

Here is the complete journey behind the small status line in the footer. Every future feature follows this same path.

```
 1. SystemStatus component      useQuery(['health'], fetchHealth)
        │  TanStack Query starts the request, shows "Checking status…"
 2. Browser                      GET http://localhost:5173/api/v1/health
        │
 3. Vite proxy                   forwards /api/* to http://localhost:4000
        │
 4. Express middleware           helmet → request ID + log → JSON reader
        │
 5. healthRouter                 isDatabaseConnected()? → asks Mongoose
        │
 6. MongoDB                      the connection is alive ✔
        │
 7. Response                     200 { "status": "ok", "database": "connected", … }
        │
 8. fetchHealth                  healthSchema.parse(…) checks the answer's shape
        │
 9. SystemStatus                 green dot, "All systems normal"
        │  TanStack Query re-checks every 60 seconds
```

**Step 3 needs a word.** In development, the website runs on port 5173 and the API on port 4000. To a browser, different ports are **different sites**. Browsers restrict how one site can talk to another (a security rule called **CORS**, _Cross-Origin Resource Sharing_) and how login cookies are shared. Vite's **proxy** solves this: the browser only ever talks to port 5173, and Vite quietly forwards `/api` requests to 4000. To the browser, it is one site.

> 🧭 **Decision: a development proxy instead of CORS configuration**
>
> - **Why:** it mirrors production, where the website and API will be served under one address. Login cookies (Phase 1) then work simply and securely.
> - **Alternative:** allow cross-site requests with CORS settings. It works, but it adds configuration, and cookie rules for cross-site requests are stricter and easier to get wrong.

**Try it yourself:** stop MongoDB, wait up to a minute, and the dot turns amber with "Some features are unavailable". Stop the API and it turns red: "Service unavailable". The status line tells the truth.

---

## 8. Tests: proof that it works

`npm run check` runs 8 automated tests (plus type checking, linting and formatting):

| Test file                                          | What it proves                                                                                                                                                                               |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/shared/src/api.test.ts`                  | Shared rules accept correct data and reject wrong data                                                                                                                                       |
| `apps/api/src/app.test.ts`                         | The health endpoint answers in the shared shape; unknown addresses give a standard 404; broken JSON gives a 400 instead of crashing the server; security headers and request IDs are present |
| `apps/web/src/features/theme/ThemeToggle.test.tsx` | One click switches to dark and remembers it; a second click switches back                                                                                                                    |

Tests use **Vitest** (runs tests quickly), **Supertest** (sends fake requests to the API without a real network), and **Testing Library** (clicks buttons the way a user would, finding them by their visible label rather than by internal details).

_Why find buttons by their label in tests?_ If a test finds the theme button by its accessible name "Switch to dark theme", the test **also** proves that the button is understandable to screen-reader users. One test, two guarantees.

---

## 9. Three real problems we hit, and how they were solved

Real projects always hit surprises. How you solve them is often the best thing to talk about in an interview.

**1. Two programs wanted the same port.**
The preview tool that opens the site set an environment variable `PORT=5173` for the website, and the API also read `PORT`, so it tried to use the website's port. The website could not reach the API, and the status line correctly showed "Service unavailable".
_Fix:_ the API now reads its own `API_PORT` first and falls back to `PORT`. Hosting platforms set `PORT` in production, so that still works. The server also now explains clearly if its port is taken, instead of failing silently.
_Lesson:_ settings shared by several programs need unambiguous names.

**2. A red button was hard to read in dark mode.**
In the browser check, the danger button's white text on light red measured too low for comfortable reading in dark mode.
_Fix:_ a new token, `on-danger`: white text in light mode (5.6 to 1), dark text in dark mode (6.3 to 1). Both pass the 4.5 to 1 requirement.
_Lesson:_ dark mode is not just "invert the colors". Every pair needs checking in both themes.

**3. Packages that seemed installed but were not.**
The first install command for a brand-new workspace reported success but did not record the packages. The type checker caught it immediately ("Cannot find module 'helmet'"), and running the install again fixed it.
_Lesson:_ this is exactly why we run automated checks after every step. They turn hidden problems into obvious ones.

---

## 10. Check yourself

Try answering these before reading the answers. They are typical interview questions.

<details><summary>Why does the server check its settings at start-up?</summary>
To fail fast: a wrong or missing setting stops the server immediately with a clear message, instead of causing confusing failures later, maybe in front of users.
</details>

<details><summary>What is middleware? Name three in this project.</summary>
Functions every request passes through, in order, before and after the main handler. Helmet (security headers), pino-http (logging with request IDs), express.json (reads JSON bodies). Also notFound and errorHandler at the end.
</details>

<details><summary>How does one Zod schema protect us twice?</summary>
At runtime, parse() rejects invalid data. At development time, z.infer produces a TypeScript type, so the editor flags incorrect use of that data.
</details>

<details><summary>Why doesn't a dark-mode user see a white flash?</summary>
A tiny inline script in index.html applies the saved or device theme before the page is first drawn, before React even loads.
</details>

<details><summary>Why does every component work in dark mode without extra code?</summary>
Components use color tokens (CSS variables) instead of fixed colors. The tokens change value when html has the "dark" class.
</details>

<details><summary>Why is there a proxy in the Vite configuration?</summary>
So the browser sees the website and the API as one site during development. That avoids cross-site (CORS) configuration and keeps cookie-based login simple, just like production.
</details>

---

## 11. What's next: Phase 1, Accounts

Phase 1 adds sign-up, login, logout, email verification, password reset, profiles and roles. You will learn how passwords are stored safely (hashing), how a website remembers who you are (cookies and tokens), and how forms validate input with friendly messages. The **sidebar app frame** for signed-in users arrives then too, since it only makes sense once people can sign in.
