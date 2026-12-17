"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useClerk, useUser } from "@clerk/nextjs";
import { Check, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const { user } = useUser();
  const { signOut } = useClerk();

  const isAdmin = user?.publicMetadata?.role === "admin";
  const email = user?.emailAddresses?.[0]?.emailAddress;

  const navLinks = [
    {
      href: "/dashboard",
      label: "Tasks",
      active: pathname === "/dashboard",
    },
    {
      href: "/subscribe",
      label: "Billing",
      active: pathname === "/subscribe",
    },
    ...(isAdmin
      ? [
          {
            href: "/admin/dashboard",
            label: "Admin",
            active: pathname.startsWith("/admin"),
          },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex h-full items-center gap-6">
          <Link
            href={isAdmin ? "/admin/dashboard" : "/dashboard"}
            className="flex items-center gap-2 text-foreground transition-opacity hover:opacity-80"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-[5px] bg-foreground text-background">
              <Check className="h-3.5 w-3.5 stroke-[2.75]" />
            </span>
            <span className="text-sm font-semibold tracking-tight">
              Todo Master
            </span>
          </Link>

          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-border sm:block"
          />

          <nav
            aria-label="Primary navigation"
            className="hidden h-full items-center gap-1 sm:flex"
          >
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative inline-flex h-full items-center px-2.5 text-[13px] font-medium transition-colors",
                  item.active
                    ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {email && (
            <span className="hidden max-w-[200px] truncate text-xs text-muted-foreground md:inline">
              {email}
            </span>
          )}
          <UserButton />
          <span aria-hidden="true" className="h-4 w-px bg-border" />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => signOut({ redirectUrl: "/sign-in" })}
            className="px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center border-t border-border px-4 sm:hidden"
      >
        {navLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "relative flex-1 py-2.5 text-center text-xs font-medium transition-colors",
              item.active
                ? "text-foreground after:absolute after:inset-x-4 after:bottom-0 after:h-[2px] after:bg-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
