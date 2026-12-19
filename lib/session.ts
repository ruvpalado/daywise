import "server-only";
import { headers } from "next/headers";
import { getAuth } from "./auth";
import { isOwner } from "./access";
export async function ownerSession() {
  const auth = getAuth();
  if (!auth) return null;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !isOwner(session.user.email, session.user.emailVerified))
    return null;
  return session;
}
