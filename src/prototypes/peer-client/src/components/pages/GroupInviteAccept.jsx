import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { useNavigation } from "../../context/NavigationContext";

export default function GroupInviteAccept() {
  const { navigateTo, isLoggedIn, isAuthChecking, currentUser } = useNavigation();
  const [status, setStatus] = useState({ state: "loading", message: "Loading invitation..." });
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (isAuthChecking) return;

    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setStatus({ state: "error", message: "Invite token missing." });
      return;
    }

    async function loadAndAccept() {
      // Step 1: fetch preview to know who this invite is for
      let invitePreview = null;
      try {
        invitePreview = await api(
          `/api/groups/invitations/preview?token=${encodeURIComponent(token)}`,
          {},
          { useLock: false }
        );
        setPreview(invitePreview);
      } catch (err) {
        const msg = err?.message || "Invite link is invalid or has already been used.";
        setStatus({ state: "error", message: msg });
        return;
      }

      // Step 2: if not logged in, redirect to login with return URL
      if (!isLoggedIn) {
        sessionStorage.setItem("pendingInviteToken", token);
        navigateTo(`login?redirect=groups%2Finvite%3Ftoken%3D${encodeURIComponent(token)}`);
        return;
      }

      // Step 3: accept the invite — backend validates email/id match
      try {
        await api(
          `/api/groups/invitations/accept?token=${encodeURIComponent(token)}`,
          {},
          { useLock: false }
        );
        sessionStorage.removeItem("pendingInviteToken");
        setStatus({ state: "success", message: `You've joined ${invitePreview.groupName}! Redirecting...` });
        setTimeout(() => navigateTo("groups"), 1200);
      } catch (err) {
        const msg = err?.message || "Failed to accept invite.";
        // Provide a clearer message when the logged-in account doesn't match
        const isWrongAccount =
          msg.includes("not for your") || msg.includes("not for your email");
        setStatus({
          state: "wrong-account",
          message: isWrongAccount
            ? `This invite is for a different account${invitePreview.inviteeEmail ? ` (${invitePreview.inviteeEmail})` : ""}. Please log in with the correct account.`
            : msg,
        });
      }
    }

    loadAndAccept();
  }, [isAuthChecking, isLoggedIn, navigateTo, currentUser]);

  return (
    <div className="relative flex min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg) overflow-x-hidden px-4 sm:px-10 lg:px-40 py-8 sm:py-12">
      <div className="w-full max-w-[720px] mx-auto flex flex-col gap-4 rounded-lg border border-(--color-border) bg-(--color-bg) p-6 shadow-sm">
        <h1 className="text-(--color-text) text-2xl sm:text-3xl font-black">Group Invitation</h1>

        {preview && status.state === "loading" && (
          <div className="flex flex-col gap-1 text-(--color-text-muted) text-sm">
            <p>
              <span className="font-semibold text-(--color-text)">{preview.inviterName}</span> invited you to join{" "}
              <span className="font-semibold text-(--color-text)">{preview.groupName}</span>.
            </p>
            {preview.inviteeEmail && (
              <p>This invite is for: <span className="font-mono text-(--color-text)">{preview.inviteeEmail}</span></p>
            )}
          </div>
        )}

        <p className="text-(--color-text-muted) text-base">{status.message}</p>

        {status.state === "wrong-account" && (
          <button
            onClick={() => {
              const token = new URLSearchParams(window.location.search).get("token");
              navigateTo(`login?redirect=groups%2Finvite%3Ftoken%3D${encodeURIComponent(token)}`);
            }}
            className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
          >
            Log in with a different account
          </button>
        )}

        {status.state === "error" && (
          <button
            onClick={() => navigateTo("groups")}
            className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
          >
            Go to Groups
          </button>
        )}
      </div>
    </div>
  );
}
