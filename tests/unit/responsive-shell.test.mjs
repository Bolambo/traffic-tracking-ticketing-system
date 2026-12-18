import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("application shell provides desktop rail and an accessible role-aware mobile menu", async () => {
  const [layout, header, navigation, styles, login, passwordSetup, rootLayout] = await Promise.all([
    readFile(new URL("../../src/app/(dashboard)/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/components/layout/application-header.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/components/layout/primary-navigation.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../../src/app/(auth)/login/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/app/(auth)/auth/set-password/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/app/layout.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(header, /Traffic Tracking and Ticket System/);
  assert.match(header, /variant="mobile"/);
  assert.match(layout, /app-sidebar/);
  assert.match(layout, /variant="desktop"|<PrimaryNavigation items=\{navigation\}/);
  assert.match(navigation, /aria-expanded=\{isOpen\}/);
  assert.match(navigation, /aria-controls="mobile-primary-navigation"/);
  assert.match(navigation, /userName\?: string/);
  assert.match(navigation, /userRole\?: string/);
  assert.match(navigation, /event\.key === "Escape"/);
  assert.match(navigation, /onClick=\{\(\) => setIsOpen\(false\)\}/);
  assert.match(styles, /@media \(max-width: 1023px\)/);
  assert.match(styles, /@media \(max-width: 639px\)/);
  assert.match(styles, /min-width: 320px/);
  assert.match(styles, /env\(safe-area-inset-top\)/);
  assert.match(styles, /:focus-visible/);
  assert.match(styles, /min-height: 2\.75rem/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(login, /className="auth-layout"/);
  assert.match(login, /className="auth-card/);
  assert.match(passwordSetup, /className="auth-layout"/);
  assert.match(passwordSetup, /className="auth-card/);
  assert.match(rootLayout, /viewportFit: "cover"/);
});

test("official application name is consistent in navigation, auth, metadata, tickets, and receipts", async () => {
  const files = [
    "../../src/components/layout/application-header.tsx",
    "../../src/app/(auth)/login/page.tsx",
    "../../src/app/(auth)/auth/set-password/page.tsx",
    "../../src/app/layout.tsx",
    "../../src/modules/tickets/components/ticket-document.tsx",
    "../../src/modules/payments/components/receipt-document.tsx",
  ];
  const contents = await Promise.all(
    files.map((path) => readFile(new URL(path, import.meta.url), "utf8")),
  );
  const officialName = "Traffic Tracking and Ticket System";

  for (const content of contents) {
    assert.match(content, new RegExp(officialName));
    assert.doesNotMatch(content, /\bOSCAR(?:\s+Traffic Administration)?\b/);
  }
});

test("small-screen layouts keep dashboard metrics, forms, tables, and maps within their containers", async () => {
  const [dashboard, styles, map, reportParts, userManagement] = await Promise.all([
    readFile(new URL("../../src/modules/dashboard/components/dashboard-screen.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../../src/modules/roads/components/roads-map.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/modules/reports/components/report-parts.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/modules/auth/components/user-management.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(dashboard, /grid-cols-1 gap-3 min-\[360px\]:grid-cols-2/);
  assert.match(styles, /main :is\(input/);
  assert.match(styles, /\.app-main \.overflow-x-auto/);
  assert.match(styles, /\.road-map-canvas/);
  assert.match(map, /road-map-canvas/);
  assert.match(styles, /leaflet-control-zoom a/);
  assert.match(styles, /min-height: 2\.75rem/);
  assert.match(reportParts, /overflow-x-auto[\s\S]*role="region" tabIndex=\{0\}/);
  assert.match(userManagement, /overflow-x-auto" role="region" tabIndex=\{0\}/);
});
