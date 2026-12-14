"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  ListChecks,
  UserRound,
  Users,
} from "lucide-react";

const ADMIN_LINKS = [
  { href: "/tableau-de-bord", label: "Tableau de bord", short: "Accueil", icon: LayoutDashboard },
  { href: "/calendrier", label: "Calendrier", short: "Calendrier", icon: CalendarDays },
  { href: "/menages", label: "Ménages", short: "Ménages", icon: ClipboardList },
  { href: "/logements", label: "Logements", short: "Logements", icon: Building2 },
  { href: "/equipe", label: "Équipe", short: "Équipe", icon: Users },
];

const CLEANER_LINKS = [
  { href: "/missions", label: "Mes missions", short: "Missions", icon: ListChecks },
  { href: "/compte", label: "Mon compte", short: "Compte", icon: UserRound },
];

function linksFor(role: "admin" | "cleaner") {
  return role === "admin" ? ADMIN_LINKS : CLEANER_LINKS;
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function SideNav({ role }: { role: "admin" | "cleaner" }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-1">
      {linksFor(role).map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition [&_svg]:size-[18px] ${
                active
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-ink"
              }`}
            >
              <Icon />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function BottomNav({ role }: { role: "admin" | "cleaner" }) {
  const pathname = usePathname();
  const links = linksFor(role);
  return (
    <ul className="flex">
      {links.map(({ href, short, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href} className="flex-1">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium [&_svg]:size-[22px] ${
                active ? "text-brand-700" : "text-slate-500"
              }`}
            >
              <Icon />
              {short}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
