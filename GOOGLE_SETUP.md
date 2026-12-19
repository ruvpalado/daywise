# Google connection setup

## What this change implements

- Owner-restricted Google sign-in with basic identity scopes first.
- Separate user consent for read-only Gmail and Google Calendar access.
- PostgreSQL-backed sessions, encrypted OAuth tokens, and user-owned cloud tasks.
- An explicit revoke-access action. This revokes the Google grant and removes saved provider tokens; cloud tasks and the sign-in identity remain. If the provider is unreachable, use Google Account permissions to revoke access directly.
- Bounded, on-demand views: up to 10 Gmail inbox headers and up to 100 primary-calendar events over the next seven days. No email bodies are fetched or stored.
- Limited overlap checks among non-declined, opaque, timed events returned by that calendar view. All-day conflicts and other calendars are excluded. A truncated result is clearly marked incomplete.

No AI urgency ranking, email-to-task automation, scheduled sync, mail sending, event editing, Google Meet recording/transcripts, or other provider integration is included.

## Google Cloud configuration

1. Enable Gmail API and Google Calendar API in your Google Cloud project.
2. Configure **Google Auth platform → Branding**, choose the appropriate audience, and add your own Gmail address under **Audience → Test users** for an External app in Testing.
3. Under **Data Access → Add or Remove Scopes**, configure the identity scopes and these read-only scopes:
   - `openid`
   - `https://www.googleapis.com/auth/userinfo.email`
   - `https://www.googleapis.com/auth/userinfo.profile`
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/calendar.readonly`
4. Under **Clients**, create/edit a **Web application** OAuth client for Daywise's server-backed web login. Do not use a service account or mobile client.
5. Register the exact redirect URI `https://<your-deployment-host>/api/auth/callback/google`. Register production and any tested Preview URI separately. The account setup page displays the URI for its deployment.
6. Put `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` directly into the intended Vercel project environment variables. Treat the secret as a Secret; do not add a `NEXT_PUBLIC_` prefix, share it in chat, or commit credential files.

A Google app in Testing may require recurring reauthorization (refresh tokens for non-basic scopes normally expire after seven days). Gmail read scope is restricted. Personal use can qualify for verification exceptions; public/team distribution requires evaluating Google's verification and security-assessment requirements before launch. Testing alone is not a scalable production consent setup.

## Application settings

| Variable               | Purpose                                                                     |
| ---------------------- | --------------------------------------------------------------------------- |
| `DATABASE_URL`         | Managed Neon Postgres connection string; injected by the integration        |
| `BETTER_AUTH_SECRET`   | Stable, independently generated auth/encryption secret for each environment |
| `BETTER_AUTH_URL`      | Exact OAuth origin, e.g. the canonical production URL; no trailing slash    |
| `DAYWISE_OWNER_EMAIL`  | Verified Google email permitted to sign in                                  |
| `GOOGLE_CLIENT_ID`     | Web OAuth client ID                                                         |
| `GOOGLE_CLIENT_SECRET` | Server-side web OAuth client secret                                         |

Preview defaults to its platform-provided `VERCEL_URL` if `BETTER_AUTH_URL` is unset, never to a user-supplied host header. That immutable Preview URL must be allowlisted in Google. If changing to a stable Preview alias, configure `BETTER_AUTH_URL` accordingly and update Google's redirect URI. Do not copy the Production auth secret into Preview. Database credentials and OAuth tokens must never be printed in logs.

Keep Preview data separate from real personal data before enabling credentials. Neon native integrations can create Preview branches; confirm the Preview database is isolated before testing real accounts. If your connection uses the same database for both environments, configure an isolated Preview resource/branch before signing in. Only the same owner is permitted initially; this is not a team-ready authorization system.

## Schema and deployment

`npm run db:migrate` runs Better Auth's migration generator with dedicated `daywise_*` model names and creates the `daywise_task` table/index. It refuses alterations to existing auth columns that require review. It is also run before `next build` when `DATABASE_URL` is present; missing database configuration skips migration and disables account features. Do not run concurrent first-time schema migrations. The migration is intended for the newly provisioned dedicated Daywise database, not a shared application's database.

After adding or changing environment variables, create a new deployment. Open `/account`, sign in with the configured owner, then choose **Connect Gmail · read only** and/or **Connect Calendar · read only**. Each prompts for Google's permission. Only then use the inbox/calendar links.

The local workspace at `/` stays separate. Existing browser-local tasks are not automatically uploaded. New cloud tasks are managed at `/account` after sign-in. Cloud mutations require a verified owner session, exact-origin requests, validated input, and queries scoped to the session's user ID.

## Verification checklist

- Reject signed-out cloud task requests.
- Reject cross-origin mutations and users other than the configured verified owner.
- Sign in, create/edit/complete/delete a cloud task, sign out, and confirm private data is hidden.
- Consent separately to Gmail and Calendar, verify their bounded read-only views, and revoke access.
- Check expired/revoked grants and ensure errors show no tokens or private provider payloads.

Until real OAuth credentials are provided and consent is completed, end-to-end sign-in, provider access, and authenticated cloud task flows remain unverified. Automated unit tests cover input validation, owner matching, scope checks, origin checks, and conflict logic—not a completed live OAuth round trip.

## References

- https://better-auth.com/docs/authentication/google
- https://better-auth.com/docs/adapters/postgresql
- https://developers.google.com/workspace/guides/configure-oauth-consent
- https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification
