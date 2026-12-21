# PulseWatch

PulseWatch is a MERN uptime monitor with a private workspace, automatic incidents, alert channels, and a public status page.

## Technologies

- MongoDB and Mongoose for persistent data and model validation.
- Node.js and Express for the API, with Zod request validation and JWT cookie authentication.
- React and Vite for the workspace and public status page, with Recharts for response-time history.
- `node-cron` for scheduled checks, Nodemailer for optional email alerts, and Jest/Supertest for backend tests.

## Features

- Register and sign in with a protected, HTTP-only session cookie.
- Create, edit, pause, resume, manually check, and delete HTTP/HTTPS monitors.
- Store status code, response time, success state, and check timestamp for each run.
- Open incidents after three consecutive failures, resolve them on recovery, record downtime, and add notes.
- Send incident notifications to Discord webhooks or configured email recipients.
- View monitor health, uptime summaries, response-time charts, and incident history in the dashboard.
- Share a public status page showing public monitors, uptime, and recent incidents.

## Architecture

- `backend/src/routes/` maps API paths to controllers; `controllers/` handles HTTP input/output.
- `backend/src/services/` contains monitoring, incident, and alert logic; `jobs/` runs the scheduler.
- `backend/src/models/` defines User, Monitor, CheckResult, Incident, and AlertChannel collections.
- `backend/src/middleware/` handles authentication, request validation, and consistent errors.
- `backend/tests/` contains Jest/Supertest API and model tests.
- `frontend/src/features/` contains auth, dashboard, monitor, incident, alert, and status views; `api/` contains the credentialed API client.

## Run locally

Requirements: Node.js 20.19+ and MongoDB 7+.

1. Copy `backend/.env.example` to `backend/.env`, replace the Atlas URI placeholders in `MONGODB_URI` (or use `mongodb://127.0.0.1:27017/pulseWatcher` for local MongoDB), and set a random `JWT_SECRET` with at least 32 characters.
2. Start MongoDB if using a local URI. In one terminal, enter `backend`, run `npm install`, then run `npm run dev`.
3. In another terminal, enter `frontend`, run `npm install`, then run `npm run dev`.
4. Open `http://localhost:5173`. Swagger UI is at `http://localhost:4000/api/docs`.
5. For sample workspace data, run `npm run seed` in `backend`.

The demo account is `demo@pulsewatch.dev` with password `PulseWatch123!`. Seed data is rebuilt each time the seed command runs. Change the demo password before using a shared deployment.

## Docker

Run `docker compose up --build`, then open `http://localhost:4000`. Compose uses its local MongoDB container by default; set `MONGODB_URI` in the shell or a root `.env` file to use Atlas. Set `JWT_SECRET` before exposing the service outside a local demo, and set `COOKIE_SECURE=true` when serving through HTTPS.

## API overview

All routes are prefixed with `/api/v1`. Authentication uses a signed, HTTP-only session cookie.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Account and session management |
| GET | `/auth/me` | Restore the current session |
| GET, POST | `/monitors` | List and create monitors |
| GET, PATCH, DELETE | `/monitors/:id` | Read, update, and remove an owned monitor |
| POST | `/monitors/:id/check` | Run a manual check |
| GET | `/monitors/:id/checks` | Read check history |
| GET | `/incidents` | List incident history |
| PATCH | `/incidents/:id` | Update incident notes |
| GET, POST, DELETE | `/alerts`, `/alerts/:id` | Manage Discord and email destinations |
| GET | `/status/:slug` | Read public monitor status |

Monitor checks run on minute boundaries and honor each monitor's interval. Requests have timeouts, redirects are limited, and private network destinations are blocked unless explicitly enabled outside production. Three consecutive failures open an incident; a successful check resolves it. Check history expires after 90 days.

Discord webhooks work as soon as a Discord channel is configured. Email channel delivery additionally needs `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS` set in the backend environment.

## Development checks

```powershell
cd backend
npm test
cd ../frontend
npm run build
npm run lint
```

The backend tests use Jest, Supertest, and an in-memory MongoDB instance. API docs are served from `backend/src/docs/openapi.js` and rendered at `/api/docs`.

## Code0 development activities

Code0 was used during planning and implementation. I reviewed the generated code and verified the outcomes independently:

| Activity | How Code0 helped | Independent verification and outcome |
| --- | --- | --- |
| Project structure and API planning | Helped turn the prompt into a backend/frontend structure and an initial route plan. | Compared the planned routes with the implemented Express routers and OpenAPI document; the implemented monitor, incident, alert, auth, and status routes are documented. |
| Backend foundation | Generated the initial MongoDB models, authentication flow, and validation/error middleware. | Ran the Jest/Supertest suite and inspected the model constraints. The final suite passed 12 tests, covering auth, monitor ownership, checks, and incident recovery. |
| Frontend auth and workspace shell | Built the initial login/register screens, cookie session handling, navigation shell, and page placeholders. | Connected the monitor, incident, alert, and status views to the API, then ran the Vite production build and ESLint; both passed. |

## Screenshots and demonstration

The screenshots below were captured from the running local app using the seeded demo account. The public status URL is printed by the seed command because each account receives a generated slug.

### Dashboard

![PulseWatch dashboard](docs/screenshots/pulsewatch-dashboard.png)

### Monitor detail and check history

![PulseWatch monitor detail](docs/screenshots/pulsewatch-monitor-detail.png)

### Public status page

![PulseWatch public status page](docs/screenshots/pulsewatch-public-status.png)

## Known limitations

- Email alerts require working SMTP settings. Discord alerts can be configured directly in the app.
- Seeded check history is sample data; ongoing uptime percentages come from real scheduled checks.
- The scheduler overlap guard is process-local. Running multiple backend replicas may duplicate scheduled checks.
- The app currently provides one public status page per account, with visibility controlled per monitor.
