import Link from "next/link";
import { Icon } from "../../components/icons";
import "./account.css";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="account-shell">
      <header className="account-header">
        <Link className="brand" href="/">
          <Icon name="sun" size={27} />
          daywise.
        </Link>
        <Link className="button secondary" href="/">
          Local workspace
        </Link>
      </header>
      <nav className="account-nav" aria-label="Connected workspace">
        <Link href="/account">Account & cloud tasks</Link>
        <Link href="/account/inbox">Gmail inbox</Link>
        <Link href="/account/calendar">Google Calendar</Link>
      </nav>
      {children}
      <footer className="account-footer">
        Read-only Google access. No AI analysis, automatic task extraction,
        email sending, calendar changes, or meeting recording.
      </footer>
    </main>
  );
}
