"use client";

import Link from "next/link";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { Icon, type IconName } from "./icons";
import {
  STORAGE_KEY,
  isOverdue,
  localDate,
  parseTasks,
  selectTasks,
  validDate,
  type Priority,
  type Task,
  type TaskFilter,
} from "../lib/tasks";

type View =
  "Overview" | "My tasks" | "Inbox" | "Calendar" | "Meetings" | "Integrations";
const navigation: { label: View; icon: IconName }[] = [
  { label: "Overview", icon: "grid" },
  { label: "My tasks", icon: "check" },
  { label: "Inbox", icon: "mail" },
  { label: "Calendar", icon: "calendar" },
  { label: "Meetings", icon: "video" },
];
const subscribe = () => () => {};

export default function Dashboard() {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return mounted ? (
    <Workspace />
  ) : (
    <div className="loading">
      <Icon name="sun" size={38} />
      <p>Making space for your day…</p>
    </div>
  );
}

function Workspace() {
  const [initial] = useState(() => {
    try {
      return {
        tasks: parseTasks(window.localStorage.getItem(STORAGE_KEY)),
        error: "",
      };
    } catch {
      return {
        tasks: [] as Task[],
        error:
          "Your saved tasks could not be read. Editing is paused to protect existing data. Check browser storage permissions or export your stored data before reloading.",
      };
    }
  });
  const [tasks, setTasks] = useState(initial.tasks);
  const [error, setError] = useState(initial.error);
  const [view, setView] = useState<View>("Overview");
  const [filter, setFilter] = useState<TaskFilter>("active");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Task | null | undefined>();
  const [notice, setNotice] = useState("");
  const today = localDate();
  const active = tasks.filter((t) => !t.completed);
  const overdue = active.filter((t) => isOverdue(t, today));
  const dueToday = active.filter((t) => t.dueDate === today);
  const completed = tasks.filter((t) => t.completed).length;
  const visible = selectTasks(tasks, filter, query);
  const dateLabel = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  // Warn other open tabs rather than risking overwriting a different tab's changes.
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY || event.key === null) {
        setError(
          "Tasks changed in another tab. Reload this page before making more changes.",
        );
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function persist(next: Task[], message: string) {
    if (initial.error || error) return false;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setTasks(next);
      setNotice(message);
      return true;
    } catch {
      setError(
        "Tasks could not be saved. No changes were applied. Free browser storage or check permissions, then reload to try again.",
      );
      return false;
    }
  }
  function saveTask(input: {
    title: string;
    priority: Priority;
    dueDate: string;
  }) {
    const existing = editing;
    const next = existing
      ? tasks.map((t) => (t.id === existing.id ? { ...t, ...input } : t))
      : [
          ...tasks,
          {
            ...input,
            id: crypto.randomUUID(),
            completed: false,
            createdAt: new Date().toISOString(),
          },
        ];
    if (
      persist(
        next,
        existing ? "Task updated." : "Task added. One less thing to remember.",
      )
    )
      setEditing(undefined);
  }
  function exportTasks() {
    try {
      const raw = initial.error
        ? (window.localStorage.getItem(STORAGE_KEY) ?? "[]")
        : JSON.stringify(tasks, null, 2);
      const url = URL.createObjectURL(
        new Blob([raw], { type: "application/json" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `daywise-tasks-${today}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Task export prepared. Keep this file private.");
    } catch {
      setNotice("Export unavailable. Browser storage could not be accessed.");
    }
  }
  function changeView(next: View) {
    setView(next);
    setNotice("");
  }
  function showTasks(nextFilter: TaskFilter = "all") {
    setFilter(nextFilter);
    setQuery("");
    changeView("My tasks");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button
          className="brand"
          onClick={() => changeView("Overview")}
          aria-label="Daywise home"
        >
          <span className="brand-mark">
            <Icon name="sun" size={27} />
          </span>
          daywise<span className="brand-dot">.</span>
        </button>
        <div className="workspace-label">
          <span className="workspace-avatar">P</span>
          <div>
            Personal workspace<small>Just for you, for now</small>
          </div>
          <span className="workspace-tag">V0.1</span>
        </div>
        <p className="nav-caption">YOUR SPACE</p>
        <nav aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              key={item.label}
              className={`nav-item ${view === item.label ? "selected" : ""}`}
              aria-current={view === item.label ? "page" : undefined}
              onClick={() => changeView(item.label)}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.label === "My tasks" && active.length > 0 && (
                <span className="nav-count">{active.length}</span>
              )}
              {["Inbox", "Calendar", "Meetings"].includes(item.label) && (
                <span className="nav-dot" />
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="quiet-card">
            <span className="tiny-spark">✧</span>
            <strong>A calmer kind of productive.</strong>
            <p>
              Less mental clutter.
              <br />
              More room for what matters.
            </p>
          </div>
          <button
            className={`nav-item ${view === "Integrations" ? "selected" : ""}`}
            onClick={() => changeView("Integrations")}
            aria-current={view === "Integrations" ? "page" : undefined}
          >
            <Icon name="plug" />
            <span>Integrations</span>
          </button>
          <div className="profile">
            <span className="profile-avatar">
              <Icon name="leaf" size={20} />
            </span>
            <div>
              Your personal space<small>Local prototype</small>
            </div>
            <span className="online-dot" />
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            Your workspace <span>/</span> <strong>{view}</strong>
          </div>
          <span className="prototype-badge">
            <span />
            Early preview
          </span>
        </header>
        <div className="page-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">
                <Icon name="sun" size={15} /> {dateLabel}
              </p>
              <h1>
                {view === "Overview"
                  ? "A little clarity for your day."
                  : view === "My tasks"
                    ? "One thing at a time."
                    : view === "Integrations"
                      ? "Bring your day together."
                      : `Your ${view.toLowerCase()}, with less noise.`}
              </h1>
              <p className="page-description">
                {view === "Overview"
                  ? "A home for your priorities. A little more space to focus."
                  : view === "My tasks"
                    ? "Capture what matters, make a plan, and enjoy checking it off."
                    : "Thoughtful connections. Always on your terms."}
              </p>
            </div>
            {(view === "Overview" || view === "My tasks") && (
              <button
                className="button primary"
                disabled={!!error}
                onClick={() => setEditing(null)}
              >
                <Icon name="plus" size={18} />
                New task
              </button>
            )}
          </div>

          <div className="cloud-link-banner">
            <span>Ready for a connected workspace?</span>
            <Link href="/account">Google sign-in &amp; cloud tasks →</Link>
          </div>
          <div className="local-banner">
            <Icon name="shield" size={17} />
            <span>
              <strong>Your browser, your workspace.</strong> Tasks stay on this
              browser profile. No sign-in or cloud sync yet—avoid sensitive
              information on shared devices.
            </span>
          </div>
          {error && (
            <div className="error-banner" role="alert">
              <p>{error}</p>
              <button className="button secondary" onClick={exportTasks}>
                Export stored data
              </button>
            </div>
          )}
          <p className={`notice ${notice ? "has-notice" : ""}`} role="status">
            {notice}
          </p>

          {view === "Overview" && (
            <>
              <section className="welcome-card">
                <div className="welcome-copy">
                  <span className="section-kicker">
                    MEET YOUR NEW HEADSPACE
                  </span>
                  <h2>
                    Big plans.
                    <br />
                    <em>Small, clear steps.</em>
                  </h2>
                  <p>
                    Start with a task. Your inbox, calendar, and meetings
                    <br className="desktop-break" /> will find their place here
                    as Daywise grows.
                  </p>
                  <button
                    className="text-button"
                    disabled={!!error}
                    onClick={() => setEditing(null)}
                  >
                    Make your first move <Icon name="arrow" size={18} />
                  </button>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="art-orbit orbit-one" />
                  <div className="art-orbit orbit-two" />
                  <div className="art-sun">
                    <Icon name="sun" size={63} />
                  </div>
                  <div className="floating-card float-one">
                    <span className="mini-check">
                      <Icon name="check" size={16} />
                    </span>{" "}
                    One thing at a time
                  </div>
                  <div className="floating-card float-two">
                    <span className="mini-circle" /> A little more focus{" "}
                    <span className="art-lines">≋</span>
                  </div>
                  <span className="art-spark spark-one">✧</span>
                  <span className="art-spark spark-two">✧</span>
                </div>
              </section>
              <section className="stats-grid" aria-label="Task overview">
                <Stat
                  label="Open tasks"
                  value={active.length}
                  icon="check"
                  hint="A clear next step"
                />
                <Stat
                  label="Due today"
                  value={dueToday.length}
                  icon="calendar"
                  hint="Your day's priorities"
                />
                <Stat
                  label="Overdue"
                  value={overdue.length}
                  icon="clock"
                  hint={
                    overdue.length
                      ? "Ready for a fresh plan"
                      : "Nothing left behind"
                  }
                />
                <Stat
                  label="Completed"
                  value={completed}
                  icon="leaf"
                  hint="Every small win counts"
                />
              </section>
            </>
          )}

          {(view === "Overview" || view === "My tasks") && (
            <div className={view === "Overview" ? "dashboard-grid" : ""}>
              <section
                className="panel tasks-panel"
                aria-labelledby="tasks-title"
              >
                <div className="panel-heading">
                  <div>
                    <h2 id="tasks-title">
                      {view === "Overview" ? "Your next steps" : "My tasks"}{" "}
                      <span className="number-pill">{active.length}</span>
                    </h2>
                    <p>
                      {view === "Overview"
                        ? "Make room for what matters most."
                        : "Sorted by priority, then due date."}
                    </p>
                  </div>
                  <button
                    className="icon-button"
                    title="Export tasks"
                    aria-label="Export tasks"
                    onClick={exportTasks}
                  >
                    <Icon name="download" size={18} />
                  </button>
                </div>
                <div className="task-toolbar">
                  <div className="tabs" aria-label="Task status">
                    {(["active", "all", "completed"] as TaskFilter[]).map(
                      (f) => (
                        <button
                          key={f}
                          aria-pressed={filter === f}
                          className={filter === f ? "active" : ""}
                          onClick={() => setFilter(f)}
                        >
                          {f === "active"
                            ? "To do"
                            : f === "all"
                              ? "All"
                              : "Done"}
                        </button>
                      ),
                    )}
                  </div>
                  <label className="search">
                    <Icon name="search" size={16} />
                    <input
                      aria-label="Search tasks"
                      value={query}
                      placeholder="Find a task"
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                </div>
                {visible.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-icon">
                      <Icon
                        name={tasks.length ? "search" : "check"}
                        size={27}
                      />
                    </span>
                    <h3>
                      {tasks.length
                        ? "A little clear space."
                        : "A fresh start looks good on you."}
                    </h3>
                    <p>
                      {tasks.length
                        ? "No tasks match this view. Try another filter or search."
                        : "Get that to-do out of your head and into your day."}
                    </p>
                    {!tasks.length && (
                      <button
                        className="button secondary"
                        disabled={!!error}
                        onClick={() => setEditing(null)}
                      >
                        <Icon name="plus" size={16} />
                        Add your first task
                      </button>
                    )}
                  </div>
                ) : (
                  <ul className="task-list">
                    {visible.map((task) => (
                      <li
                        key={task.id}
                        className={`task-row ${task.completed ? "task-done" : ""}`}
                      >
                        <input
                          className="task-checkbox"
                          type="checkbox"
                          checked={task.completed}
                          disabled={!!error}
                          aria-label={`Mark ${task.title} ${task.completed ? "incomplete" : "complete"}`}
                          onChange={() =>
                            persist(
                              tasks.map((t) =>
                                t.id === task.id
                                  ? { ...t, completed: !t.completed }
                                  : t,
                              ),
                              task.completed
                                ? "Task reopened."
                                : "Task completed. A small win worth celebrating.",
                            )
                          }
                        />
                        <div className="task-info">
                          <span className="task-title">{task.title}</span>
                          <div className="task-meta">
                            <span
                              className={`priority priority-${task.priority}`}
                            >
                              <span />
                              {task.priority}
                            </span>
                            {task.dueDate && (
                              <span
                                className={
                                  isOverdue(task, today) ? "overdue" : ""
                                }
                              >
                                <Icon name="calendar" size={12} />
                                {task.dueDate === today
                                  ? "Today"
                                  : new Intl.DateTimeFormat(undefined, {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                    }).format(
                                      new Date(`${task.dueDate}T12:00:00`),
                                    )}
                                {isOverdue(task, today) ? " · Overdue" : ""}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="task-actions">
                          <button
                            className="icon-button"
                            disabled={!!error}
                            aria-label={`Edit ${task.title}`}
                            onClick={() => setEditing(task)}
                          >
                            <Icon name="edit" size={16} />
                          </button>
                          <button
                            className="icon-button delete-button"
                            disabled={!!error}
                            aria-label={`Delete ${task.title}`}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete “${task.title}”? This cannot be undone.`,
                                )
                              )
                                persist(
                                  tasks.filter((t) => t.id !== task.id),
                                  "Task deleted.",
                                );
                            }}
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="panel-footer">
                  <Icon name="shield" size={13} />
                  <span>Saved on this browser profile only</span>
                  {view === "Overview" && (
                    <button onClick={() => showTasks()}>
                      All tasks <Icon name="arrow" size={14} />
                    </button>
                  )}
                </div>
              </section>
              {view === "Overview" && (
                <aside className="right-column">
                  <section className="panel agenda-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>A little breathing room</h2>
                        <p>Your calendar, eventually in harmony.</p>
                      </div>
                      <Icon name="calendar" size={19} />
                    </div>
                    <div className="agenda-empty">
                      <span className="calendar-tile">
                        <strong>
                          {new Date()
                            .toLocaleDateString(undefined, { month: "short" })
                            .toUpperCase()}
                        </strong>
                        <b>{new Date().getDate()}</b>
                      </span>
                      <h3>Your day, all in one view.</h3>
                      <p>
                        Calendar sync isn’t connected yet.
                        <br />
                        No events are being read or changed.
                      </p>
                      <button
                        className="text-button"
                        onClick={() => changeView("Integrations")}
                      >
                        Explore connections <Icon name="arrow" size={16} />
                      </button>
                    </div>
                  </section>
                  <div className="mindful-note">
                    <Icon name="leaf" size={20} />
                    <p>
                      You don’t have to do it all.
                      <br />
                      <strong>Just the next right thing.</strong>
                    </p>
                  </div>
                </aside>
              )}
            </div>
          )}

          {view === "Overview" && (
            <section className="connections-strip">
              <div className="connection-symbol">
                <Icon name="plug" size={22} />
              </div>
              <div>
                <h3>Your tools, a little more together.</h3>
                <p>
                  Gmail, Outlook, Zoom, Teams, Meet & Webex. Connections are
                  planned.
                </p>
              </div>
              <button
                className="button secondary"
                onClick={() => changeView("Integrations")}
              >
                View integrations <Icon name="arrow" size={15} />
              </button>
            </section>
          )}
          {view === "Integrations" && <Integrations />}
          {(["Inbox", "Calendar", "Meetings"] as View[]).includes(view) && (
            <section className="panel future-panel">
              <span className="empty-icon">
                <Icon
                  name={
                    view === "Inbox"
                      ? "mail"
                      : view === "Calendar"
                        ? "calendar"
                        : "video"
                  }
                  size={32}
                />
              </span>
              <span className="planned-tag">
                {view === "Meetings"
                  ? "PLANNED · NOT CONNECTED"
                  : "GOOGLE SETUP AVAILABLE"}
              </span>
              <h2>
                {view === "Inbox"
                  ? "Important messages. Clear next steps."
                  : view === "Calendar"
                    ? "A calendar that leaves you space."
                    : "Be present. Keep the important parts."}
              </h2>
              <p>
                {view === "Inbox"
                  ? "Read-only Gmail access is available in the connected workspace after setup and consent. Outlook, AI urgency analysis, replies, and email-to-task extraction remain planned."
                  : view === "Calendar"
                    ? "Read-only Google primary-calendar events and limited conflict checks are available after setup and consent. Calendar changes and Microsoft calendar access remain planned."
                    : "Zoom, Webex, Teams, and Google Meet support is planned. Recording, transcription, and summaries are not available yet and will require platform permissions and participant consent."}
              </p>
              {view !== "Meetings" && (
                <Link
                  className="local-cloud-link"
                  href={
                    view === "Inbox" ? "/account/inbox" : "/account/calendar"
                  }
                >
                  Open connected Google workspace →
                </Link>
              )}
              <div className="safety-inline">
                <Icon name="shield" size={18} />
                {view === "Meetings"
                  ? "Never record silently. Notice and consent come first."
                  : "You stay in control. External actions will need your approval."}
              </div>
              <button
                className="button secondary"
                onClick={() => changeView("Integrations")}
              >
                View connections <Icon name="arrow" size={16} />
              </button>
            </section>
          )}
          <footer className="page-footer">
            <span>
              <Icon name="sun" size={14} /> daywise — make space for what
              matters.
            </span>
            <span>Personal today. Room to grow tomorrow.</span>
          </footer>
        </div>
      </main>
      {editing !== undefined && (
        <TaskDialog
          task={editing}
          onClose={() => setEditing(undefined)}
          onSave={saveTask}
          disabled={!!error}
        />
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  icon,
  hint,
}: {
  label: string;
  value: number;
  icon: IconName;
  hint: string;
}) {
  return (
    <article className="stat-card">
      <span className="stat-top">
        {label}
        <span className="stat-icon">
          <Icon name={icon} size={17} />
        </span>
      </span>
      <strong>{value.toString().padStart(2, "0")}</strong>
      <small>{hint}</small>
    </article>
  );
}

function Integrations() {
  return (
    <>
      <div className="section-intro">
        <h2>A connected future. An honest start.</h2>
        <p>
          Google setup is now available in the connected workspace. Credentials
          and your consent are required. Microsoft and meeting integrations
          remain planned.
        </p>
      </div>
      <div className="integrations-grid">
        {[
          {
            name: "Gmail",
            mark: "G",
            color: "#c34b3f",
            description:
              "Prioritize messages and turn requests into clear next steps.",
          },
          {
            name: "Microsoft Outlook",
            mark: "O",
            color: "#2866b2",
            description: "Bring your work inbox and calendar into the picture.",
          },
          {
            name: "Google Meet",
            mark: "M",
            color: "#47865c",
            description: "Coordinate meetings and capture consent-based notes.",
          },
          {
            name: "Zoom",
            mark: "Z",
            color: "#447aea",
            description:
              "A place for meeting links, summaries, and action items.",
          },
          {
            name: "Microsoft Teams",
            mark: "T",
            color: "#7162ac",
            description: "Keep meeting decisions connected to your next steps.",
          },
          {
            name: "Webex",
            mark: "W",
            color: "#268777",
            description:
              "Stay present with permission-based meeting assistance.",
          },
        ].map((provider) => (
          <article className="panel integration-card" key={provider.name}>
            <div className="integration-top">
              <span className="provider-mark" style={{ color: provider.color }}>
                {provider.mark}
              </span>
              <span className="integration-status">
                {provider.name === "Gmail" ? "Setup available" : "Planned"}
              </span>
            </div>
            <h3>{provider.name}</h3>
            <p>{provider.description}</p>
            <span className="coming-soon">
              {provider.name === "Gmail" ? (
                <Link href="/account">Set up Google connection →</Link>
              ) : (
                <>
                  Planned integration <Icon name="clock" size={14} />
                </>
              )}
            </span>
          </article>
        ))}
      </div>
      <div className="integration-safety">
        <Icon name="shield" size={24} />
        <div>
          <h3>Helpful by design. Careful by default.</h3>
          <p>
            Automatic task creation will start off. Sending email and changing
            meetings will require approval. Recording will never happen
            silently.
          </p>
        </div>
      </div>
    </>
  );
}

function TaskDialog({
  task,
  onClose,
  onSave,
  disabled,
}: {
  task: Task | null;
  onClose: () => void;
  onSave: (input: {
    title: string;
    priority: Priority;
    dueDate: string;
  }) => void;
  disabled: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState(task?.title ?? "");
  const [priority, setPriority] = useState<Priority>(
    task?.priority ?? "medium",
  );
  const [dueDate, setDueDate] = useState(task?.dueDate ?? "");
  const [validation, setValidation] = useState("");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      setValidation("Give your task a name.");
      return;
    }
    if (!validDate(dueDate)) {
      setValidation("Choose a valid due date.");
      return;
    }
    onSave({ title: title.trim(), priority, dueDate });
  }
  return (
    <dialog ref={ref} className="task-dialog" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="dialog-heading">
          <span className="dialog-icon">
            <Icon name="plus" size={23} />
          </span>
          <button
            className="icon-button"
            type="button"
            aria-label="Close task form"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        <h2>{task ? "A little adjustment." : "Make a little space."}</h2>
        <p>
          {task
            ? "Plans change. Your tasks can, too."
            : "Out of your head. Into a clear next step."}
        </p>
        <label className="form-label" htmlFor="task-title">
          What needs doing?
        </label>
        <input
          id="task-title"
          className="form-input"
          placeholder="e.g. Review the project proposal"
          required
          maxLength={200}
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="form-grid">
          <div>
            <label className="form-label" htmlFor="task-priority">
              Priority
            </label>
            <select
              id="task-priority"
              className="form-input"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="form-label" htmlFor="task-date">
              Due date <span>(optional)</span>
            </label>
            <input
              id="task-date"
              className="form-input"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>
        {validation && (
          <p className="form-error" role="alert">
            {validation}
          </p>
        )}
        <p className="dialog-note">
          <Icon name="shield" size={14} />
          Saved only in this browser. No reminders are sent yet.
        </p>
        <div className="dialog-actions">
          <button className="button secondary" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary" type="submit" disabled={disabled}>
            {task ? "Save changes" : "Add task"}
            <Icon name="arrow" size={16} />
          </button>
        </div>
      </form>
    </dialog>
  );
}
