"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "../lib/auth-client";
import { GOOGLE_SCOPES } from "../lib/access";

export function AccountActions({
  signedIn,
  gmail,
  calendar,
}: {
  signedIn: boolean;
  gmail: boolean;
  calendar: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function action(
    kind: "signin" | "signout" | "gmail" | "calendar" | "disconnect",
  ) {
    setBusy(true);
    setError("");
    try {
      if (kind === "signin") {
        const result = await authClient.signIn.social({
          provider: "google",
          callbackURL: "/account",
          errorCallbackURL: "/account?authError=1",
        });
        if (result.error) throw new Error();
      } else if (kind === "signout") {
        const result = await authClient.signOut();
        if (result.error) throw new Error();
        router.push("/account");
        router.refresh();
        setBusy(false);
      } else if (kind === "disconnect") {
        if (
          !window.confirm(
            "Revoke Daywise’s Google access? This may revoke other Google permissions granted to this app. Your cloud tasks will stay saved.",
          )
        ) {
          setBusy(false);
          return;
        }
        const response = await fetch("/api/google/disconnect", {
          method: "POST",
        });
        if (!response.ok) throw new Error();
        router.push("/account");
        router.refresh();
        setBusy(false);
      } else {
        const result = await authClient.linkSocial({
          provider: "google",
          scopes: [GOOGLE_SCOPES[kind]],
          callbackURL: "/account",
          errorCallbackURL: "/account?authError=1",
        });
        if (result.error) throw new Error();
      }
    } catch {
      setError(
        "Could not complete this action. Check configuration, permissions, and your connection. You can also revoke access from your Google Account.",
      );
      setBusy(false);
    }
  }
  return (
    <>
      <div className="account-buttons">
        {signedIn ? (
          <>
            <button
              className="button primary"
              disabled={busy}
              onClick={() => action("gmail")}
            >
              {gmail ? "Renew Gmail access" : "Connect Gmail · read only"}
            </button>
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => action("calendar")}
            >
              {calendar
                ? "Renew Calendar access"
                : "Connect Calendar · read only"}
            </button>
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => action("disconnect")}
            >
              Revoke Google access
            </button>
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => action("signout")}
            >
              Sign out
            </button>
          </>
        ) : (
          <button
            className="button primary"
            disabled={busy}
            onClick={() => action("signin")}
          >
            {busy ? "Opening Google…" : "Sign in with Google"}
          </button>
        )}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
