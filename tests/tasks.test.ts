import test from "node:test";
import assert from "node:assert/strict";
import {
  isOverdue,
  localDate,
  parseTasks,
  selectTasks,
  validDate,
  type Task,
} from "../lib/tasks";
const task = (overrides: Partial<Task> = {}): Task => ({
  id: "a",
  title: "Review proposal",
  priority: "medium",
  dueDate: "",
  completed: false,
  createdAt: "2026-12-19T10:00:00Z",
  ...overrides,
});
test("empty storage and task round-trip", () => {
  assert.deepEqual(parseTasks(null), []);
  assert.deepEqual(parseTasks(JSON.stringify([task()])), [task()]);
});
test("malformed storage is rejected instead of silently overwritten", () => {
  for (const raw of [
    "oops",
    "{}",
    "[null]",
    JSON.stringify([task({ title: " " })]),
    JSON.stringify([task(), task()]),
    JSON.stringify([task({ dueDate: "2026-02-30" })]),
  ]) {
    assert.throws(() => parseTasks(raw));
  }
});
test("dates respect local calendar and reject impossible dates", () => {
  assert.equal(localDate(new Date(2026, 0, 2, 0, 30)), "2026-01-02");
  assert.equal(validDate("2024-02-29"), true);
  assert.equal(validDate("2026-02-29"), false);
  assert.equal(validDate("12/19/2026"), false);
});
test("only incomplete tasks with past dates are overdue", () => {
  assert.equal(isOverdue(task({ dueDate: "2026-12-18" }), "2026-12-19"), true);
  assert.equal(isOverdue(task({ dueDate: "2026-12-19" }), "2026-12-19"), false);
  assert.equal(isOverdue(task(), "2026-12-19"), false);
  assert.equal(
    isOverdue(task({ dueDate: "2026-12-18", completed: true }), "2026-12-19"),
    false,
  );
});
test("filter and case insensitive search combine without changing source", () => {
  const tasks = [
    task(),
    task({ id: "b", completed: true, title: "Send report" }),
    task({ id: "c", priority: "high" }),
  ];
  assert.deepEqual(
    selectTasks(tasks, "active", " REVIEW ").map((t) => t.id),
    ["c", "a"],
  );
  assert.deepEqual(
    selectTasks(tasks, "completed", "").map((t) => t.id),
    ["b"],
  );
  assert.deepEqual(
    tasks.map((t) => t.id),
    ["a", "b", "c"],
  );
});
