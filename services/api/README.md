# API Layer

This directory contains the API layer for the cookbook-mobile app, built on OpenAPI/Swagger code generation.

## Structure

- **`generated/schema.d.ts`** — TypeScript types generated from the OpenAPI spec. Do not edit.
- **`client.ts`** — openapi-fetch client with auth middleware, token refresh, and session expiry handling.
- **`fetchWithTimeout.ts`** — Custom fetch wrapper with configurable timeout.
- **`apiProblem.ts`** — Error mapping (`GeneralApiProblem`, `getGeneralApiProblemFromResponse`).
- **`toApiResult.ts`** — Helpers for mapping responses to `{ kind: "ok" } | GeneralApiProblem`.
- **`wrappers/`** — Thin wrappers per domain (cookbooks, recipes, memberships, invitations, users, images).
- **`index.ts`** — `Api` class and `api` singleton; delegates to wrappers.

## Regenerating Types

When the backend OpenAPI spec changes:

```bash
npm run generate:api
```

This reads from `../SharedCookbook/src/Web/wwwroot/api/specification.json` and writes to `services/api/generated/schema.d.ts`.

## Adding a New Endpoint

1. Update the OpenAPI spec in the SharedCookbook backend (or ensure the spec is up to date).
2. Run `npm run generate:api`.
3. Add a wrapper method in the appropriate `wrappers/*.ts` file.
4. Expose the method on the `Api` class in `index.ts`.
5. If the contract change affects app-facing shapes, update `types/`, query hooks, forms, and screens — see `.cursor/skills/sync-api-client/SKILL.md`.

## Auth and Session Expiry

- **Protected endpoints**: Auth header is injected automatically via the client's auth middleware.
- **Unprotected endpoints**: `/api/Users/login`, `/api/Users/register`, `/api/Users/resendConfirmationEmail`, `/api/Users/forgotPassword`, `/api/Users/resetPassword`, `/api/Users/confirmEmail`.
- **401 handling**: Client attempts token refresh via `POST /api/Users/refresh`, then retries the original request.
- **Session expiry**: Call `api.setSessionExpiredCallback(callback)` during app setup (see `stores/setupApp.ts`). The callback is invoked when refresh fails.

## Recipe drafting

Website import and Apply use the shared client. Social link and recipe photo imports use direct fetch with the stored bearer token and therefore bypass the shared 401 refresh and retry. The import timeout is 35 seconds. Apply uses 45 seconds. Drafting responses fill the form. Saving uses the existing recipe create or update request. [Recipe wrappers](wrappers/recipes.ts)

## Multipart Endpoints

- `uploadImage` uses the shared OpenAPI client with a FormData body serializer and sends the `files` field.
- `extractRecipeFromImage` converts the selection to JPEG and sends one multipart `file`. Native builds attach an Expo File directly. Web attaches a Blob. The API's upload limit is 10 MiB.
