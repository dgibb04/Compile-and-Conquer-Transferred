import { useEffect, useRef } from "react";

export function PasswordModal({
  open,
  groupName,
  passwordValue,
  onPasswordChange,
  onSubmit,
  onClose,
  error,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-xl border border-(--color-border) bg-(--color-bg) p-6 shadow-2xl">
        <div className="flex flex-col gap-2">
          <p className="text-(--color-text) text-lg font-bold leading-tight">
            Enter group password
          </p>
          <p className="text-(--color-text-muted) text-sm">
            <span className="font-semibold text-(--color-text)">{groupName}</span> requires a password before you can join.
          </p>
        </div>
        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <label className="flex flex-col gap-2">
            <span className="text-(--color-text) text-sm font-semibold">Password</span>
            <input
              ref={inputRef}
              type="password"
              value={passwordValue}
              onChange={(e) => onPasswordChange(e.target.value)}
              className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-4 py-3 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
              placeholder="Enter group password"
              autoComplete="current-password"
            />
          </label>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors"
            >
              Join Group
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
