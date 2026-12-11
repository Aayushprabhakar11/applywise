# Code0 development log

## Current status

The Code0 extension is installed. Its version 2.3.2 expects Copilot CLI `1.0.123` (protocol 4), and the official `@github/copilot` npm package is installed globally at that version. The CLI auto-update can run `1.0.125` instead; setting `COPILOT_AUTO_UPDATE=false` was verified to run the pinned `1.0.123`.

The VS Code user setting `code0.providerPaths.copilot` points to the npm loader, and `COPILOT_AUTO_UPDATE=false` is set in the user environment. Copilot CLI device authorization completed successfully, and Code0 was used for the development tasks below.

## Completed Code0 development tasks

1. **API request flow and ownership scoping.** Prompt summary: trace the Express API flow, Bearer JWT authentication, and ownership scoping for application routes. Code0 read `server/src/app.js`, `server/src/middleware/auth.js`, and `server/src/routes/applications.js`; its call-hierarchy lookup for `requireAuth` returned no callers. Independently checked those files in the local checkout: `app.js` mounts the auth and applications routers, `requireAuth` verifies the token and sets `req.userId`, and application reads and writes filter or assign records by that user. The explanation matched the implementation; no code change or test was needed.

2. **Application-validation edge behavior.** Prompt summary: inspect application request-validation edge cases, including partial updates and invalid field types. Code0 read `server/src/utils/validation.js` and `server/test/api.test.js`, which led to checking how date-only deadlines are parsed. Independent inspection confirmed that JavaScript date parsing can normalize an impossible calendar date such as `2025-02-30`. Updated the validator to reject invalid `YYYY-MM-DD` dates and added an API regression assertion. `npm test --prefix server` passed: 2 tests, 0 failures.

3. **Status counts and MongoDB integration coverage.** Prompt summary: trace the status-count endpoint, its MongoDB aggregation, and due-soon behavior. Code0 read the relevant route and integration-test code. Independently checked that the endpoint scopes status aggregation and due-soon counts to the authenticated user, while the test creates an application due seven days ahead and asserts the resulting counts and rejection of an out-of-range timezone offset. `npm test --prefix server` passed: 2 tests, 0 failures.
