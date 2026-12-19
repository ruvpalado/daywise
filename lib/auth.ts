import "server-only";
import { betterAuth } from "better-auth";
import { getPool, models } from "./db";
import { authURL, isOwner, missingSettings } from "./access";

function createAuth() {
  return betterAuth({
    appName: "Daywise",
    logger: { disabled: true },
    baseURL: authURL(),
    secret: process.env.BETTER_AUTH_SECRET,
    database: getPool(),
    user: models.user,
    verification: models.verification,
    session: {
      ...models.session,
      expiresIn: 60 * 60 * 24 * 7,
      cookieCache: { enabled: false },
    },
    account: {
      ...models.account,
      encryptOAuthTokens: true,
      accountLinking: {
        enabled: true,
        disableImplicitLinking: true,
        allowDifferentEmails: false,
      },
    },
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        accessType: "offline",
        prompt: "select_account consent",
      },
    },
    rateLimit: { enabled: true, storage: "database", window: 60, max: 30 },
    databaseHooks: {
      user: {
        create: {
          before: async (user) =>
            isOwner(user.email, user.emailVerified) ? undefined : false,
        },
      },
      session: {
        create: {
          before: async (session) => {
            const result = await getPool().query<{
              email: string;
              emailVerified: boolean;
            }>(
              'SELECT email, "emailVerified" FROM daywise_user WHERE id = $1',
              [session.userId],
            );
            const user = result.rows[0];
            return user && isOwner(user.email, user.emailVerified)
              ? undefined
              : false;
          },
        },
      },
    },
  });
}
let auth: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
  if (missingSettings().length || !authURL()) return null;
  return (auth ??= createAuth());
}
