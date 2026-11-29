# WazaSchool Next.js migration

## Runtime

WazaSchool now runs on the Next.js App Router. Use `npm run dev` for local development, `npm run build` for production builds, and `npm start` to run the production server.

The application interface and role-based learner, teacher, admin, and super-admin workspaces remain in `src/`. All 28 API endpoints are implemented as App Router route handlers under `app/api/`. This includes the original Express API and all nine former Supabase Edge Functions. The existing validation, payments, staff and learner provisioning, curriculum, question-bank, AI, audit, and crawler logic now runs in server-only modules under `src/lib/server/`. Former `supabase.functions.invoke` calls now target same-origin Next.js routes through `invokeNextApi`.

## Supabase authentication

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. The browser client uses `@supabase/ssr`. The server client reads and writes Supabase session cookies. `proxy.ts` refreshes sessions on requests. The application verifies the signed-in user on the server before rendering the application shell.

Set `SUPABASE_SERVICE_ROLE_KEY` only in the server environment. Never expose this key through a `NEXT_PUBLIC_` variable.

## Google Meet

Firebase has been removed. Google Meet and Calendar authorization now uses Google Identity Services. Configure `NEXT_PUBLIC_GOOGLE_CLIENT_ID` and authorize the requested Meet and Calendar scopes in the Google Cloud project.

## Competency thresholds

The default EE threshold is 80 percent and the default ME threshold is 60 percent. Configure `NEXT_PUBLIC_MASTERY_THRESHOLD_EE` and `NEXT_PUBLIC_MASTERY_THRESHOLD_ME` to change the bands. The ME threshold is constrained to 40 through 99 percent, and EE remains at least one point higher. AE defaults to 40 through 59 percent, while BE defaults to 0 through 39 percent.

## Payments and AI

Keep Daraja credentials, `GEMINI_API_KEY`, Supabase service credentials, and all other privileged secrets in server-only environment variables. Existing M-Pesa settlement migrations and Supabase schema migrations are retained.

## Verification

Install dependencies with `npm install`, run `npm run typecheck`, run `npm test`, and run `npm run build`. Configure the required environment variables before testing authenticated routes, Google Meet, AI generation, and M-Pesa callbacks.
