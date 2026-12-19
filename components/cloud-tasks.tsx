"use client";
import { useEffect, useState, type FormEvent } from "react";
import { selectTasks, type Task, type TaskFilter } from "../lib/tasks";

export function CloudTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<TaskFilter>("active");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Task | null>(null);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("medium");
  const [dueDate, setDueDate] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/tasks", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (active) {
          setTasks(data.tasks);
          if (data.truncated)
            setNotice("Showing the latest 1,000 cloud tasks.");
        }
      })
      .catch(() => {
        if (active)
          setError(
            "Cloud tasks could not be loaded. Reload to retry; editing is paused.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  async function mutate(method: string, payload: object) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/tasks", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (method === "POST") setTasks((current) => [data.task, ...current]);
      else if (method === "PATCH")
        setTasks((current) =>
          current.map((t) => (t.id === data.task.id ? data.task : t)),
        );
      else
        setTasks((current) =>
          current.filter((t) => t.id !== (payload as { id: string }).id),
        );
      setNotice(
        method === "DELETE"
          ? "Task deleted."
          : "Saved to your cloud task list.",
      );
      return true;
    } catch {
      setError(
        "The save result could not be confirmed. Reload before retrying to avoid duplicate changes.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const saved = await mutate(editing ? "PATCH" : "POST", {
      ...(editing ? { id: editing.id } : {}),
      title,
      priority,
      dueDate,
      completed: editing?.completed ?? false,
    });
    if (saved) {
      setTitle("");
      setPriority("medium");
      setDueDate("");
      setEditing(null);
    }
  }
  function edit(task: Task) {
    setEditing(task);
    setTitle(task.title);
    setPriority(task.priority);
    setDueDate(task.dueDate);
  }
  const disabled = loading || busy || Boolean(error);
  return (
    <section className="panel cloud-tasks">
      <div className="panel-heading">
        <div>
          <h2>Your cloud to-do list</h2>
          <p>
            Saved to your signed-in account. Browser-local tasks are not
            uploaded.
          </p>
        </div>
      </div>
      <form className="cloud-task-form" onSubmit={submit}>
        <label className="form-label" htmlFor="cloud-title">
          {editing ? "Edit task" : "New task"}
        </label>
        <input
          id="cloud-title"
          className="form-input"
          required
          maxLength={200}
          placeholder="What needs doing?"
          disabled={disabled}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="cloud-form-row">
          <label>
            Priority
            <select
              className="form-input"
              value={priority}
              disabled={disabled}
              onChange={(e) => setPriority(e.target.value as Task["priority"])}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label>
            Due date (optional)
            <input
              className="form-input"
              type="date"
              value={dueDate}
              disabled={disabled}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </label>
          <button className="button primary" type="submit" disabled={disabled}>
            {busy ? "Saving…" : editing ? "Save changes" : "Add cloud task"}
          </button>
          {editing && (
            <button
              className="button secondary"
              type="button"
              onClick={() => {
                setEditing(null);
                setTitle("");
                setDueDate("");
                setPriority("medium");
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
      {error && (
        <p className="account-alert" role="alert">
          {error}
        </p>
      )}
      <p className="cloud-notice" role="status">
        {notice}
      </p>
      <div className="task-toolbar">
        <div className="tabs">
          {(["active", "all", "completed"] as TaskFilter[]).map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              className={filter === f ? "active" : ""}
              onClick={() => setFilter(f)}
            >
              {f === "active" ? "To do" : f === "all" ? "All" : "Done"}
            </button>
          ))}
        </div>
        <input
          className="form-input cloud-search"
          aria-label="Search cloud tasks"
          placeholder="Find a cloud task"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {loading ? (
        <p className="account-copy">Loading cloud tasks…</p>
      ) : (
        <ul className="task-list">
          {selectTasks(tasks, filter, query).map((task) => (
            <li
              className={`task-row ${task.completed ? "task-done" : ""}`}
              key={task.id}
            >
              <input
                type="checkbox"
                className="task-checkbox"
                checked={task.completed}
                disabled={disabled}
                aria-label={`Mark ${task.title} ${task.completed ? "incomplete" : "complete"}`}
                onChange={() =>
                  mutate("PATCH", { ...task, completed: !task.completed })
                }
              />
              <div className="task-info">
                <span className="task-title">{task.title}</span>
                <span className="task-meta">
                  {task.priority} priority
                  {task.dueDate ? ` · Due ${task.dueDate}` : ""}
                </span>
              </div>
              <button
                className="button secondary"
                disabled={disabled}
                onClick={() => edit(task)}
              >
                Edit
              </button>
              <button
                className="button secondary"
                disabled={disabled}
                onClick={() => {
                  if (
                    window.confirm(
                      `Delete “${task.title}” from your cloud list?`,
                    )
                  )
                    mutate("DELETE", { id: task.id });
                }}
              >
                Delete
              </button>
            </li>
          ))}
          {selectTasks(tasks, filter, query).length === 0 && (
            <li className="account-copy">
              No cloud tasks in this view. Add your first next step above.
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
