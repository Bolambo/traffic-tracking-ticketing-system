import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  detectIncidentImageMimeType,
  validateIncidentEvidenceFiles,
  validateIncidentInput,
  MAX_INCIDENT_EVIDENCE_BYTES,
} from "../../src/modules/incidents/schemas/incident-input.ts";

const roadId = "10000000-0000-4000-8000-000000000001";

test("incident creation accepts the five approved types with an active-road identifier and description", () => {
  const types = ["accident", "vehicle_breakdown", "road_obstruction", "road_closure", "other_traffic_disruption"];
  for (const incidentType of types) {
    const result = validateIncidentInput({ roadId, incidentType, description: "Observed disruption" });
    assert.equal(result.success, true);
  }
});

test("incident input rejects malformed roads, unknown types, empty descriptions and oversized notes", () => {
  for (const input of [
    { roadId: "bad-id", incidentType: "accident", description: "Note" },
    { roadId, incidentType: "invalid", description: "Note" },
    { roadId, incidentType: "accident", description: "  " },
    { roadId, incidentType: "accident", description: "x".repeat(2001) },
  ]) {
    assert.equal(validateIncidentInput(input).success, false);
  }
});

test("incident evidence accepts only up to three nonempty JPEG, PNG or WebP files no larger than 5 MB", () => {
  const allowed = ["image/jpeg", "image/png", "image/webp"].map((type) => ({ name: "evidence", type, size: MAX_INCIDENT_EVIDENCE_BYTES }));
  assert.deepEqual(validateIncidentEvidenceFiles(allowed), { success: true });
  assert.equal(validateIncidentEvidenceFiles([...allowed, allowed[0]]).success, false);
  assert.equal(validateIncidentEvidenceFiles([{ name: "file.svg", type: "image/svg+xml", size: 20 }]).success, false);
  assert.equal(validateIncidentEvidenceFiles([{ name: "large.png", type: "image/png", size: MAX_INCIDENT_EVIDENCE_BYTES + 1 }]).success, false);
  assert.equal(validateIncidentEvidenceFiles([{ name: "empty.png", type: "image/png", size: 0 }]).success, false);
});

test("server-side image signature detection rejects MIME-type spoofing", () => {
  assert.equal(detectIncidentImageMimeType(new Uint8Array([0xff, 0xd8, 0xff, 0x00])), "image/jpeg");
  assert.equal(detectIncidentImageMimeType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
  assert.equal(detectIncidentImageMimeType(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])), "image/webp");
  assert.equal(detectIncidentImageMimeType(new Uint8Array([1, 2, 3, 4])), null);
});

test("Next request limits can carry three maximum-size evidence images to server validation", () => {
  const config = readFileSync(new URL("../../next.config.ts", import.meta.url), "utf8");
  assert.match(config, /proxyClientMaxBodySize:\s*16\s*\*\s*1024\s*\*\s*1024/);
  assert.match(config, /bodySizeLimit:\s*16\s*\*\s*1024\s*\*\s*1024/);
});
