# SafeRoute 44

**A highway-safety awareness dashboard for the NH-44 Jammu–Srinagar corridor.**

SafeRoute 44 brings corridor status, weather context, incident alerts, route
segments, a map, and Traffic Control Unit (TCU) helplines together in one place.
The goal is to help travelers review available road information before setting
out, without having to piece it together from scattered feeds.

> **Safety note:** SafeRoute 44 is an informational project, not an official
> traffic authority or emergency service. Reports may be delayed or incomplete.
> Always confirm current conditions with official TCU channels before traveling;
> call local emergency services when needed.

[Open the live application](https://safe-route-44.vercel.app/)

## Screenshots

<details>
<summary>View the home page, dashboard, and route explorer</summary>
<br />
<p align="center">
  <a href="docs/screenshots/home.png"><img src="docs/screenshots/home.png" alt="SafeRoute 44 home page with corridor status and sector information" width="30%" /></a>
  <a href="docs/screenshots/dashboard.png"><img src="docs/screenshots/dashboard.png" alt="SafeRoute 44 dashboard with alerts and TCU helplines" width="30%" /></a>
  <a href="docs/screenshots/navigate.png"><img src="docs/screenshots/navigate.png" alt="SafeRoute 44 route explorer with route alerts and map" width="30%" /></a>
</p>
</details>

## What it does

- Shows an NH-44 corridor report with road status, weather, advisories, and
  reported hazards.
- Lets signed-in travelers choose two corridor stops and inspect alerts on the
  selected route, alongside a map.
- Breaks the highway into sectors for focused condition summaries.
- Provides TCU contact numbers with tap-to-call and copy actions.
- Offers registration, sign-in, a protected dashboard and profile, and rotating
  refresh-token sessions.

The backend asks Gemini through Google Vertex AI to search for current
corridor-related information. It validates the structured report, scores source
confidence, and saves snapshots and alerts in PostgreSQL. Recent reports are
reused; AI refreshes have a 20-minute corridor-wide cooldown, with a database
lock to avoid duplicate concurrent fetches.

The home-page “Get Alerts” form currently displays a local confirmation only;
it does not subscribe contacts to outbound notifications.

## Project structure

```text
backend/             Express API, PostgreSQL access, authentication, and AI reports
frontend/            Next.js web application
docs/screenshots/    README product screenshots
```

## Requirements

- Node.js 22 or later
- npm
- PostgreSQL
- A Google Cloud project with Vertex AI enabled and credentials available to the backend

## Configuration

Create `backend/.env`:

```env
DATABASE_STRING=postgresql://USER:PASSWORD@HOST:5432/DATABASE
JWT_ACCESS_TOKEN_SECRET=replace-with-a-long-random-secret
JWT_REFRESH_TOKEN_SECRET=replace-with-a-different-long-random-secret
GOOGLE_CLOUD_PROJECT=your-google-cloud-project-id
GOOGLE_APPLICATION_CREDENTIALS=/absolute/path/to/google-cloud-credentials.json
CLIENT_URL=http://localhost:3000
```

The Google credentials file must be kept private and must not be committed. Configure Google Application Default Credentials in your environment if you do not use a credentials file.

Create `frontend/.env.local`:

```env
API_URL=http://localhost:2122
```

`API_URL` is used by the Next.js rewrite and session proxy to reach the backend. Set it to the backend origin without a trailing slash or path suffix such as `/api`; the rewrite appends the requested API path. The backend listens on port `2122`; the frontend development server defaults to port `3000`.

For a public judge demo, optionally set `NEXT_PUBLIC_DEMO_USERNAME` and `NEXT_PUBLIC_DEMO_PASSWORD` in Vercel to show copyable demo credentials on the login page. These values are public in the built frontend; use a dedicated, rotated demo account without sensitive data.

## Getting started

1. Create a PostgreSQL database and configure both environment files above.
2. Install backend dependencies and initialize the database:

   ```bash
   cd backend
   npm install
   npm run db:migrate
   ```

   The migration creates the account and route-report tables and seeds the NH-44 corridor and waypoints.

3. In a second terminal, install and start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. In a third terminal, start the backend:

   ```bash
   cd backend
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Deploying the backend to Render

Configure the Render service with these settings:

- **Root Directory:** `backend`
- **Build Command:** `npm ci --include=dev && npm run build && npm prune --omit=dev`
- **Start Command:** `node dist/main.js`

The build command installs dependencies from the lockfile, including TypeScript and its type packages, before compiling, then removes development-only packages. Configure the backend environment variables in Render; the start command runs the compiled server without requiring a local `.env` file.

## Pages

- `/` — corridor overview and sector breakdown
- `/navigate` — route selection, route alerts, and map
- `/register` and `/login` — account registration and sign-in
- `/dashboard` — protected corridor report and helplines
- `/profile` — protected account information

## API

The frontend proxies `/api/*` requests to the backend using `API_URL`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/auth/signup` | Register an account |
| `POST` | `/auth/signin` | Sign in and set session cookies |
| `GET` | `/auth/me` | Get the current signed-in user |
| `POST` | `/auth/refresh` | Rotate session and refresh cookies |
| `POST` | `/auth/logout` | Sign out and clear session cookies |
| `GET` | `/routes/route-status?from=jammu&to=srinagar` | Get the report for a route |

Route status requires an authenticated session. Add `&refresh=true` to request a fresh report when the cooldown permits; otherwise, the backend serves a recent database snapshot. Requests arriving while a report is being generated may receive HTTP `429` with a `Retry-After` header.

## Scripts

Run these from the corresponding project folder.

**Backend**

| Command | Description |
| --- | --- |
| `npm run dev` | Run the API with TypeScript watch mode |
| `npm run build` | Compile TypeScript into `dist/` |
| `npm start` | Run the compiled API |
| `npm run db:migrate` | Create tables and seed route data |
| `npm run db:reset` | Drop application tables (**destructive**) |

**Frontend**

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production application |
| `npm start` | Start the production application |
| `npm run lint` | Run ESLint |
