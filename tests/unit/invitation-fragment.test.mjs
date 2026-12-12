import assert from "node:assert/strict";
import { test } from "node:test";

import { getInvitationSessionTokens } from "../../src/modules/auth/utils/invitation-fragment.ts";

test("accepts a Supabase default invite session fragment", () => {
  const tokens = getInvitationSessionTokens(
    "#access_token=synthetic-access&refresh_token=synthetic-refresh&token_type=bearer&type=invite",
  );

  assert.deepEqual(tokens, {
    accessToken: "synthetic-access",
    refreshToken: "synthetic-refresh",
  });
});

test("rejects fragments for other Auth flows", () => {
  assert.equal(
    getInvitationSessionTokens(
      "#access_token=synthetic-access&refresh_token=synthetic-refresh&token_type=bearer&type=recovery",
    ),
    null,
  );
});

test("rejects incomplete or failed invitation redirects", () => {
  assert.equal(getInvitationSessionTokens(""), null);
  assert.equal(getInvitationSessionTokens("#type=invite&error=access_denied"), null);
  assert.equal(
    getInvitationSessionTokens("#access_token=synthetic-access&token_type=bearer&type=invite"),
    null,
  );
});

test("rejects oversized fragments", () => {
  assert.equal(getInvitationSessionTokens(`#${"x".repeat(16384)}`), null);
});
