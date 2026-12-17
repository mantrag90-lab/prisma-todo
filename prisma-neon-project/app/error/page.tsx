"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.push("/sign-in");
    }, 5000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-16 text-center">
      <div className="mx-auto max-w-sm space-y-5">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-destructive/25 bg-destructive/10 text-destructive">
          <AlertCircle className="h-5 w-5" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-[11px] font-medium tracking-[0.1em] text-muted-foreground uppercase">
            Unexpected Error
          </p>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
            Something went wrong
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            We couldn&apos;t complete that request. You&apos;ll be redirected to
            the sign-in page in 5 seconds.
          </p>
        </div>

        <div className="pt-2">
          <Button
            type="button"
            size="lg"
            onClick={() => router.push("/sign-in")}
          >
            <ArrowLeft className="h-4 w-4" />
            Return to sign in
          </Button>
        </div>
      </div>
    </main>
  );
}
