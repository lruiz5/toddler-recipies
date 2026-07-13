import Link from "next/link";
import { Button } from "@/components/ui/button";
import { signout } from "@/app/login/actions";
import { NavLinks } from "@/components/nav-links";

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-svh flex-col bg-muted/30">
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-6 px-4">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
            <span aria-hidden>🥣</span>
            <span>Little Bites</span>
          </Link>
          <NavLinks />
          <form action={signout} className="ml-auto">
            <Button type="submit" variant="ghost" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
