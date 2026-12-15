import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const protectedPages = [
  ["../../src/app/(dashboard)/vehicles/page.tsx", 'requireVehicleOffenderRegistryAccess("read")'],
  ["../../src/app/(dashboard)/vehicles/new/page.tsx", 'requireVehicleOffenderRegistryAccess("create")'],
  ["../../src/app/(dashboard)/vehicles/[vehicleId]/page.tsx", 'requireVehicleOffenderRegistryAccess("read")'],
  ["../../src/app/(dashboard)/offenders/page.tsx", 'requireVehicleOffenderRegistryAccess("read")'],
  ["../../src/app/(dashboard)/offenders/new/page.tsx", 'requireVehicleOffenderRegistryAccess("create")'],
  ["../../src/app/(dashboard)/offenders/[offenderId]/page.tsx", 'requireVehicleOffenderRegistryAccess("read")'],
];

test("every registry URL performs active-profile and role authorization on the server", () => {
  for (const [path, operation] of protectedPages) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.ok(source.includes(`await ${operation}`), path);
  }
});

test("registry Server Actions authorize creation and recheck ownership for updates", () => {
  const vehicleActions = readFileSync(new URL("../../src/modules/vehicles/actions/vehicles.ts", import.meta.url), "utf8");
  const offenderActions = readFileSync(new URL("../../src/modules/offenders/actions/offenders.ts", import.meta.url), "utf8");
  for (const source of [vehicleActions, offenderActions]) {
    assert.equal((source.match(/await requireVehicleOffenderRegistryAccess\("create"\)/g) ?? []).length, 1);
    assert.equal((source.match(/await requireVehicleOffenderRecordUpdate\(/g) ?? []).length, 1);
    assert.match(source, /createSupabaseServerClient/);
    assert.doesNotMatch(source, /service_role|SUPABASE_SERVICE_ROLE_KEY/);
  }
});

test("registry search Server Actions reauthorize read access independently of page navigation", () => {
  const directoryActions = [
    "../../src/modules/vehicles/actions/vehicle-directory.ts",
    "../../src/modules/offenders/actions/offender-directory.ts",
  ];
  for (const path of directoryActions) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(source, /await requireVehicleOffenderRegistryAccess\("read"\)/, path);
    assert.match(source, /get(?:Vehicle|Offender)Directory\(/, path);
  }
});

test("registry search does not place identifying search values in GET query strings", () => {
  const vehicleDirectory = readFileSync(new URL("../../src/modules/vehicles/components/vehicle-directory.tsx", import.meta.url), "utf8");
  const offenderDirectory = readFileSync(new URL("../../src/modules/offenders/components/offender-directory.tsx", import.meta.url), "utf8");
  assert.match(vehicleDirectory, /action=\{formAction\}/);
  assert.match(offenderDirectory, /action=\{formAction\}/);
  assert.doesNotMatch(vehicleDirectory, /method="get"/);
  assert.doesNotMatch(offenderDirectory, /method="get"/);
});
