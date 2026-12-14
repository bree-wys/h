import { Suspense } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/logo";
import { BottomNav, SideNav } from "@/components/nav";
import { Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";

async function UserNav({ variant }: { variant: "side" | "bottom" }) {
  const user = await requireUser();
  if (variant === "bottom") return <BottomNav role={user.role} />;
  return (
    <div className="flex h-full flex-col">
      <SideNav role={user.role} />
      <div className="mt-auto border-t border-slate-200 pt-4">
        <Link href="/compte" className="block rounded-lg px-3 py-2 hover:bg-slate-100">
          <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
          <p className="truncate text-xs text-slate-500">
            {user.role === "admin" ? "Administrateur" : "Agent de ménage"}
          </p>
        </Link>
        <form action={logout}>
          <button type="submit" className="btn-ghost mt-1 w-full justify-start">
            <LogOut />
            Se déconnecter
          </button>
        </form>
      </div>
    </div>
  );
}

function NavSkeleton() {
  return (
    <div className="space-y-2">
      {[0, 1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-10" />
      ))}
    </div>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh lg:flex">
      {/* Barre latérale (ordinateur) */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 flex h-dvh flex-col p-4">
          <Link href="/" className="mb-8 px-2 pt-2">
            <Logo />
          </Link>
          <nav aria-label="Navigation principale" className="flex-1">
            <Suspense fallback={<NavSkeleton />}>
              <UserNav variant="side" />
            </Suspense>
          </nav>
        </div>
      </aside>

      {/* En-tête (mobile) */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/">
          <Logo />
        </Link>
      </header>

      <main className="min-w-0 flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      {/* Navigation basse (mobile) */}
      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <Suspense fallback={<div className="h-16" />}>
          <UserNav variant="bottom" />
        </Suspense>
      </nav>
    </div>
  );
}
