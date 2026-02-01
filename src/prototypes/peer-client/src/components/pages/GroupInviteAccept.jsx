import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { useNavigation } from "../../context/NavigationContext";

export default function GroupInviteAccept() {
  const { navigateTo } = useNavigation();
  const [status, setStatus] = useState({ state: "loading", message: "Accepting invite..." });

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setStatus({ state: "error", message: "Invite token missing." });
      return;
    }

    async function acceptInvite() {
      try {
        await api(`/api/groups/invitations/accept?token=${encodeURIComponent(token)}`, {}, { useLock: false });
        setStatus({ state: "success", message: "Invite accepted! Redirecting to your groups..." });
        setTimeout(() => navigateTo("groups"), 1200);
      } catch (err) {
        const msg = err?.message || "Failed to accept invite.";
        setStatus({ state: "error", message: msg });
      }
    }

    acceptInvite();
  }, [navigateTo]);

  return (
    <div className="relative flex min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg) overflow-x-hidden px-4 sm:px-10 lg:px-40 py-8 sm:py-12">
      <div className="w-full max-w-[720px] mx-auto flex flex-col gap-4 rounded-lg border border-(--color-border) bg-(--color-bg) p-6 shadow-sm">
        <h1 className="text-(--color-text) text-2xl sm:text-3xl font-black">Group Invitation</h1>
        <p className="text-(--color-text-muted) text-base">{status.message}</p>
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
