"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import type { Todo } from "@/app/generated/prisma/browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, Loader2, Pencil, Trash2, X } from "lucide-react";

interface TodoItemProps {
  todo: Todo;
  isAdmin?: boolean;
  onUpdate: (id: string, completed: boolean) => void | Promise<void>;
  onEditTitle?: (
    id: string,
    title: string
  ) => boolean | void | Promise<boolean | void>;
  onDelete: (id: string) => void | Promise<void>;
}

export function TodoItem({
  todo,
  isAdmin = false,
  onUpdate,
  onEditTitle,
  onDelete,
}: TodoItemProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(todo.title);

  const handleToggle = async () => {
    setIsUpdating(true);
    try {
      await onUpdate(todo.id, !todo.completed);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSaveEdit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = editValue.trim();
    if (!trimmed || !onEditTitle) return;
    if (trimmed === todo.title) {
      setIsEditing(false);
      return;
    }

    setIsUpdating(true);
    try {
      const result = await onEditTitle(todo.id, trimmed);
      if (result !== false) {
        setIsEditing(false);
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const handleEditKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setEditValue(todo.title);
      setIsEditing(false);
    }
  };

  const handleDelete = async () => {
    setIsUpdating(true);
    try {
      await onDelete(todo.id);
    } finally {
      setIsUpdating(false);
    }
  };

  const createdLabel = todo.createdAt
    ? new Date(todo.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      })
    : null;

  return (
    <li className="group flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/45">
      {isEditing ? (
        <form
          onSubmit={handleSaveEdit}
          className="flex w-full items-center gap-2"
        >
          <Input
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleEditKeyDown}
            maxLength={200}
            autoFocus
            disabled={isUpdating}
            aria-label="Edit task title"
            className="h-8 flex-1 text-sm"
          />
          <Button
            type="submit"
            size="xs"
            disabled={isUpdating || !editValue.trim()}
          >
            {isUpdating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              "Save"
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={isUpdating}
            aria-label="Cancel editing"
            onClick={() => {
              setEditValue(todo.title);
              setIsEditing(false);
            }}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </form>
      ) : (
        <>
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <button
              type="button"
              role="checkbox"
              aria-checked={todo.completed}
              aria-label={
                todo.completed
                  ? `Mark "${todo.title}" as active`
                  : `Mark "${todo.title}" as completed`
              }
              onClick={handleToggle}
              disabled={isUpdating}
              className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 cursor-pointer items-center justify-center rounded-[5px] border transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none disabled:opacity-50 ${
                todo.completed
                  ? "border-emerald-700 bg-emerald-700 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-neutral-950"
                  : "border-foreground/30 bg-card hover:border-foreground/65"
              }`}
            >
              {isUpdating ? (
                <Loader2 className="h-3 w-3 animate-spin text-current" />
              ) : todo.completed ? (
                <Check className="h-3 w-3 stroke-[3]" />
              ) : null}
            </button>

            <div className="min-w-0 flex-1">
              <p
                className={
                  todo.completed
                    ? "break-words text-sm leading-snug text-muted-foreground line-through decoration-muted-foreground/60"
                    : "break-words text-sm leading-snug font-normal text-foreground"
                }
              >
                {todo.title}
              </p>
              {isAdmin && (
                <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                  {todo.id}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {createdLabel && (
              <span className="hidden font-mono text-[11px] text-muted-foreground tabular-nums sm:inline">
                {createdLabel}
              </span>
            )}

            <div className="flex items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
              {onEditTitle && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => {
                    setEditValue(todo.title);
                    setIsEditing(true);
                  }}
                  disabled={isUpdating}
                  aria-label="Edit task"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={handleDelete}
                disabled={isUpdating}
                aria-label="Delete task"
                className="hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </>
      )}
    </li>
  );
}
