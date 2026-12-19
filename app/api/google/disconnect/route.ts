import { getAuth } from "../../../../lib/auth";
import { getPool } from "../../../../lib/db";
import { sameOrigin } from "../../../../lib/access";
import { googleConnection } from "../../../../lib/google";
import { ownerSession } from "../../../../lib/session";
export const runtime = "nodejs";
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return Response.json({ error: "ORIGIN_REJECTED" }, { status: 403 });
  try {
    const session = await ownerSession();
    if (!session)
      return Response.json({ error: "SIGN_IN_REQUIRED" }, { status: 401 });
    const auth = getAuth()!;
    const account = await googleConnection(session.user.id);
    if (account?.connected) {
      // Revocation is an explicit user action. Keep the sign-in identity, erase provider tokens.
      const token = await auth.api.getAccessToken({
        body: { accountId: account.id },
        headers: request.headers,
      });
      const revoked = await fetch("https://oauth2.googleapis.com/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ token: token.accessToken }),
        signal: AbortSignal.timeout(10000),
      });
      if (!revoked.ok)
        return Response.json({ error: "REVOCATION_FAILED" }, { status: 502 });
    }
    await getPool().query(
      'UPDATE daywise_account SET "accessToken"=NULL, "refreshToken"=NULL, "idToken"=NULL, scope=NULL, "updatedAt"=now() WHERE "userId"=$1 AND "providerId"=$2',
      [session.user.id, "google"],
    );
    return Response.json({ disconnected: true });
  } catch {
    return Response.json({ error: "DISCONNECT_UNAVAILABLE" }, { status: 503 });
  }
}
