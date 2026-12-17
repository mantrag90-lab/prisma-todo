"use client";

import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export function Toaster() {
  const { toasts, dismiss } = useToast();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex w-full max-w-[360px] flex-col gap-2"
    >
      {toasts.map((item) => {
        const isDestructive = item.variant === "destructive";
        return (
          <div
            key={item.id}
            role="status"
            className={cn(
              "animate-in fade-in slide-in-from-bottom-2 flex items-start gap-3 rounded-lg border px-3.5 py-3 shadow-md duration-150",
              isDestructive
                ? "border-destructive/30 bg-card text-foreground"
                : "border-border bg-card text-foreground"
            )}
          >
            {isDestructive ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            )}
            <div className="min-w-0 flex-1 space-y-0.5">
              {item.title && (
                <p className="text-[13px] leading-snug font-medium text-foreground">
                  {item.title}
                </p>
              )}
              {item.description && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
