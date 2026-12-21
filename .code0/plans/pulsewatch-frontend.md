# PulseWatch frontend auth and dashboard shell

## Context

The frontend is still the Vite React starter. The backend phase added cookie-based registration, login, session, and logout routes, but monitor, incident, and alert APIs are not available yet.

## Goal

Replace the Vite starter with a responsive PulseWatch frontend. Wire registration, login, session restore, and logout to the existing cookie-based auth API, and add the dashboard shell and clear placeholder states for monitor, incident, alert, and public status views. Monitor and incident behavior and data fetching remain out of scope until their backend APIs exist.

## Scope and files

- `frontend/index.html`: set the PulseWatch document title and metadata.
- `frontend/vite.config.js`: proxy `/api` to the backend on port 4000 during development.
- `frontend/src/main.jsx` and `frontend/src/App.jsx`: mount auth state and render routes without adding a routing dependency.
- `frontend/src/index.css` and `frontend/src/App.css`: replace starter styles with the responsive product layout and auth screens.
- Add `frontend/src/api/client.js` for credentialed API requests and typed-by-convention errors.
- Add `frontend/src/app/` for navigation and the authenticated application shell.
- Add `frontend/src/features/auth/` for login/register forms and session state.
- Add dashboard, monitor, incident, alert, and public status views under `frontend/src/features/` and `frontend/src/pages/`; show empty or unavailable states where the backend routes are not implemented.

## Existing and proposed API paths

Use the existing `/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/logout`, and `/api/v1/auth/me` routes. Reserve `/api/v1/monitors`, `/api/v1/monitors/:id/checks`, `/api/v1/incidents`, `/api/v1/alerts`, and `/api/v1/status/:slug` for later backend phases; this frontend phase will not call those unavailable routes or fabricate monitor data.

## Steps

1. Add the API client and auth provider for the existing cookie-auth endpoints.
2. Build responsive login and registration screens with pending and error states.
3. Build the signed-in navigation shell and dashboard, monitor, incident, alert, and status placeholders.
4. Add the Vite `/api` development proxy and update the document metadata.
5. Run `npm.cmd run build` from `frontend`.

## Verification

Run `npm.cmd run build` from the `frontend` directory. A successful Vite production build confirms the client modules and assets compile together.

## Tests

No test files or test dependencies are added in this UI phase. Use the existing frontend production build as the verification check.

## Risks

- Auth requests must include credentials so the HTTP-only session cookie reaches the backend through Vite's same-origin proxy.
- Monitor, incident, and alert APIs do not exist yet, so their screens must state that data is unavailable instead of showing invented values.
- Client-side navigation must handle browser back and forward without a router dependency.

## Rollback

Restore the frontend starter files and Vite config, then remove the added `frontend/src/api`, `frontend/src/app`, and feature/page files.

## Done when

The login and registration screens use the backend auth contract, a signed-in user can restore and clear their session, the responsive shell exposes the approved product sections with honest unavailable states, Vite proxies `/api`, and the frontend build succeeds.
