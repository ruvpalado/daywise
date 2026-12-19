import { getAuth } from "../../../../lib/auth";
import { GOOGLE_SCOPES, sameOrigin } from "../../../../lib/access";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handler(request: Request) {
  const auth = getAuth();
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/auth/, "");
  // Provider tokens stay server-side; do not expose Better Auth's token endpoints.
  const allowed =
    request.method === "GET"
      ? ["/callback/google", "/get-session"]
      : ["/sign-in/social", "/link-social", "/sign-out"];
  if (!allowed.includes(path))
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  if (!auth) return Response.json({ error: "SETUP_REQUIRED" }, { status: 503 });
  if (request.method === "POST") {
    if (!sameOrigin(request))
      return Response.json({ error: "ORIGIN_REJECTED" }, { status: 403 });
    if (Number(request.headers.get("content-length") ?? 0) > 4096)
      return Response.json({ error: "BODY_TOO_LARGE" }, { status: 413 });
    if (path !== "/sign-out") {
      let body: Record<string, unknown>;
      try {
        body = await request.clone().json();
      } catch {
        return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
      }
      if (!body || typeof body !== "object" || Array.isArray(body))
        return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
      const allowedScopes: string[] = [
        "openid",
        "email",
        "profile",
        ...Object.values(GOOGLE_SCOPES),
      ];
      if (
        body.provider !== "google" ||
        body.idToken ||
        body.additionalParams ||
        (body.scopes !== undefined &&
          (!Array.isArray(body.scopes) ||
            !body.scopes.every(
              (s) => typeof s === "string" && allowedScopes.includes(s),
            )))
      ) {
        return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
      }
    }
  }
  try {
    return await auth.handler(request);
  } catch {
    return Response.json({ error: "AUTH_UNAVAILABLE" }, { status: 503 });
  }
}
export { handler as GET, handler as POST };
