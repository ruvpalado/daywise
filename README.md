# Daywise

Your personal AI assistant for email, tasks, calendars, and meetings.

> **Status:** Planned. Features and integrations are not implemented yet.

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

| Phase | Deliverable |
|---|---|
| **1 — Foundation** | Secure sign-in, personal dashboard, persistent to-do list, and user-isolated data |
| **2 — Email** | Gmail and Outlook connections, unified inbox, urgency ranking, and draft replies |
| **3 — Tasks** | Email-to-task extraction, duplicate prevention, deadline review, and reminders |
| **4 — Calendar** | Connected calendars, conflict detection, and approval-based scheduling |
| **5 — Meetings** | Add and test each meeting provider separately; introduce consent-based transcription and summaries |
| **6 — Team readiness** | Shared workspaces, roles, permissions, shared tasks, and administrative controls |

### First Usable Release

Start with a personal dashboard, manual task management, and one email connection. Validate task extraction and urgency ranking before enabling automation or expanding to the remaining integrations.

