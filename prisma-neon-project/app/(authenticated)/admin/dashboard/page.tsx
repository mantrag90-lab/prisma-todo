"use client";

import { useState, useCallback, useEffect, type FormEvent } from "react";
import { Loader2, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { TodoItem } from "@/components/TodoItem";
import type { Todo, User } from "@/app/generated/prisma/browser";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/Pagination";
import { useDebounceValue } from "usehooks-ts";

interface UserWithTodos extends User {
  todos: Todo[];
}

export default function AdminDashboard() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [debouncedEmail, setDebouncedEmail] = useDebounceValue("", 300);
  const [user, setUser] = useState<UserWithTodos | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchUserData = useCallback(
    async (page: number) => {
      setIsLoading(true);
      try {
        const response = await fetch(
          `/api/admin?email=${encodeURIComponent(debouncedEmail)}&page=${page}`
        );
        if (!response.ok) throw new Error("Failed to fetch user data");
        const data = await response.json();
        setUser(data.user);
        setTotalPages(data.totalPages);
        setCurrentPage(data.currentPage);
      } catch {
        toast({
          title: "Error",
          description: "Failed to fetch user data. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    },
    [debouncedEmail, toast]
  );

  useEffect(() => {
    if (!debouncedEmail) return;
    let cancelled = false;

    const loadUserData = async () => {
      try {
        const response = await fetch(
          `/api/admin?email=${encodeURIComponent(debouncedEmail)}&page=1`
        );
        if (!response.ok) throw new Error("Failed to fetch user data");
        const data = await response.json();
        if (cancelled) return;
        setUser(data.user);
        setTotalPages(data.totalPages);
        setCurrentPage(data.currentPage);
      } catch {
        if (cancelled) return;
        toast({
          title: "Error",
          description: "Failed to fetch user data. Please try again.",
          variant: "destructive",
        });
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadUserData();

    return () => {
      cancelled = true;
    };
  }, [debouncedEmail, toast]);

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setIsLoading(true);
    if (trimmed === debouncedEmail) {
      void fetchUserData(1);
    } else {
      setDebouncedEmail(trimmed);
    }
  };

  const handleUpdateSubscription = async () => {
    try {
      const response = await fetch("/api/admin", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: debouncedEmail,
          isSubscribed: !user?.isSubscribed,
        }),
      });
      if (!response.ok) throw new Error("Failed to update subscription");
      await fetchUserData(currentPage);
      toast({
        title: "Subscription updated",
        description: user?.isSubscribed
          ? "User switched to Free plan."
          : "User upgraded to Pro plan.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to update subscription. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleUpdateTodo = async (id: string, completed: boolean) => {
    try {
      const response = await fetch("/api/admin", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: debouncedEmail,
          todoId: id,
          todoCompleted: completed,
        }),
      });
      if (!response.ok) throw new Error("Failed to update todo");
      await fetchUserData(currentPage);
      toast({
        title: "Task updated",
        description: "Status saved.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to update todo. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleEditTodoTitle = async (
    id: string,
    title: string
  ): Promise<boolean> => {
    try {
      const response = await fetch("/api/admin", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: debouncedEmail,
          todoId: id,
          todoTitle: title,
        }),
      });
      if (!response.ok) throw new Error("Failed to update todo title");
      await fetchUserData(currentPage);
      toast({ title: "Task updated", description: "Title saved." });
      return true;
    } catch {
      toast({
        title: "Error",
        description: "Failed to update todo title. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  };

  const handleDeleteTodo = async (id: string) => {
    try {
      const response = await fetch("/api/admin", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ todoId: id }),
      });
      if (!response.ok) throw new Error("Failed to delete todo");
      await fetchUserData(currentPage);
      toast({
        title: "Task deleted",
        description: "Removed from user's workspace.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete todo. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <header className="border-b border-border pb-6">
        <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
          Administration
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em] text-foreground">
          User Management
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Look up an account by email to manage subscription status and inspect
          tasks.
        </p>
      </header>

      {/* Search Bar */}
      <section aria-label="User lookup" className="mt-6">
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Search user by email address..."
              aria-label="User email address"
              className="h-10 pl-9"
              required
            />
          </div>
          <Button type="submit" size="lg" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Searching
              </>
            ) : (
              "Lookup user"
            )}
          </Button>
        </form>
      </section>

      {/* Results */}
      <div className="mt-8">
        {isLoading ? (
          <div className="flex items-center gap-2 border-t border-border py-12 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading account details...
          </div>
        ) : user ? (
          <div className="space-y-8">
            {/* Account Summary Strip */}
            <section
              aria-label="Account summary"
              className="border-t border-b border-border py-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-8">
                  <div>
                    <dt className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      Email
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-foreground">
                      {user.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      Plan
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          user.isSubscribed
                            ? "bg-emerald-600"
                            : "bg-neutral-400"
                        }`}
                      />
                      {user.isSubscribed ? "Pro" : "Free"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                      Renewal Date
                    </dt>
                    <dd className="mt-1 font-mono text-xs text-foreground tabular-nums">
                      {user.subscriptionEnds
                        ? new Date(user.subscriptionEnds).toLocaleDateString(
                            undefined,
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            }
                          )
                        : "—"}
                    </dd>
                  </div>
                </dl>

                <Button
                  type="button"
                  variant={user.isSubscribed ? "outline" : "default"}
                  size="sm"
                  onClick={handleUpdateSubscription}
                >
                  {user.isSubscribed ? "Revoke Pro" : "Grant Pro"}
                </Button>
              </div>
            </section>

            {/* User Tasks List */}
            <section aria-label="User tasks">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  User Tasks
                </h2>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {user.todos.length} shown
                </span>
              </div>

              {user.todos.length > 0 ? (
                <div className="overflow-hidden rounded-lg border border-border bg-card shadow-2xs">
                  <ul className="divide-y divide-border">
                    {user.todos.map((todo) => (
                      <TodoItem
                        key={todo.id}
                        todo={todo}
                        isAdmin={true}
                        onUpdate={handleUpdateTodo}
                        onEditTitle={handleEditTodoTitle}
                        onDelete={handleDeleteTodo}
                      />
                    ))}
                  </ul>
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={(page) => void fetchUserData(page)}
                  />
                </div>
              ) : (
                <div className="rounded-lg border border-border bg-card px-6 py-12 text-center">
                  <p className="text-sm font-medium text-foreground">
                    No tasks found
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    This user has not created any tasks yet.
                  </p>
                </div>
              )}
            </section>
          </div>
        ) : debouncedEmail ? (
          <div className="rounded-lg border border-border bg-card px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No account matched &ldquo;{debouncedEmail}&rdquo;
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Check the email address and try searching again.
            </p>
          </div>
        ) : (
          <div className="border-t border-border py-12 text-center">
            <p className="text-xs text-muted-foreground">
              Enter a user&apos;s email above to view their subscription status
              and tasks.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
