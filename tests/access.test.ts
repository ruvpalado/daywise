import test from "node:test";
import assert from "node:assert/strict";
import {
  authURL,
  hasScope,
  isOwner,
  missingSettings,
  sameOrigin,
  taskInput,
} from "../lib/access";
import { conflicts, type CalendarItem } from "../lib/google-data";
test("only configured verified owner is accepted", () => {
  assert.equal(isOwner("Owner@example.com", true, "owner@example.com"), true);
  assert.equal(isOwner("owner@example.com", false, "owner@example.com"), false);
  assert.equal(isOwner("other@example.com", true, "owner@example.com"), false);
  assert.equal(isOwner("owner@example.com", true, ""), false);
});
test("mutations require exact origin, not missing or cross-site origins", () => {
  assert.equal(
    sameOrigin(
      new Request("https://daywise.example/api/tasks", {
        headers: { origin: "https://daywise.example" },
      }),
    ),
    true,
  );
  assert.equal(
    sameOrigin(
      new Request("https://daywise.example/api/tasks", {
        headers: { origin: "https://evil.example" },
      }),
    ),
    false,
  );
  assert.equal(
    sameOrigin(new Request("https://daywise.example/api/tasks")),
    false,
  );
});
test("configuration fails closed and preview URLs use deployment environment only", () => {
  assert.ok(missingSettings({}).includes("GOOGLE_CLIENT_SECRET"));
  assert.ok(
    missingSettings({ BETTER_AUTH_SECRET: "[SENSITIVE]" }).includes(
      "BETTER_AUTH_SECRET",
    ),
  );
  assert.equal(authURL({ NODE_ENV: "production" }), undefined);
  assert.equal(
    authURL({ VERCEL_ENV: "preview", VERCEL_URL: "preview.example" }),
    "https://preview.example",
  );
});
test("scope matching uses full tokens", () => {
  assert.equal(hasScope("openid gmail.readonly", "gmail.readonly"), true);
  assert.equal(hasScope("gmail.readonly.fake", "gmail.readonly"), false);
  assert.equal(hasScope(null, "gmail.readonly"), false);
});
test("cloud task validation rejects invalid dates, missing fields and oversized titles", () => {
  const input = {
    title: "  Next step  ",
    priority: "high",
    dueDate: "2028-02-29",
    completed: false,
  };
  assert.equal(taskInput(input)?.title, "Next step");
  for (const value of [
    null,
    {},
    { ...input, title: " " },
    { ...input, title: "x".repeat(201) },
    { ...input, dueDate: "2026-02-29" },
    { ...input, priority: "urgent" },
    { ...input, completed: "false" },
  ])
    assert.equal(taskInput(value), null);
});
const event = (id: string, start: string, end: string): CalendarItem => ({
  id,
  summary: id,
  start: { dateTime: start },
  end: { dateTime: end },
});
test("timed conflicts respect offsets and half-open boundaries", () => {
  const a = event("a", "2026-12-19T09:00:00Z", "2026-12-19T10:00:00Z");
  const b = event(
    "b",
    "2026-12-19T17:30:00+08:00",
    "2026-12-19T18:30:00+08:00",
  );
  const c = event("c", "2026-12-19T10:30:00Z", "2026-12-19T11:00:00Z");
  assert.deepEqual([...conflicts([a, b, c])].sort(), ["a", "b"]);
});
test("conflicts exclude all-day, cancelled, free, declined and invalid events", () => {
  const a = event("a", "2026-12-19T09:00:00Z", "2026-12-19T10:00:00Z");
  const b = { ...a, id: "b", transparency: "transparent" };
  const c = { ...a, id: "c", status: "cancelled" };
  const d = {
    ...a,
    id: "d",
    attendees: [{ self: true, responseStatus: "declined" }],
  };
  const e = {
    id: "e",
    summary: "All day",
    start: { date: "2026-12-19" },
    end: { date: "2026-12-20" },
  };
  const f = event("f", "bad-date", "bad-date");
  assert.equal(conflicts([a, b, c, d, e, f]).size, 0);
});
