# Applywise

Applywise is a job and internship application tracker for students and early-career job seekers. It keeps company details, application status, notes, and deadlines together so the next follow-up is easier to manage.

## Features

- Register and sign in with a hashed password and signed JWT.
- Create, edit, filter, and delete job applications.
- Track Applied, Interview, Offer, and Rejected statuses.
- See application totals and upcoming deadlines at a glance.
- Keep each account's applications private with user-scoped API queries.
- Get clear validation and API error messages; authentication endpoints are rate limited.
- Responsive dashboard with loading, empty, confirmation, and error states.

## Technology and architecture

- **MongoDB + Mongoose** — persistent users and applications.
- **Express 5 + Node.js** — REST API, validation, authentication, and error handling.
- **React 19 + Vite** — single-page dashboard and account forms.
- **Node test runner + Supertest + mongodb-memory-server** — API integration tests.

```text
Browser (React / Vite :5173)
        │ JSON + Bearer JWT
        ▼
Express API (:5000) ── JWT auth / validation / ownership filters
        │ Mongoose
        ▼
MongoDB (local or Atlas)
```

```text
client/src/                  React app, API helper, responsive styles
server/src/app.js            Express app (exported separately for tests)
server/src/server.js         Environment checks, MongoDB connection, HTTP listener
server/src/routes/           Authentication and application endpoints
server/src/models/           User and application schemas
server/src/middleware/       JWT authentication and central error responses
server/src/utils/            Request validation
server/test/                 API integration tests
```

## Requirements

- Node.js 20.19+ and npm.
- MongoDB locally, or a MongoDB Atlas connection string.

## Setup

1. Copy `.env.example` to `.env` in the project root. Both Vite and the API load this root-level file.
2. Set `MONGODB_URI` to your local MongoDB URL or Atlas connection string.
3. Replace `JWT_SECRET` with a long, unique random value. Do not commit `.env`.
4. Install each package set:

   ```powershell
   npm install
   npm install --prefix server
   npm install --prefix client
   ```

5. Start the API and frontend together:

   ```powershell
   npm run dev
   ```

6. Open [http://localhost:5173](http://localhost:5173), create an account, and add an application. The API health check is at [http://localhost:5000/api/health](http://localhost:5000/api/health).

For production, build the frontend with `npm run build` and start the API with `npm start`. Configure the frontend's `VITE_API_URL`, the server's `CLIENT_ORIGIN`, and both services' environment variables for your deployment host.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Sign in |
| `GET` | `/api/applications` | List applications; optional `?status=Interview` filter |
| `POST` | `/api/applications` | Create an application |
| `GET` | `/api/applications/stats?timezoneOffset=<minutes>` | Application and deadline counts (offset from `Date.getTimezoneOffset()`) |
| `PATCH` | `/api/applications/:id` | Update supplied fields |
| `DELETE` | `/api/applications/:id` | Delete an application |

All application routes require `Authorization: Bearer <token>`. Requests are validated before database writes, and every read or mutation is scoped to the authenticated user.

## Tests

```powershell
npm test
npm run build
```

The API tests cover registration/login, invalid data, unauthenticated access, create/list/filter/update/delete, status counts, and cross-account isolation. The first test run downloads MongoDB 7.0.24 for the in-memory test database; a working network connection is needed initially.

## Screenshots and demo

![Applywise mobile dashboard with sample applications](./screenshots/dashboard-preview.png)

This screenshot was captured from the running app with a temporary in-memory database and sample entries. Follow the setup steps above to try the application locally. A hosted demo is not available yet.

## AI development experience — Code0

Code0 is part of the assessment requirements. **This implementation session did not include a verified Code0 chat or AI-assisted coding interaction**, so no Code0 contribution is claimed below. After Code0 reported that the Copilot CLI was missing, the official `@github/copilot` CLI was installed and `copilot --version` was verified as `1.0.125`; Code0 itself could not be retried because interactive VS Code control was unavailable in this session. Before submission, reload VS Code, confirm Code0 can start the CLI and sign in if prompted, then use Code0 for 3–5 concrete tasks, independently verify each result, and record the real prompts and outcomes in [`CODE0_LOG.md`](./CODE0_LOG.md). Do not present the work in this repository as Code0-assisted until those activities have actually happened.

## Known limitations

- No password reset, email verification, or social sign-in.
- No application search, pagination, reminders, or calendar integration.
- The browser stores the bearer token in `localStorage`; use HTTPS in production and consider an httpOnly-cookie session for a higher-security deployment.
- The hosted service and live database still need to be configured.
- This local Git repository has not been published: GitHub requires an authenticated sign-in before a public repository can be created and pushed.
