import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { hasActiveRole } from "../../src/modules/auth/utils/profile-access.ts";
import { makeIlikePattern, parseRegistryPage } from "../../src/lib/registry-directory.ts";
import { validateViolationInput } from "../../src/modules/violations/schemas/violation-input.ts";
import { formatViolationFine, formatViolationStatus } from "../../src/modules/violations/utils/violation-display.ts";
import { getViolationSaveError, getViolationStatusError } from "../../src/modules/violations/utils/violation-errors.ts";
import { readViolationSearch } from "../../src/modules/violations/utils/violation-directory.ts";

const source = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("violation creation and editing normalize text and accept an exact NGN amount", () => {
  assert.deepEqual(validateViolationInput({
    name: "  Failure to stop  ",
    description: "  Stop line not observed  ",
    fineAmount: "1250.50",
  }), {
    success: true,
    data: { name: "Failure to stop", description: "Stop line not observed", fineAmount: 1250.5 },
  });
  assert.deepEqual(validateViolationInput({ name: "No description", description: "  ", fineAmount: "0" }), {
    success: true,
    data: { name: "No description", description: null, fineAmount: 0 },
  });
});

test("violation input rejects missing, overlong, and control-character names", () => {
  for (const name of [undefined, null, " \t\n ", "x".repeat(121), "bad\nname"]) {
    assert.equal(validateViolationInput({ name, description: "", fineAmount: "10" }).success, false);
  }
  assert.equal(validateViolationInput({ name: "x".repeat(120), description: "", fineAmount: "10" }).success, true);
});

test("fine validation enforces non-negative numeric(12,2) values", () => {
  for (const fineAmount of ["-0.01", "+1", "1e2", "1.001", "10000000000", "", "NaN", null]) {
    assert.equal(validateViolationInput({ name: "Speeding", description: "", fineAmount }).success, false, String(fineAmount));
  }
  assert.equal(validateViolationInput({ name: "Speeding", description: "", fineAmount: "9999999999.99" }).success, true);
  assert.equal(validateViolationInput({ name: "Speeding", description: "x".repeat(2001), fineAmount: "1" }).success, false);
});

test("violation directory search trims and bounds its query and safely parses pagination", () => {
  assert.deepEqual(readViolationSearch({ name: "  Dangerous driving  " }), { name: "Dangerous driving" });
  assert.equal(readViolationSearch({ name: "x".repeat(130) }).name.length, 120);
  assert.equal(readViolationSearch({ name: ["ignored"] }).name, "");
  assert.equal(parseRegistryPage("3"), 3);
  assert.equal(parseRegistryPage("1.5"), 1);
  assert.equal(makeIlikePattern("dangerous_%"), "%dangerous\\_\\%%");

  const query = source("../../src/modules/violations/queries/violations.ts");
  assert.match(query, /from\("violation_types"\)/);
  assert.match(query, /\.ilike\("name", makeIlikePattern\(filters\.name\)\)/);
  assert.match(query, /\.order\("name", \{ ascending: true \}\)/);
  assert.match(query, /\.range\(/);
  assert.match(query, /count: "exact"/);
  const editSelection = query.match(/\.select\("([^"]+)"\)\s*\.eq\("id"/);
  assert.ok(editSelection);
  assert.equal(editSelection[1].includes("created_by"), false);
  assert.equal(editSelection[1].includes("updated_by"), false);
});

test("violation directory displays configured details, NGN status, empty state and paging", () => {
  const directory = source("../../src/modules/violations/components/violation-directory.tsx");
  for (const text of ["violation.name", "violation.description", "violation.fine_amount", "violation.is_active", "Clear search", "No violation categories configured"]) {
    assert.ok(directory.includes(text), `missing directory content: ${text}`);
  }
  assert.match(directory, /aria-label="Violation category pages"/);
  assert.match(directory, /registryPageHref\("\/violations"/);
  assert.equal(formatViolationFine(1234.5), "NGN 1,234.50");
  assert.equal(formatViolationStatus(true), "Active");
  assert.equal(formatViolationStatus(false), "Inactive");
});

test("case-insensitive duplicate names and write failures return safe user-facing errors", () => {
  assert.match(getViolationSaveError("23505"), /already exists, ignoring letter case/i);
  assert.match(getViolationSaveError("42501"), /not authorized/i);
  assert.match(getViolationSaveError("XX000"), /could not be saved/i);
  assert.match(getViolationStatusError("XX000"), /status could not be changed/i);
});

test("active Administrator authorization allows only that role and denies inactive or absent profiles", () => {
  assert.equal(hasActiveRole({ role: "administrator", is_active: true }, "administrator"), true);
  assert.equal(hasActiveRole({ role: "traffic_officer", is_active: true }, "administrator"), false);
  assert.equal(hasActiveRole({ role: "finance_officer", is_active: true }, "administrator"), false);
  assert.equal(hasActiveRole({ role: "administrator", is_active: false }, "administrator"), false);
  assert.equal(hasActiveRole(null, "administrator"), false);
});

test("every violation management route checks the active Administrator on the server", () => {
  for (const path of [
    "../../src/app/(dashboard)/violations/page.tsx",
    "../../src/app/(dashboard)/violations/new/page.tsx",
    "../../src/app/(dashboard)/violations/[violationId]/edit/page.tsx",
  ]) {
    assert.match(source(path), /await requireActiveRole\("administrator"\)/, path);
  }
});

test("all Server Actions reauthorize and use the signed-in database client without delete or metadata writes", () => {
  const actions = source("../../src/modules/violations/actions/violations.ts");
  assert.equal((actions.match(/await requireActiveRole\("administrator"\)/g) ?? []).length, 3);
  assert.match(actions, /createSupabaseServerClient/);
  assert.doesNotMatch(actions, /createSupabaseAdminClient|service_role|SUPABASE_SERVICE_ROLE_KEY/);
  assert.doesNotMatch(actions, /created_by|updated_by|created_at|updated_at|\.delete\(/);
  assert.match(actions, /\.insert\(\{/);
  assert.match(actions, /\.update\(\{/);
  assert.match(actions, /revalidatePath\("\/violations"\)/);
});

test("create and edit forms provide required accessible fields and pending/error/success states", () => {
  const form = source("../../src/modules/violations/components/violation-form.tsx");
  assert.match(form, /useActionState/);
  assert.match(form, /disabled=\{pending\}/);
  assert.match(form, /role="alert"/);
  assert.match(form, /role="status"/);
  assert.match(form, /name="name"/);
  assert.match(form, /name="description"/);
  assert.match(form, /name="fineAmount"/);
  assert.match(form, /step="0\.01"/);
  assert.match(form, /9999999999\.99/);
});

test("activation and deactivation require confirmation and disable duplicate submissions", () => {
  const form = source("../../src/modules/violations/components/violation-activation-form.tsx");
  const actions = source("../../src/modules/violations/actions/violations.ts");
  assert.match(form, /window\.confirm/);
  assert.match(form, /disabled=\{pending\}/);
  assert.match(form, /aria-label=\{.*name\}/);
  assert.match(actions, /setViolationActiveAction/);
  assert.match(actions, /activeValue === "true"/);
});

test("list and edit routes display safe query errors and reject invalid identifiers", () => {
  const listPage = source("../../src/app/(dashboard)/violations/page.tsx");
  const editPage = source("../../src/app/(dashboard)/violations/[violationId]/edit/page.tsx");
  assert.match(listPage, /result\.state === "error"/);
  assert.match(listPage, /role="alert"/);
  assert.match(editPage, /isViolationId\(violationId\)/);
  assert.match(editPage, /notFound\(\)/);
  assert.match(editPage, /result\.state === "error"/);
  assert.match(source("../../src/app/(dashboard)/violations/loading.tsx"), /aria-busy="true"/);
});

test("only Administrator navigation exposes violation management", () => {
  const navigation = source("../../src/modules/auth/utils/role-navigation.ts");
  assert.match(navigation, /administratorNavigation[\s\S]*href: "\/violations"/);
  assert.doesNotMatch(navigation.slice(navigation.indexOf("const trafficOfficerNavigation")), /href: "\/violations"/);
});
