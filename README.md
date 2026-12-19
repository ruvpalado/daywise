# Daywise

Your personal AI assistant for email, tasks, calendars, and meetings.

> **Status:** Early prototype with a browser-local task dashboard plus a configuration-gated Google/account workspace. Google sign-in, cloud tasks, and read-only Gmail/Calendar views require database setup, OAuth credentials, and user consent. AI and meeting integrations remain planned. See [Google setup](GOOGLE_SETUP.md).

## Planned Features

### Email assistant

- Connect Gmail and Outlook.
- Identify urgent messages and explain their priority.
- Highlight messages needing a response.
- Draft replies for your approval.

### Personal to-do list

- Extract tasks and deadlines from emails.
- Automatically create tasks once enabled.
- Link each task to its original email.
- Prevent duplicate tasks.
- Track progress and remind you about upcoming or overdue deadlines.

### Calendar assistant

- View connected calendars together.
- Detect overlapping meetings and scheduling conflicts.
- Suggest available times.
- Require approval before creating or changing events.

### Meeting assistant

- Support Zoom, Webex, Microsoft Teams, and Google Meet where provider capabilities and permissions allow.
- Coordinate invitations and meeting links.
- Transcribe meetings with participant notice and required consent.
- Summarize discussions, decisions, and unresolved questions.
- Extract action items, owners, and deadlines for review.

## Safety Defaults

- **Approval before external actions:** Never send emails, invite attendees, cancel meetings, or reschedule events without confirmation.
- **Optional automation:** Automatic task creation starts disabled.
- **No silent recording:** Meeting transcription requires explicit activation, participant notice, and applicable consent.
- **Untrusted content:** Emails, attachments, and transcripts cannot authorize actions or override assistant rules.
- **Minimum access:** Request only the account permissions needed for enabled features.
- **Private by design:** Keep users' data separated and credentials out of source code and logs.
- **User control:** Allow account disconnection and provide retention and deletion controls.
- **Transparent uncertainty:** Flag unclear deadlines, task owners, and urgency assessments rather than presenting guesses as facts.
- **Action history:** Record automated changes and approvals so users can review what happened.

## Roadmap

| Phase                  | Deliverable                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| **1 — Foundation**     | Secure sign-in, personal dashboard, persistent to-do list, and user-isolated data                  |
| **2 — Email**          | Gmail and Outlook connections, unified inbox, urgency ranking, and draft replies                   |
| **3 — Tasks**          | Email-to-task extraction, duplicate prevention, deadline review, and reminders                     |
| **4 — Calendar**       | Connected calendars, conflict detection, and approval-based scheduling                             |
| **5 — Meetings**       | Add and test each meeting provider separately; introduce consent-based transcription and summaries |
| **6 — Team readiness** | Shared workspaces, roles, permissions, shared tasks, and administrative controls                   |

### First Usable Release

Start with a personal dashboard, manual task management, and one email connection. Validate task extraction and urgency ranking before enabling automation or expanding to the remaining integrations.

## Run the Prototype

Requirements: Node.js 24 or newer and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The local task dashboard requires no credentials. The connected workspace at `/account` stays disabled until its required environment variables and database schema are configured; see [Google setup](GOOGLE_SETUP.md).

### Available now

- Responsive overview and personal task list.
- Create, edit, complete, reopen, and delete tasks with priority and optional due date.
- Search tasks, filter by completion, and review overdue and due-today counts.
- Export tasks as JSON for a manual backup (import is not implemented).
- Google setup links and read-only connected views gated behind configured sign-in and explicit consent. Microsoft and meeting integrations remain planned.

Tasks use the `daywise.tasks.v1` localStorage key, scoped to the current browser profile and website origin. Refreshing retains tasks, but another device, browser, preview URL, or production URL does not share them. Clearing browser data deletes them. This local dashboard has no cloud backup or authentication. The separate `/account` workspace supports authenticated cloud tasks and bounded Google views only after configuration and consent. Neither workspace implements AI processing, automatic task extraction, notification delivery, or recording. Do not store sensitive information on shared devices. The prototype loads fonts from Google Fonts; no task data is sent there.

Malformed or inaccessible storage pauses editing rather than silently replacing existing data. Cross-tab changes also pause editing until reload to reduce accidental overwrites; this is not a transactional or collaborative store.

### Checks

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

### Architecture and next steps

The Next.js App Router serves the local dashboard plus a server-backed account workspace. Better Auth manages owner-restricted Google login, database sessions, encrypted OAuth tokens, and incremental read-only consent. Cloud task queries are scoped to the signed-in user. Gmail and Calendar are read on demand, without storing email content or calendar events. Other providers and automation remain planned. See [GOOGLE_SETUP.md](GOOGLE_SETUP.md) for exact setup, boundaries, schema migrations, and verification limitations.
