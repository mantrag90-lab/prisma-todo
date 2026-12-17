"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Check } from "lucide-react";

interface AuthShellProps {
  mode: "sign-in" | "sign-up";
  title: string;
  subtitle: string;
  children: ReactNode;
}

const HIGHLIGHTS = [
  {
    label: "Persistence",
    detail: "Every task synced to PostgreSQL on save.",
  },
  {
    label: "Workflow",
    detail: "Fast search, status filters, and inline edits.",
  },
  {
    label: "Security",
    detail: "Session-backed authentication with Clerk.",
  },
];

export function AuthShell({ mode, title, subtitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row">
      {/* Left Architectural Column */}
      <aside className="hidden flex-col justify-between border-r border-neutral-800 bg-[#111110] p-12 text-neutral-100 lg:flex lg:w-[44%] xl:w-[42%]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-100 text-[#111110]">
            <Check className="h-4 w-4 stroke-[2.75]" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-neutral-100">
            Todo Master
          </span>
        </div>

        <div className="max-w-sm space-y-10">
          <div className="space-y-3">
            <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-neutral-400 uppercase">
              Personal Workspace
            </p>
            <h1 className="text-[32px] leading-[1.15] font-semibold tracking-[-0.03em] text-white">
              Quiet structure for the work that matters today.
            </h1>
            <p className="text-sm leading-relaxed text-neutral-400">
              Capture tasks quickly, filter by status, and keep your list in
              sync across every session without visual clutter.
            </p>
          </div>

          <dl className="divide-y divide-neutral-800/90 border-t border-b border-neutral-800/90">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.label}
                className="grid grid-cols-[100px_1fr] gap-4 py-3.5 text-xs"
              >
                <dt className="font-mono tracking-wide text-neutral-500 uppercase">
                  {item.label}
                </dt>
                <dd className="text-neutral-300">{item.detail}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="text-xs text-neutral-500">
          Todo Master &middot; Focused task management
        </p>
      </aside>

      {/* Right Form Canvas */}
      <main className="flex flex-1 flex-col justify-between px-6 py-8 sm:px-10 lg:px-16">
        {/* Mobile Brand Header */}
        <div className="flex items-center gap-2.5 lg:invisible">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-background">
            <Check className="h-4 w-4 stroke-[2.75]" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            Todo Master
          </span>
        </div>

        <div className="mx-auto my-auto w-full max-w-[380px] py-10">
          {/* Underline Mode Tabs */}
          <nav
            aria-label="Authentication mode"
            className="mb-8 flex gap-6 border-b border-border"
          >
            <Link
              href="/sign-in"
              className={`-mb-px border-b-2 pb-2.5 text-sm font-medium transition-colors ${
                mode === "sign-in"
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className={`-mb-px border-b-2 pb-2.5 text-sm font-medium transition-colors ${
                mode === "sign-up"
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              Create account
            </Link>
          </nav>

          <header className="mb-6 space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
              {title}
            </h2>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </header>

          {children}
        </div>

        <div className="text-center text-xs text-muted-foreground lg:text-left">
          Protected by Clerk authentication
        </div>
      </main>
    </div>
  );
}
