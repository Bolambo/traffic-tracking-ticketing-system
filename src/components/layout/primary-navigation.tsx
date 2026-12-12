"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { NavigationItem } from "@/modules/auth/types/auth";

function isCurrentPage(pathname: string, href: string): boolean {
  return pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
}

export function PrimaryNavigation({ items }: { items: readonly NavigationItem[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary navigation">
      <ul className="flex gap-1 overflow-x-auto lg:flex-col">
        {items.map((item) => {
          const current = isCurrentPage(pathname, item.href);

          return (
            <li className="shrink-0 lg:shrink" key={item.href}>
              <Link
                aria-current={current ? "page" : undefined}
                className={`block rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  current
                    ? "bg-slate-950 text-white shadow-sm"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                }`}
                href={item.href}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
