import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("OpenStreetMap tile failures show a status while keeping saved road content available", async () => {
  const [map, dashboard] = await Promise.all([
    readFile(new URL("../../src/modules/roads/components/roads-map.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../src/modules/dashboard/components/dashboard-screen.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(map, /tileLayer\.on\("tileerror"/);
  assert.match(map, /setMapError\(true\)/);
  assert.match(map, /catch\(\(\) => \{/);
  assert.match(map, /role="status"/);
  assert.match(map, /Map tiles are unavailable\. The saved road list remains available below\./);
  assert.match(map, /content\.append\(title, area, condition, freshness, sourceLine\)/);
  assert.match(dashboard, /Road conditions|roadConditions/);
  assert.match(map, /https:\/\/tile\.openstreetmap\.org/);
  assert.doesNotMatch(map, /google\.com\/maps|traffic.*api|service.role/i);
});
