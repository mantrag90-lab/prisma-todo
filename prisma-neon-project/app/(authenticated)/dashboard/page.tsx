"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { useDebounceValue } from "usehooks-ts";
import { AlertTriangle, ArrowUpRight, Search, X } from "lucide-react";
import type { Todo } from "@/app/generated/prisma/browser";
import { useToast } from "@/hooks/use-toast";
import { TodoItem } from "@/components/TodoItem";
import { TodoForm } from "@/components/TodoForm";
import { Pagination } from "@/components/Pagination";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";

type StatusFilter = "all" | "active" | "completed";

interface TodosApiResponse {
  todos: Todo[];
  currentPage: number;
  totalPages: number;
  filteredCount: number;
  totalCount: number;
  completedCount: number;
  activeCount: number;
  error?: string;
}

export default function Dashboard() {
  const { user } = useUser();
  const { toast } = useToast();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm] = useDebounceValue(searchTerm, 300);

  const applyTodoData = useCallback((data: TodosApiResponse) => {
    setTodos(data.todos);
    setTotalPages(data.totalPages);
    setCurrentPage(data.currentPage);
    setTotalCount(data.totalCount);
    setCompletedCount(data.completedCount);
    setActiveCount(data.activeCount);
  }, []);

  const fetchTodos = useCallback(
    async (page: number, status: StatusFilter = statusFilter) => {
      try {
        const response = await fetch(
          `/api/todos?page=${page}&search=${encodeURIComponent(
            debouncedSearchTerm
          )}&status=${status}`
        );
        const data = (await response.json()) as TodosApiResponse;
        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch todos");
        }
        applyTodoData(data);
        setIsLoading(false);
      } catch (err) {
        setIsLoading(false);
        toast({
          title: "Error",
          description:
            err instanceof Error
              ? err.message
              : "Failed to fetch todos. Please try again.",
          variant: "destructive",
        });
      }
    },
    [applyTodoData, debouncedSearchTerm, statusFilter, toast]
  );

  useEffect(() => {
    let cancelled = false;

    const loadTodos = async () => {
      try {
        const response = await fetch(
          `/api/todos?page=1&search=${encodeURIComponent(
            debouncedSearchTerm
          )}&status=${statusFilter}`
        );
        const data = (await response.json()) as TodosApiResponse;
        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch todos");
        }
        if (cancelled) return;
        applyTodoData(data);
        setIsLoading(false);
      } catch (err) {
        if (cancelled) return;
        setIsLoading(false);
        toast({
          title: "Error",
          description:
            err instanceof Error
              ? err.message
              : "Failed to fetch todos. Please try again.",
          variant: "destructive",
        });
      }
    };

    void loadTodos();

    return () => {
      cancelled = true;
    };
  }, [applyTodoData, debouncedSearchTerm, statusFilter, toast]);

  useEffect(() => {
    let cancelled = false;

    const loadSubscriptionStatus = async () => {
      try {
        const response = await fetch("/api/subscription");
        if (response.ok) {
          const data = (await response.json()) as { isSubscribed: boolean };
          if (!cancelled) {
            setIsSubscribed(data.isSubscribed);
          }
        }
      } catch {
        // Ignore transient subscription fetch errors
      }
    };

    void loadSubscriptionStatus();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAddTodo = async (title: string): Promise<boolean> => {
    try {
      const response = await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });

      const contentType = response.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? ((await response.json().catch(() => null)) as {
            error?: string;
          } | null)
        : null;

      if (!response.ok || !contentType.includes("application/json")) {
        throw new Error(
          data?.error ||
            `Failed to add todo (HTTP ${response.status}). Please sign in again or check server logs.`
        );
      }

      await fetchTodos(1);
      toast({
        title: "Task added",
        description: "Saved to your workspace.",
      });
      return true;
    } catch (err) {
      toast({
        title: "Could not add task",
        description:
          err instanceof Error
            ? err.message
            : "Failed to add todo. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  };

  const handleUpdateTodo = async (id: string, completed: boolean) => {
    try {
      const response = await fetch(`/api/todos/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        throw new Error(data?.error || "Failed to update todo");
      }
      await fetchTodos(currentPage);
      toast({
        title: completed ? "Task completed" : "Task reopened",
        description: completed
          ? "Moved to completed."
          : "Returned to active tasks.",
      });
    } catch (err) {
      toast({
        title: "Update failed",
        description:
          err instanceof Error
            ? err.message
            : "Failed to update todo. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleEditTodoTitle = async (
    id: string,
    title: string
  ): Promise<boolean> => {
    try {
      const response = await fetch(`/api/todos/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        throw new Error(data?.error || "Failed to rename todo");
      }
      await fetchTodos(currentPage);
      toast({
        title: "Task updated",
        description: "Changes saved.",
      });
      return true;
    } catch (err) {
      toast({
        title: "Update failed",
        description:
          err instanceof Error
            ? err.message
            : "Failed to update todo. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  };

  const handleDeleteTodo = async (id: string) => {
    try {
      const response = await fetch(`/api/todos/${id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        throw new Error(data?.error || "Failed to delete todo");
      }
      const nextPage =
        todos.length === 1 && currentPage > 1 ? currentPage - 1 : currentPage;
      await fetchTodos(nextPage);
      toast({
        title: "Task deleted",
        description: "Removed from your workspace.",
      });
    } catch (err) {
      toast({
        title: "Delete failed",
        description:
          err instanceof Error
            ? err.message
            : "Failed to delete todo. Please try again.",
        variant: "destructive",
      });
    }
  };

  const displayName =
    user?.firstName || user?.emailAddresses?.[0]?.emailAddress || null;
  const completionRate =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const reachedFreeLimit = !isSubscribed && totalCount >= 3;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Page Header */}
      <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
            Tasks
          </h1>
          <p className="text-sm text-muted-foreground">
            {displayName
              ? `Welcome back, ${displayName}.`
              : "Organize and track your daily tasks."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSubscribed ? "bg-emerald-600" : "bg-neutral-400"
              }`}
            />
            {isSubscribed ? (
              "Pro plan"
            ) : (
              <span className="tabular-nums">
                Free &middot; {totalCount}/3 tasks
              </span>
            )}
          </span>
          <Link
            href="/subscribe"
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            {isSubscribed ? "Manage billing" : "Upgrade"}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Open Horizontal Metrics Bar */}
      <section
        aria-label="Task summary"
        className="grid grid-cols-2 gap-y-4 border-b border-border py-5 sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:divide-border"
      >
        <div className="sm:pr-6">
          <p className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            Total
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {totalCount}
          </p>
        </div>

        <div className="sm:px-6">
          <p className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            Active
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {activeCount}
          </p>
        </div>

        <div className="sm:px-6">
          <p className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            Completed
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {completedCount}
          </p>
        </div>

        <div className="flex flex-col justify-between sm:pl-6">
          <div className="flex items-baseline justify-between">
            <p className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Progress
            </p>
            <span className="font-mono text-xs font-medium text-foreground tabular-nums">
              {completionRate}%
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-emerald-700 transition-all duration-300 dark:bg-emerald-500"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>
      </section>

      {/* Task Composer */}
      <section aria-label="Create task" className="mt-7 space-y-3">
        <TodoForm onSubmit={handleAddTodo} disabled={reachedFreeLimit} />

        {reachedFreeLimit && (
          <Alert variant="warning">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <span>
                You&apos;ve used all 3 tasks included in the Free plan.{" "}
                <Link
                  href="/subscribe"
                  className="font-medium underline underline-offset-4 hover:opacity-80"
                >
                  Upgrade to Pro
                </Link>{" "}
                for unlimited tasks.
              </span>
            </AlertDescription>
          </Alert>
        )}
      </section>

      {/* Task List Workspace */}
      <section
        aria-label="Task list"
        className="mt-6 overflow-hidden rounded-lg border border-border bg-card shadow-2xs"
      >
        {/* List Toolbar */}
        <div className="flex flex-col gap-3 border-b border-border bg-muted/35 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Filter tasks by status"
            className="flex items-center gap-1"
          >
            {(
              [
                { key: "all", label: "All", count: totalCount },
                { key: "active", label: "Active", count: activeCount },
                { key: "completed", label: "Completed", count: completedCount },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "bg-card text-foreground shadow-2xs ring-1 ring-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search tasks..."
              aria-label="Search tasks"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-8 bg-card pr-7 pl-8 text-xs shadow-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Rows */}
        {isLoading ? (
          <div className="divide-y divide-border">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="flex items-center justify-between px-4 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="h-[18px] w-[18px] animate-pulse rounded-[5px] bg-muted" />
                  <div className="h-3.5 w-48 animate-pulse rounded bg-muted" />
                </div>
                <div className="h-3 w-12 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : todos.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-foreground">
              {searchTerm || statusFilter !== "all"
                ? "No matching tasks"
                : "No tasks yet"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {searchTerm || statusFilter !== "all"
                ? "Adjust your search query or switch filters to see other tasks."
                : "Type a task in the input above and press Enter to add it."}
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border">
              {todos.map((todo) => (
                <TodoItem
                  key={todo.id}
                  todo={todo}
                  onUpdate={handleUpdateTodo}
                  onEditTitle={handleEditTodoTitle}
                  onDelete={handleDeleteTodo}
                />
              ))}
            </ul>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={(page) => void fetchTodos(page)}
            />
          </>
        )}
      </section>
    </div>
  );
}
