"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TodoFormProps {
  onSubmit: (title: string) => boolean | void | Promise<boolean | void>;
  disabled?: boolean;
}

export function TodoForm({ onSubmit, disabled = false }: TodoFormProps) {
  const [title, setTitle] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || disabled || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const result = await onSubmit(trimmed);
      if (result !== false) {
        setTitle("");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-2 rounded-lg border border-border bg-card p-1.5 shadow-2xs transition-colors focus-within:border-foreground/45 focus-within:ring-2 focus-within:ring-ring/10"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5 pl-2.5">
        <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            disabled
              ? "Free plan limit reached — upgrade to add more tasks"
              : "Add a new task..."
          }
          aria-label="New task title"
          maxLength={200}
          disabled={disabled || isSubmitting}
          className="h-8 w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/75 disabled:cursor-not-allowed disabled:opacity-60"
          required
        />
      </div>

      {title.length > 140 && (
        <span className="hidden font-mono text-[11px] text-muted-foreground tabular-nums sm:inline">
          {title.length}/200
        </span>
      )}

      <Button
        type="submit"
        size="sm"
        disabled={disabled || isSubmitting || !title.trim()}
        className="h-8 px-3.5"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Saving
          </>
        ) : (
          "Add task"
        )}
      </Button>
    </form>
  );
}
