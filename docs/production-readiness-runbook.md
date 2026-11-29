# Production readiness and cutover runbook

## Current release state

The fixes in this branch are preview-deployed, not promoted to production. A Vercel READY state proves the bundle built; it does not prove live authentication, tenant isolation, AI provider access, or M-Pesa settlement.

The connected Supabase project is xzirehezjrlkimmtkwgu (named wazaschool). Its schema existed before tracked migration history. The baseline was reconciled after checking all 11 public tables and their columns, and the security hardening, foreign-key indexes, and atomic M-Pesa settlement migrations are recorded.

## Required configuration before production

Set server-only variables in Vercel for Production, Preview, and Development as appropriate:

- SUPABASE_SERVICE_ROLE_KEY — Supabase service-role secret. Never use a VITE_ prefix for this value.
- DARAJA_CONSUMER_KEY, DARAJA_CONSUMER_SECRET, DARAJA_SHORTCODE, DARAJA_PASSKEY — Daraja credentials from the correct Safaricom app/business.
- DARAJA_ENV=sandbox for sandbox testing; change to production only after successful sandbox settlement tests.
- DARAJA_CALLBACK_URL — public HTTPS URL that Safaricom can reach. The current Vercel aliases are deployment-protected, so do not use a protected preview URL as a Daraja callback. Use a verified public custom domain or move the callback to an unprotected server-side endpoint before enabling payments.
- GEMINI_API_KEY if the server-side Waza AI endpoints are expected to use Gemini.

The Vercel project currently has only VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, and VITE_SUPABASE_PUBLISHABLE_KEY. The service-role and Daraja secrets are not configured. M-Pesa initiation therefore fails closed instead of pretending a payment succeeded.

## Bootstrap the first Super Admin

Public registration creates learner accounts only. Do not add a Super Admin role in browser state or accept a role from user metadata.

1. In Supabase Authentication, create/invite the real email address that will own platform administration and confirm that account.
2. After the Auth user and its profiles row exist, run this in the Supabase SQL editor, replacing the email with the exact verified administrator email:

        BEGIN;
        UPDATE public.profiles
        SET role = 'super_admin'::public.user_role,
            is_active = true
        WHERE id = (
          SELECT id
          FROM auth.users
          WHERE lower(email) = lower('YOUR_REAL_ADMIN_EMAIL')
        )
        AND EXISTS (
          SELECT 1 FROM auth.users u
          WHERE u.id = public.profiles.id
            AND u.email_confirmed_at IS NOT NULL
        );
        -- Confirm exactly one row was updated before committing.
        COMMIT;

3. Verify the target email and affected row before running this statement. Never use a shared or hard-coded password.
4. Sign in through the administrator portal. Create the real school record in the database before inviting school staff; a local demo school ID is not a valid database school UUID.

## Staff invitations

The admin-provision-user Edge Function is deployed with JWT verification enabled. It checks the caller's active role and school membership, sends an email invitation, and assigns the teacher role server-side. Email delivery depends on Supabase Auth SMTP/site URL settings. A teacher remains Invited until the invitation is accepted; no client-generated default password is issued.

## Learner registration

The register-learner Edge Function is deployed. It validates learner/guardian inputs, creates a learner-only Auth user, and relies on the database trigger to provision a learner profile. It has no ability to create staff or administrator roles.

## Required acceptance tests before promoting to production

- [ ] A new learner can register and then sign in using the guardian phone, learner first name, and chosen password.
- [ ] A learner cannot change their own role, school, payment status, days remaining, admission number, or active status.
- [ ] A learner cannot read another learner's profile, mastery, submissions, or payment history.
- [ ] A school administrator cannot access another school's records or invite staff into another school.
- [ ] A staff invitation is delivered, accepted, and the resulting account can sign in with the registered email.
- [ ] AI endpoints reject unauthenticated requests and work for authorized sessions when the provider secret is configured.
- [ ] A Daraja sandbox payment creates a durable ledger row, receives the callback, verifies status directly with Safaricom, credits subscription days exactly once, and returns the real receipt number.
- [ ] The callback endpoint is reachable by Safaricom without Vercel SSO/deployment protection.
- [ ] npm run build passes (TypeScript and Vite) and the public production URL, not just a preview alias, passes smoke tests.

Do not promote the branch until these tests pass. No test users, schools, or fake payments were inserted by this work.
