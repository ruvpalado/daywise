import Link from "next/link";
import { ownerSession } from "../../../lib/session";
import { calendarWeek } from "../../../lib/google";
import { conflicts } from "../../../lib/google-data";
export default async function CalendarPage() {
  let data: Awaited<ReturnType<typeof calendarWeek>> | null = null;
  try {
    const session = await ownerSession();
    if (session) data = await calendarWeek(session.user.id);
  } catch {
    /* Fail closed; never include provider error payloads. */
  }
  const overlapping = conflicts(data?.events ?? []);
  return (
    <>
      <div className="account-intro">
        <p className="eyebrow">GOOGLE CALENDAR · READ ONLY</p>
        <h1>A little space in your schedule.</h1>
        <p>
          Primary calendar only · next 7 days · up to 100 events. Nothing is
          created, changed, or cancelled.
        </p>
      </div>
      {!data ? (
        <section className="panel account-panel">
          <h2>Connect or renew Calendar access.</h2>
          <p>
            Sign in and grant read-only Calendar access. If already connected,
            check Calendar API activation and Google consent settings, or retry
            later.
          </p>
          <Link className="button primary" href="/account">
            Manage Google connection
          </Link>
        </section>
      ) : (
        <section className="panel account-panel">
          <h2>Upcoming events</h2>
          <p>
            {overlapping.size
              ? `${overlapping.size} timed events overlap another busy event in this result.`
              : "No timed overlaps found within this limited result."}{" "}
            All-day, transparent, and declined events are excluded from overlap
            analysis. Other calendars are not checked.
          </p>
          <p>
            Time zone: {data.timeZone ?? "Provider offsets shown below"}. Timed
            events show their original ISO time-zone offsets.
          </p>
          {data.partial && (
            <p className="account-alert">
              More events exist beyond the first 100. Conflict checking is
              incomplete.
            </p>
          )}
          {data.events.length === 0 ? (
            <p>No events returned for this window.</p>
          ) : (
            <ul className="google-list">
              {data.events.map((event) => (
                <li key={event.id}>
                  {overlapping.has(event.id) && (
                    <div className="google-labels">
                      <span>Possible scheduling conflict</span>
                    </div>
                  )}
                  <h3>{event.summary}</h3>
                  <p>
                    {event.start?.dateTime ??
                      event.start?.date ??
                      "Start unavailable"}{" "}
                    →{" "}
                    {event.end?.dateTime ??
                      event.end?.date ??
                      "End unavailable"}
                    {event.start?.date ? " (all-day; end date exclusive)" : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
