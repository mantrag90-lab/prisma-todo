"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/BackButton";
import { useToast } from "@/hooks/use-toast";

const PLAN_COMPARISON = [
  {
    feature: "Task capacity",
    free: "Up to 3 tasks",
    pro: "Unlimited",
  },
  {
    feature: "PostgreSQL persistence",
    free: "Included",
    pro: "Included",
  },
  {
    feature: "Search & status filters",
    free: "Included",
    pro: "Included",
  },
  {
    feature: "Inline task editing",
    free: "Included",
    pro: "Included",
  },
  {
    feature: "Cancellation",
    free: "—",
    pro: "Instant, anytime",
  },
];

export default function SubscribePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscriptionEnds, setSubscriptionEnds] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadSubscriptionStatus = async () => {
      try {
        const response = await fetch("/api/subscription");
        if (response.ok) {
          const data = (await response.json()) as {
            isSubscribed: boolean;
            subscriptionEnds: string | null;
          };
          if (!cancelled) {
            setIsSubscribed(data.isSubscribed);
            setSubscriptionEnds(data.subscriptionEnds);
          }
        } else {
          throw new Error("Failed to fetch subscription status");
        }
      } catch {
        if (!cancelled) {
          toast({
            title: "Error",
            description:
              "Failed to fetch subscription status. Please try again.",
            variant: "destructive",
          });
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadSubscriptionStatus();

    return () => {
      cancelled = true;
    };
  }, [toast]);

  const handleSubscribe = async () => {
    setIsUpdating(true);
    try {
      const response = await fetch("/api/subscription", { method: "POST" });
      if (response.ok) {
        const data = (await response.json()) as {
          subscriptionEnds: string | null;
        };
        setIsSubscribed(true);
        setSubscriptionEnds(data.subscriptionEnds);
        router.refresh();
        toast({
          title: "Pro plan activated",
          description: "You now have unlimited tasks in your workspace.",
        });
      } else {
        const errorData = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(errorData?.error || "Failed to subscribe");
      }
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "An error occurred while subscribing. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCancelSubscription = async () => {
    setIsUpdating(true);
    try {
      const response = await fetch("/api/subscription", { method: "DELETE" });
      if (response.ok) {
        setIsSubscribed(false);
        setSubscriptionEnds(null);
        router.refresh();
        toast({
          title: "Subscription cancelled",
          description: "Your account has been switched back to the Free plan.",
        });
      } else {
        throw new Error("Failed to cancel subscription");
      }
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Could not cancel subscription.",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-16 text-sm text-muted-foreground sm:px-6">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading billing details...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <BackButton />

      {/* Open Header */}
      <header className="border-b border-border pb-6">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
          Billing &amp; Plan
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your workspace capacity and subscription status.
        </p>
      </header>

      {/* Two-column editorial layout */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Current Status */}
        <section className="space-y-6 lg:col-span-5">
          <div className="space-y-1">
            <p className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              Current Plan
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                {isSubscribed ? "Pro" : "Free"}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  isSubscribed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : "border-border bg-muted text-muted-foreground"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isSubscribed ? "bg-emerald-600" : "bg-neutral-400"
                  }`}
                />
                {isSubscribed ? "Active" : "Limited to 3 tasks"}
              </span>
            </div>
          </div>

          <dl className="divide-y divide-border border-t border-b border-border text-sm">
            <div className="flex items-center justify-between py-3">
              <dt className="text-muted-foreground">Task limit</dt>
              <dd className="font-medium text-foreground">
                {isSubscribed ? "Unlimited" : "3 tasks"}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-muted-foreground">Cycle renews</dt>
              <dd className="font-mono text-xs text-foreground tabular-nums">
                {isSubscribed && subscriptionEnds
                  ? new Date(subscriptionEnds).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })
                  : "—"}
              </dd>
            </div>
          </dl>

          <p className="text-[13px] leading-relaxed text-muted-foreground">
            {isSubscribed
              ? "Your workspace has unrestricted task storage. You can downgrade back to the Free tier at any time."
              : "Upgrade to Pro to remove the 3-task limit and store unlimited tasks in your workspace."}
          </p>

          <div>
            {isSubscribed ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleCancelSubscription}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Cancel subscription"
                )}
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                onClick={handleSubscribe}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Activating Pro...
                  </>
                ) : (
                  "Upgrade to Pro"
                )}
              </Button>
            )}
          </div>
        </section>

        {/* Plan Comparison Table */}
        <section className="lg:col-span-7">
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="grid grid-cols-[1.4fr_1fr_1fr] border-b border-border bg-muted/40 px-4 py-2.5 text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              <span>Feature</span>
              <span>Free</span>
              <span className="text-foreground">Pro</span>
            </div>

            <div className="divide-y divide-border text-[13px]">
              {PLAN_COMPARISON.map((row) => (
                <div
                  key={row.feature}
                  className="grid grid-cols-[1.4fr_1fr_1fr] items-center px-4 py-3.5"
                >
                  <span className="font-medium text-foreground">
                    {row.feature}
                  </span>
                  <span className="text-muted-foreground">{row.free}</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                    {row.pro}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
