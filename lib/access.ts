export const GOOGLE_SCOPES = {
  gmail: "https://www.googleapis.com/auth/gmail.readonly",
  calendar: "https://www.googleapis.com/auth/calendar.readonly",
} as const;

export function isOwner(
  email: string,
  verified: boolean,
  owner = process.env.DAYWISE_OWNER_EMAIL,
): boolean {
  return (
    Boolean(owner?.trim()) &&
    verified &&
    email.toLowerCase() === owner!.trim().toLowerCase()
  );
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin === new URL(request.url).origin;
}

export function missingSettings(
  env: Record<string, string | undefined> = process.env,
): string[] {
  return [
    "DATABASE_URL",
    "BETTER_AUTH_SECRET",
    "DAYWISE_OWNER_EMAIL",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
  ].filter((key) => !env[key] || env[key] === "[SENSITIVE]");
}

export function authURL(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  if (env.BETTER_AUTH_URL) return env.BETTER_AUTH_URL;
  if (env.VERCEL_ENV === "preview" && env.VERCEL_URL)
    return `https://${env.VERCEL_URL}`;
  return env.NODE_ENV === "development" ? "http://localhost:3000" : undefined;
}

export function hasScope(
  scopes: string | null | undefined,
  scope: string,
): boolean {
  return (scopes ?? "").split(/\s+/).includes(scope);
}

export type TaskInput = {
  title: string;
  priority: "low" | "medium" | "high";
  dueDate: string;
  completed: boolean;
};
export function taskInput(value: unknown): TaskInput | null {
  if (!value || typeof value !== "object") return null;
  const t = value as Record<string, unknown>;
  if (
    typeof t.title !== "string" ||
    t.title.trim().length < 1 ||
    t.title.length > 200 ||
    typeof t.priority !== "string" ||
    !["low", "medium", "high"].includes(t.priority) ||
    typeof t.completed !== "boolean" ||
    typeof t.dueDate !== "string"
  )
    return null;
  if (t.dueDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.dueDate)) return null;
    const d = new Date(`${t.dueDate}T12:00:00Z`);
    if (Number.isNaN(d.valueOf()) || d.toISOString().slice(0, 10) !== t.dueDate)
      return null;
  }
  return {
    title: t.title.trim(),
    priority: t.priority as TaskInput["priority"],
    dueDate: t.dueDate,
    completed: t.completed,
  };
}
