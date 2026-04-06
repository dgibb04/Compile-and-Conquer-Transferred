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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md border border-(--color-border-strong) bg-(--color-bg) p-8 shadow-2xl relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-accent"></div>
        <div className="flex flex-col gap-4 mb-6">
          <h2 className="text-(--color-text-strong) text-xl font-bold uppercase tracking-wider">
            Restricted Access
          </h2>
          <p className="text-(--color-text-muted) text-sm leading-relaxed">
            The group <span className="text-(--color-text-strong) font-bold">{groupName}</span> is protected. Authentication is required to proceed.
          </p>
        </div>
        <form
          className="flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <div className="flex flex-col gap-2">
            <label className="text-(--color-text-strong) text-xs font-bold uppercase tracking-wider">Password</label>
            <input
              ref={inputRef}
              type="password"
              value={passwordValue}
              onChange={(e) => onPasswordChange(e.target.value)}
              className="w-full h-10 px-3 bg-(--color-bg-subtle) border border-(--color-border) text-(--color-text-strong) text-sm focus:border-accent focus:outline-none transition-colors"
              placeholder="ENTER PASSWORD..."
              autoComplete="current-password"
            />
          </div>
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/50 text-red-500 text-xs font-mono">
              ERROR: {error}
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-6 border border-(--color-border) text-(--color-text-muted) text-xs font-bold uppercase tracking-wider hover:text-(--color-text-strong) hover:border-(--color-border-strong) transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-6 bg-accent text-white border border-transparent hover:border-white text-xs font-bold uppercase tracking-wider hover:bg-accent/90 transition-all"
            >
              Authenticate
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
