export const STORAGE_KEY = "daywise.tasks.v1";
export const priorities = ["low", "medium", "high"] as const;
export type Priority = (typeof priorities)[number];
export type Task = {
  id: string;
  title: string;
  priority: Priority;
  dueDate: string;
  completed: boolean;
  createdAt: string;
};
export type TaskFilter = "active" | "all" | "completed";

export function validDate(value: string): boolean {
  if (value === "") return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return (
    !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
  );
}

export function parseTasks(raw: string | null): Task[] {
  if (raw === null) return [];
  const data: unknown = JSON.parse(raw);
  if (
    !Array.isArray(data) ||
    !data.every((item): item is Task => {
      if (!item || typeof item !== "object") return false;
      const t = item as Partial<Task>;
      return (
        typeof t.id === "string" &&
        t.id.length > 0 &&
        typeof t.title === "string" &&
        t.title.trim().length > 0 &&
        t.title.length <= 200 &&
        priorities.includes(t.priority as Priority) &&
        typeof t.dueDate === "string" &&
        validDate(t.dueDate) &&
        typeof t.completed === "boolean" &&
        typeof t.createdAt === "string" &&
        !Number.isNaN(Date.parse(t.createdAt))
      );
    }) ||
    new Set(data.map((t) => t.id)).size !== data.length
  )
    throw new Error("Invalid task data");
  return data;
}

export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function isOverdue(task: Task, today: string): boolean {
  return !task.completed && task.dueDate !== "" && task.dueDate < today;
}
export function selectTasks(
  tasks: Task[],
  filter: TaskFilter,
  query: string,
): Task[] {
  const rank = { high: 0, medium: 1, low: 2 };
  return tasks
    .filter(
      (t) =>
        (filter === "all" ||
          (filter === "completed" ? t.completed : !t.completed)) &&
        t.title.toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(a.completed) - Number(b.completed) ||
        rank[a.priority] - rank[b.priority] ||
        (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31") ||
        b.createdAt.localeCompare(a.createdAt),
    );
}
