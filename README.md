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

The public repository is [github.com/Aayushprabhakar11/applywise](https://github.com/Aayushprabhakar11/applywise). Code0 is part of the assessment requirements, but **no Code0 chat or AI-assisted coding activity has been verified for this project**, so none is claimed. The installed Code0 extension version expects Copilot CLI `1.0.123` (protocol 4); the global `@github/copilot` npm package is pinned to `1.0.123`. Its auto-update can run CLI `1.0.125` instead; setting `COPILOT_AUTO_UPDATE=false` was verified to run the pinned version. A `copilot login --device-code` attempt requested browser authorization and was stopped before authorization completed. Code0 therefore still needs to be launched and signed in through VS Code, then used for 3–5 concrete tasks. Record only real prompts, independent checks, and outcomes in [`CODE0_LOG.md`](./CODE0_LOG.md) before submitting.

## Known limitations

- No password reset, email verification, or social sign-in.
- No application search, pagination, reminders, or calendar integration.
- The browser stores the bearer token in `localStorage`; use HTTPS in production and consider an httpOnly-cookie session for a higher-security deployment.
- The hosted service and live database still need to be configured.
