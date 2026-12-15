import assert from "node:assert/strict";
import { test } from "node:test";

import {
  clampRegistryPage,
  getRegistryPageCount,
  makeIlikePattern,
  parseRegistryPage,
  registryPageHref,
  REGISTRY_PAGE_SIZE,
} from "../../src/lib/registry-directory.ts";

test("registry pagination parses safe positive page numbers and defaults invalid values", () => {
  assert.equal(parseRegistryPage("2"), 2);
  assert.equal(parseRegistryPage("0"), 1);
  assert.equal(parseRegistryPage("-2"), 1);
  assert.equal(parseRegistryPage("1.5"), 1);
  assert.equal(parseRegistryPage("9007199254740992"), 1);
  assert.equal(REGISTRY_PAGE_SIZE, 20);
});

test("registry pagination handles empty results and clamps stale page numbers", () => {
  assert.equal(getRegistryPageCount(0), 0);
  assert.equal(getRegistryPageCount(21), 2);
  assert.equal(clampRegistryPage(4, 21), 2);
  assert.equal(clampRegistryPage(5, 0), 1);
});

test("search terms treat SQL LIKE wildcard characters as literal input", () => {
  assert.equal(makeIlikePattern("AB%_\\CD"), "%AB\\%\\_\\\\CD%");
});

test("pagination links preserve active search filters and encode values", () => {
  assert.equal(
    registryPageHref("/vehicles", { registration: "AB 123", type: "Car", make: "" }, 3),
    "/vehicles?registration=AB+123&type=Car&page=3",
  );
});
