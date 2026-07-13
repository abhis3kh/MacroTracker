"use client";

import { useEffect } from "react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  loading?: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  loading = false,
  error,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        className="animate-fade-in w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-xl"
      >
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-danger/10 text-lg font-bold text-danger">
          !
        </div>
        <h2 id="confirm-dialog-title" className="text-lg font-semibold">{title}</h2>
        <p id="confirm-dialog-description" className="mt-1.5 text-sm leading-6 text-muted">
          {description}
        </p>
        {error && <p className="mt-3 text-sm text-danger">{error}</p>}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-xl border border-border bg-background py-3 text-sm font-semibold text-foreground transition hover:bg-card-hover disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="rounded-xl bg-danger py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Deleting..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ToastProps {
  message: string;
  onDismiss: () => void;
}

export function SuccessToast({ message, onDismiss }: ToastProps) {
  useEffect(() => {
    const timeout = window.setTimeout(onDismiss, 3500);
    return () => window.clearTimeout(timeout);
  }, [onDismiss]);

  return (
    <div
      role="status"
      className="animate-fade-in fixed bottom-24 left-4 right-4 z-[105] mx-auto flex max-w-md items-center gap-3 rounded-xl border border-success/30 bg-card px-4 py-3 text-sm shadow-lg"
    >
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success text-xs font-bold text-white">
        ✓
      </span>
      <p className="flex-1 text-foreground">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        className="text-muted transition hover:text-foreground"
        aria-label="Dismiss message"
      >
        ×
      </button>
    </div>
  );
}
