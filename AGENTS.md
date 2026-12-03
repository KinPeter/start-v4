# StartV4

Personal dashboard frontend (notes, documents, birthdays, flights, weather, etc.). Angular 19 with signals, strict TypeScript, SCSS, zoneless change detection. Vue 3 microfrontend for the weather widget.

## Commands

- `npm ci` — install (requires Node >= 22.5.1)
- `npm run start` — dev server on port 4444 (runs `setenv` first, development configuration)
- `npm run start:prod` — same as start but production configuration
- `npm run build` — production build to `dist/` (runs `setenv` first)
- `npm test` — karma + Jasmine, headless Chrome, single run
- `npm run test:watch` — karma in watch mode
- Single spec: `npx ng test --browsers=ChromeHeadless --watch=false --include='**/strings.spec.ts'`
- `npm run lint` — ESLint (must pass pre-commit and CI)
- `npm run format:check` / `npm run format` — Prettier
- `npm run setenv` — regenerate `src/environments/*.ts` from `.env` (see below)

CI runs `format:check -> lint -> build` on push to `main`, then deploys `dist/browser/` via FTP. Husky pre-commit runs `lint && format:check`.

## Environment files (important)

- `.env` (gitignored) holds `PK_API_URL_DEV`, `PK_API_URL_PROD`, `PK_SSO_URL_DEV`, `PK_SSO_URL_PROD`. Missing it means the app builds but points at `undefined` URLs.
- `scripts/setenv.js` generates `src/environments/environment.ts` (PROD) and `environment.development.ts` (DEV) from `.env`. Both are gitignored — never edit or commit them by hand.
- `npm run start` / `build` run `setenv` automatically; bare `ng` commands do not. If environments are missing or stale, run `npm run setenv` first.
- The dev build swaps in `environment.development.ts` via `fileReplacements`; production uses `environment.ts`.

## Architecture

- `src/main.ts` → `src/app/app.config.ts` (zoneless via `provideExperimentalZonelessChangeDetection`, router, HttpClient, AuthInterceptor, all icons) → `AppComponent`.
- Routes (`src/app/app.routes.ts`): `''` → `MainComponent` behind `AuthGuard`; `/auth` → `AuthComponent`; `**` → redirect to `/`.
- `src/app/main/<feature>/` — one folder per widget/feature: `weather`, `notes`, `docs`, `flights`, `birthdays`, `activities`, `translator`, `personal-data`, `shortcuts`, `global-search`, `main-menu`, `settings`. Each has its own component/store/service; shared UI primitives live in `src/app/common/`.
- API layer: `ApiService` (root-provided) wraps HttpClient and prefixes all calls with `environment.PK_API_URL`. Paths come from the `ApiRoutes` enum in `src/app/constants/api-routes.ts`, split into `publicApiRoutes` (no auth, used by `AuthInterceptor`) and `authenticatedApiRoutes`. Do not construct API URLs by hand.
- Auth: `AuthStore` (signals, persisted to localStorage under `StoreKeys` in `constants/constants.ts`), `AuthGuard` redirects unauthenticated users to `/auth`, `AuthInterceptor` attaches the token and handles 401/refresh.
- Weather widget: external Vue app loaded in an iframe (`http://localhost:5173/` in dev, `https://weather.p-kin.com/` in prod), driven via `PostMessengerService`.

## Conventions

- Prefix `pk` everywhere: components `pk-*`, attributes `pk*` (eslint-enforced). Inline templates, inline SCSS, `angular.json` schematic sets these (`inlineTemplate`, `inlineStyle`, `scss`).
- Angular 19 zoneless — no `provideZoneChangeDetection`; do not add zone.js.
- Prettier via `eslint-plugin-prettier`: printWidth 100, single quotes, semicolons, trailing commas es5. Use `npm run format` rather than hand-formatting.
- `strict: true`, `strictTemplates`, `noImplicitReturns` in tsconfig — don't relax compiler options to make a type error go away.
- Tests are karma + Jasmine; only 6 spec files exist today (`src/app/utils/*.spec.ts`, `activities.utils.spec.ts`). Run a single spec by path (see above).
- `dist/` is a build artifact (gitignored); `.env` and generated environment files must stay untracked.
