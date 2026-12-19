import Link from "next/link";
import { getPool } from "../../lib/db";
import {
  authURL,
  GOOGLE_SCOPES,
  hasScope,
  missingSettings,
} from "../../lib/access";
import { ownerSession } from "../../lib/session";
import { googleConnection } from "../../lib/google";
import { AccountActions } from "../../components/account-actions";
import { CloudTasks } from "../../components/cloud-tasks";
export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ authError?: string }>;
}) {
  const missing = missingSettings();
  const baseURL = authURL();
  const setupNeeded = missing.length > 0 || !baseURL;
  const params = await searchParams;
  let session: Awaited<ReturnType<typeof ownerSession>> = null;
  let connection: Awaited<ReturnType<typeof googleConnection>> = null;
  let unavailable = false;
  let databaseReady = false;
  if (process.env.DATABASE_URL) {
    try {
      const result = await getPool().query(
        `SELECT to_regclass('public.daywise_user') IS NOT NULL AND to_regclass('public.daywise_session') IS NOT NULL AND to_regclass('public.daywise_account') IS NOT NULL AND to_regclass('public.daywise_task') IS NOT NULL AS ready`,
      );
      databaseReady = result.rows[0]?.ready === true;
    } catch {
      /* Do not include connection details in public setup output. */
    }
  }
  if (!setupNeeded) {
    try {
      session = await ownerSession();
      if (session) connection = await googleConnection(session.user.id);
    } catch {
      unavailable = true;
    }
  }
  const gmail = Boolean(
    connection?.connected && hasScope(connection.scope, GOOGLE_SCOPES.gmail),
  );
  const calendar = Boolean(
    connection?.connected && hasScope(connection.scope, GOOGLE_SCOPES.calendar),
  );
  return (
    <>
      <div className="account-intro">
        <p className="eyebrow">YOUR CONNECTED WORKSPACE</p>
        <h1>Bring Google into your day.</h1>
        <p>
          Sign in first. Then choose which read-only connections to authorize.
        </p>
      </div>
      {setupNeeded ? (
        <section className="panel account-panel">
          <span className="planned-tag">CONFIGURATION REQUIRED</span>
          <h2>Almost ready for your Google credentials.</h2>
          <p>
            The connection code is in place, but Google authorization stays
            disabled until all settings are configured.
          </p>
          <p>
            {databaseReady
              ? "Database connection and application schema verified."
              : "Database setup could not be verified. Account features remain unavailable."}
          </p>
          <p>Missing settings:</p>
          <ul>
            {[...missing, ...(!baseURL ? ["BETTER_AUTH_URL"] : [])].map(
              (name) => (
                <li key={name}>
                  <code>{name}</code>
                </li>
              ),
            )}
          </ul>
          <p>
            Add OAuth credentials directly in the project’s Vercel environment
            variables. Never paste secrets into chat or commit them.
          </p>
          {baseURL && (
            <>
              <h3>Authorized redirect URI for this deployment</h3>
              <code className="callback-uri">
                {baseURL}/api/auth/callback/google
              </code>
            </>
          )}
          <p>
            Keep your Google account on the consent screen’s test-user list.
            Registration alone does not grant mailbox access.
          </p>
        </section>
      ) : unavailable ? (
        <section className="panel account-panel">
          <h2>Account service is unavailable.</h2>
          <p>
            No private data is shown. Check the database connection and schema,
            then retry.
          </p>
        </section>
      ) : (
        <>
          <section className="panel account-panel">
            <span className="planned-tag">
              {session ? "SIGNED IN · OWNER WORKSPACE" : "GOOGLE SIGN-IN"}
            </span>
            <h2>
              {session
                ? `Welcome, ${session.user.name}.`
                : "Your account. Your private space."}
            </h2>
            <p>
              {session
                ? session.user.email
                : "Sign-in is restricted to the configured owner’s verified Google email. Mailbox and calendar access are requested separately after sign-in."}
            </p>
            {params.authError && (
              <p className="account-alert" role="alert">
                Sign-in or permission approval did not complete. Check the test
                user, exact redirect URI, and configured owner email.
              </p>
            )}
            <AccountActions
              signedIn={Boolean(session)}
              gmail={gmail}
              calendar={calendar}
            />
            {session && (
              <div className="connection-statuses">
                <p>
                  Gmail:{" "}
                  <strong>
                    {gmail ? "Read access granted" : "Not connected"}
                  </strong>
                  {gmail && (
                    <>
                      {" "}
                      · <Link href="/account/inbox">Open inbox</Link>
                    </>
                  )}
                </p>
                <p>
                  Google Calendar:{" "}
                  <strong>
                    {calendar ? "Read access granted" : "Not connected"}
                  </strong>
                  {calendar && (
                    <>
                      {" "}
                      · <Link href="/account/calendar">Open calendar</Link>
                    </>
                  )}
                </p>
                <p>
                  Permission status reflects saved grants. Expired or revoked
                  grants may require reconnecting.
                </p>
              </div>
            )}
          </section>
          {session && <CloudTasks />}
        </>
      )}
      <section className="account-safety">
        <h3>A deliberate start.</h3>
        <p>
          No local tasks are imported automatically. Gmail shows up to 10 inbox
          headers, not message bodies. Calendar checks at most 100 events in
          your primary calendar over the next seven days. Other calendars,
          all-day conflict analysis, Microsoft, Zoom, Webex, and meeting
          transcription remain unimplemented.
        </p>
      </section>
    </>
  );
}
