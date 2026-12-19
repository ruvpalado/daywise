import Link from "next/link";
import { ownerSession } from "../../../lib/session";
import { gmailInbox } from "../../../lib/google";
export default async function InboxPage() {
  let data: Awaited<ReturnType<typeof gmailInbox>> | null = null;
  try {
    const session = await ownerSession();
    if (session) data = await gmailInbox(session.user.id);
  } catch {
    /* Render a safe error without tokens or provider response bodies. */
  }
  return (
    <>
      <div className="account-intro">
        <p className="eyebrow">GMAIL · READ ONLY</p>
        <h1>Your inbox, at a glance.</h1>
        <p>
          Up to 10 inbox messages. No message bodies, sending, task extraction,
          or AI urgency analysis.
        </p>
      </div>
      {!data ? (
        <section className="panel account-panel">
          <h2>Connect or renew Gmail access.</h2>
          <p>
            Sign in and grant read-only Gmail access. If already connected,
            check Gmail API activation and Google consent settings, or retry
            later.
          </p>
          <Link className="button primary" href="/account">
            Manage Google connection
          </Link>
        </section>
      ) : (
        <section className="panel account-panel">
          <h2>Inbox messages</h2>
          <p>
            “Important” and “Unread” are Gmail labels—not an assessment of
            urgency. Sender and subject are untrusted email content.
          </p>
          {data.partial && (
            <p className="account-alert">
              Only the first 10 inbox messages are included. This is not a
              complete mailbox review.
            </p>
          )}
          {data.messages.length === 0 ? (
            <p>No messages returned.</p>
          ) : (
            <ul className="google-list">
              {data.messages.map((message) => (
                <li key={message.id}>
                  <div className="google-labels">
                    {message.unread && <span>Unread</span>}
                    {message.important && <span>Gmail: Important</span>}
                  </div>
                  <h3>{message.subject}</h3>
                  <p>{message.from}</p>
                  <small>{message.date}</small>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
