import "server-only";
import { headers } from "next/headers";
import { getAuth } from "./auth";
import { getPool } from "./db";
import { GOOGLE_SCOPES, hasScope } from "./access";
import { safeText, type CalendarItem } from "./google-data";
export type GoogleConnection = {
  id: string;
  scope: string | null;
  connected: boolean;
};

export async function googleConnection(
  userId: string,
): Promise<GoogleConnection | null> {
  const result = await getPool().query(
    'SELECT id, scope, ("accessToken" IS NOT NULL) AS connected FROM daywise_account WHERE "userId"=$1 AND "providerId"=$2 LIMIT 1',
    [userId, "google"],
  );
  return result.rows[0] ?? null;
}
export async function googleToken(
  userId: string,
  service: keyof typeof GOOGLE_SCOPES,
) {
  const account = await googleConnection(userId);
  if (!account?.connected || !hasScope(account.scope, GOOGLE_SCOPES[service]))
    throw new Error("GOOGLE_PERMISSION_REQUIRED");
  const auth = getAuth();
  if (!auth) throw new Error("SETUP_REQUIRED");
  // Explicit local account row selector, bound to the current signed-in session by Better Auth.
  const token = await auth.api.getAccessToken({
    body: { accountId: account.id },
    headers: await headers(),
  });
  if (!token?.accessToken) throw new Error("GOOGLE_RECONNECT_REQUIRED");
  return token.accessToken;
}
async function googleGet<T>(url: string, token: string): Promise<T> {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    throw new Error(
      response.status === 401 || response.status === 403
        ? "GOOGLE_RECONNECT_REQUIRED"
        : "GOOGLE_UNAVAILABLE",
    );
  return response.json() as Promise<T>;
}
export async function gmailInbox(userId: string) {
  const token = await googleToken(userId, "gmail");
  const list = await googleGet<{
    messages?: { id: string }[];
    nextPageToken?: string;
  }>(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10&labelIds=INBOX",
    token,
  );
  const messages = await Promise.all(
    (list.messages ?? []).slice(0, 10).map(async (message) => {
      const params = new URLSearchParams({ format: "metadata" });
      ["Subject", "From", "Date"].forEach((h) =>
        params.append("metadataHeaders", h),
      );
      const data = await googleGet<{
        id: string;
        labelIds?: string[];
        payload?: { headers?: { name: string; value: string }[] };
      }>(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(message.id)}?${params}`,
        token,
      );
      const header = (name: string) =>
        safeText(
          data.payload?.headers?.find(
            (h) => h.name?.toLowerCase() === name.toLowerCase(),
          )?.value,
          name === "Subject" ? "(No subject)" : "",
        );
      return {
        id: safeText(data.id, "", 200),
        subject: header("Subject"),
        from: header("From"),
        date: header("Date"),
        unread: data.labelIds?.includes("UNREAD") ?? false,
        important: data.labelIds?.includes("IMPORTANT") ?? false,
      };
    }),
  );
  return { messages, partial: Boolean(list.nextPageToken) };
}
export async function calendarWeek(userId: string) {
  const token = await googleToken(userId, "calendar");
  const start = new Date(),
    end = new Date(start.valueOf() + 7 * 24 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "100",
    showDeleted: "false",
  });
  const data = await googleGet<{
    items?: CalendarItem[];
    nextPageToken?: string;
    timeZone?: string;
  }>(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`,
    token,
  );
  const events = (data.items ?? [])
    .slice(0, 100)
    .filter((e) => typeof e.id === "string" && e.status !== "cancelled")
    .map((e) => ({ ...e, summary: safeText(e.summary, "(Untitled event)") }));
  return {
    events,
    partial: Boolean(data.nextPageToken),
    start: start.toISOString(),
    end: end.toISOString(),
    timeZone: data.timeZone,
  };
}
