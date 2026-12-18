"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import type { NavigationItem } from "@/modules/auth/types/auth";

function currentNavigationHref(pathname: string, items: readonly NavigationItem[]): string | null {
  return items
    .filter((item) => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`)))
    .sort((left, right) => right.href.length - left.href.length)[0]?.href ?? null;
}

type PrimaryNavigationProps = {
  items: readonly NavigationItem[];
  variant?: "desktop" | "mobile";
  userName?: string;
  userRole?: string;
};

export function PrimaryNavigation({
  items,
  variant = "desktop",
  userName,
  userRole,
}: PrimaryNavigationProps) {
  const pathname = usePathname();
  const currentHref = currentNavigationHref(pathname, items);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  if (variant === "mobile") {
    return (
      <div className="mobile-navigation">
        <button
          aria-controls="mobile-primary-navigation"
          aria-expanded={isOpen}
          aria-label={isOpen ? "Close navigation" : "Open navigation"}
          className="mobile-navigation-toggle"
          onClick={() => setIsOpen((open) => !open)}
          type="button"
        >
          <span aria-hidden="true" className="mobile-navigation-icon" />
        </button>
        <div className="mobile-navigation-panel" hidden={!isOpen} id="mobile-primary-navigation">
          {userName || userRole ? (
            <div className="mobile-navigation-user">
              {userName ? <p className="mobile-navigation-user-name">{userName}</p> : null}
              {userRole ? <p className="mobile-navigation-user-role">{userRole.replaceAll("_", " ")}</p> : null}
            </div>
          ) : null}
          <nav aria-label="Primary navigation">
            <ul className="mobile-navigation-list">
              {items.map((item) => {
                const current = currentHref === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      aria-current={current ? "page" : undefined}
                      className="mobile-navigation-link"
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>
    );
  }

  return (
    <nav aria-label="Primary navigation" className="desktop-navigation">
      <ul className="desktop-navigation-list">
        {items.map((item) => {
          const current = currentHref === item.href;

          return (
            <li key={item.href}>
              <Link
                aria-current={current ? "page" : undefined}
                className="desktop-navigation-link"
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
