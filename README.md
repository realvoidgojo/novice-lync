# NoviceLync

NoviceLync is a collaboration and mentorship platform for students, mentors, and educational institutions. It helps learners find teammates, work on projects, share progress, and connect with mentors through a web app with Android and iOS support.

## What it includes

- **Student workspace:** project and team management, milestones, dashboards, achievements, and certifications.
- **Community and events:** discover or join communities, submit communities for review, and browse or join events.
- **Connections and messaging:** find peers, send connection requests, and chat in real time. The backend also provides device-key registration and encrypted-key backup endpoints.
- **Mentor tools:** review teams, view GitHub-based progress, add notes to weekly logs, and generate progress summaries and reviews with Gemini.
- **Institution and admin tools:** manage users, communities, certifications, achievements, domains, and dashboard analytics.
- **GitHub integration:** connect repositories and view commits, branches, contributors, and repository insights.

## Tech stack

| Area | Technologies |
| --- | --- |
| Web client | React 18, TypeScript, Vite, React Router, TanStack Query |
| UI | Tailwind CSS, Radix UI (shadcn-style components), Lucide, Recharts |
| Mobile | Capacitor for Android and iOS |
| API | Node.js, TypeScript, Express 5, Socket.IO |
| Database | PostgreSQL, Prisma 7 |
| Integrations | GitHub App / Octokit, Google Gemini, Supabase, Upstash Redis |

The repository is split into `frontend/` and `backend/`. The frontend is configured for Netlify (`frontend/netlify.toml`); the backend exposes its API under `/api` and listens on port `5000` by default.

## Requirements

- Node.js and npm (use a Node version supported by the installed Vite and TypeScript packages)
- PostgreSQL
- API credentials for the integrations you plan to use (for example GitHub App credentials and `GEMINI_API_KEY` for GitHub features and AI-generated summaries)

## Local development

### 1. Configure and start the backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set at least:

- `DATABASE_URL` — PostgreSQL connection string used by the application.
- `JWT_SECRET` — replace the example value with a long, random secret.
- `PORT` — optional; defaults to `5000`.
- `FRONTEND_URL` — set to `http://localhost:8080` for local development.

Set `DIRECT_URL` as well if your Prisma CLI/database setup needs a direct database connection. Configure optional integration credentials in `.env` as needed; do not commit real credentials.

Then create/update the local database schema and start the API:

```bash
npm run db:push
npm run dev
```

The API is available at `http://localhost:5000/api`; `http://localhost:5000/health` is a health check. To load the sample data, run `npm run seed` from `backend/` after configuring the database.

### 2. Configure and start the frontend

In another terminal:

```bash
cd frontend
npm install
cp .env.example .env
```

Set the local API URL in `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api
VITE_BACKEND=http://localhost:5000
```

Start the Vite development server:

```bash
npm run dev
```

Open `http://localhost:8080`. The frontend uses port `8080` in its Vite configuration. Values prefixed with `VITE_` are included in the client bundle, so never put private keys or other server secrets in them.

## Useful commands

Run these from their respective package directories:

| Directory | Command | Purpose |
| --- | --- | --- |
| `frontend/` | `npm run dev` | Start the Vite development server |
| `frontend/` | `npm run build` | Build the web client into `dist/` |
| `frontend/` | `npm run lint` | Run ESLint |
| `frontend/` | `npm run preview` | Preview a production build |
| `backend/` | `npm run dev` | Run the API with watch mode |
| `backend/` | `npm run build` | Generate Prisma client, deploy migrations, and compile TypeScript |
| `backend/` | `npm run start` | Start the compiled API |
| `backend/` | `npm run db:push` | Apply the Prisma schema to the configured database |
| `backend/` | `npm run seed` | Load sample database records |
| `backend/` | `npm run studio` | Open Prisma Studio |

## Mobile builds

The frontend includes Capacitor configuration and native `android/` and `ios/` projects. After building the web app, use the [Capacitor CLI](https://capacitorjs.com/docs/cli) to sync the generated `dist/` assets and open the platform project. Native builds require the respective Android or iOS toolchains.
