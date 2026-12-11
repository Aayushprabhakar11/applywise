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

1. Copy `.env.example` to `.env` in the project root. In PowerShell, run `Copy-Item .env.example .env`. Both Vite and the API load this root-level file. `.env` is intentionally excluded from Git because it can contain secrets; create your own local copy rather than expecting it in a clone.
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

If the browser displays “Failed to fetch,” make sure the API is running and the health check responds. `CLIENT_ORIGIN` must exactly match the frontend address in the browser; use `http://localhost:5173` with the default setup and do not mix `localhost` with `127.0.0.1`.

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

![Applywise desktop dashboard showing application totals and two entries](./screenshots/dashboard-preview.png)

This desktop screenshot shows the dashboard with application totals and two entries. Follow the setup steps above to try the application locally. A hosted demo is not available yet.

## AI development experience — Code0

The public repository is [github.com/Aayushprabhakar11/applywise](https://github.com/Aayushprabhakar11/applywise). I used the Code0 VS Code extension (v2.3.2) with Copilot CLI for these development tasks:

1. **Understand API ownership:** Asked Code0 to trace the Express request flow, JWT authentication, and application ownership scoping. I checked its explanation against the app, auth middleware, and application routes; the explanation matched the implementation.
2. **Harden deadline validation:** Asked Code0 to review validation edge cases, including partial updates and invalid field types. I independently confirmed that JavaScript can normalize impossible calendar dates, added rejection for invalid `YYYY-MM-DD` dates and an API regression test for `2025-02-30`, then ran the backend tests (2 passed).
3. **Verify status statistics:** Asked Code0 to trace status counts and upcoming-deadline behavior. I checked the user-scoped aggregation and its MongoDB-backed integration assertions, including the seven-day deadline count and invalid timezone-offset handling; the backend tests passed (2 passed).

I reviewed the suggestions and verified the resulting behavior rather than treating generated output as proof. The [`CODE0_LOG.md`](./CODE0_LOG.md) contains the fuller prompt summaries, independent checks, and outcomes. The official npm CLI package is pinned to `1.0.123`, matching Code0 v2.3.2's expected protocol; `COPILOT_AUTO_UPDATE=false` prevents its auto-update from switching to an incompatible version.

## Known limitations

- No password reset, email verification, or social sign-in.
- No application search, pagination, reminders, or calendar integration.
- The browser stores the bearer token in `localStorage`; use HTTPS in production and consider an httpOnly-cookie session for a higher-security deployment.
- The hosted service and live database still need to be configured.
