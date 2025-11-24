import { useState, useEffect } from "react";
import { useRequestManager } from "../hooks/use-request-manager";

export default function SmartButton({
  children,
  onClick,
  type = "button",
  cooldownSeconds = 0,
  className = "",
}) {
  const { cooldown: globalCooldown } = useRequestManager();
  const [isLoading, setIsLoading] = useState(false);
  const [localCooldown, setLocalCooldown] = useState(0);

  const disabled =
    isLoading || localCooldown > 0 || globalCooldown > 0;

  // Handle per-button cooldown
  useEffect(() => {
    if (localCooldown > 0) {
      const timer = setTimeout(() => {
        setLocalCooldown((c) => c - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [localCooldown]);

  async function handleAction(e) {
    if (disabled) {
      e.preventDefault();
      return;
    }

    setIsLoading(true);

    try {
      if (onClick) {
        // Normal button click behavior
        await onClick(e);
      } else if (type === "submit") {
        // Handle form submit buttons
        const form = e.target.closest("form");
        if (form) {
          const result = form.onsubmit?.(e);

          if (result instanceof Promise) {
            await result;
          }
        }
      }

      // Local cooldown after action completes
      if (cooldownSeconds > 0) {
        setLocalCooldown(cooldownSeconds);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={handleAction}
      className={`
        flex items-center justify-center rounded-lg h-12 sm:h-14 w-full
        transition font-bold tracking-wide
        ${disabled ? "opacity-50 cursor-not-allowed" : "hover:opacity-90"}
        ${className}
      `}
    >
      {isLoading
        ? "Loading..."
        : localCooldown > 0
        ? `Wait ${localCooldown}s`
        : children}
    </button>
  );
}
