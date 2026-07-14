import Link from "next/link";
import { LogOut, Soup } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signout } from "@/app/login/actions";
import { NavLinks } from "@/components/nav-links";

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-2 px-4 sm:gap-6">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label="Little Bites — dashboard"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Soup className="size-4.5" aria-hidden />
            </span>
            <span className="hidden font-heading text-lg font-semibold tracking-tight whitespace-nowrap sm:block">
              Little Bites
            </span>
          </Link>
          <NavLinks />
          <form action={signout} className="ml-auto">
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              aria-label="Sign out"
            >
              <LogOut className="sm:hidden" aria-hidden />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {children}
      </main>
    </div>
  );
}
