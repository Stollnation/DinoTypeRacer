import assert from "node:assert/strict";
import test from "node:test";
import { mobileEmailDraft, mobileGameLink } from "../src/mobile-links.js";

test("mobile handoff preserves a Challenge link but not private game or classroom state", () => {
  const root = "https://dinotyperacer.jonstoll.com/";
  assert.equal(mobileGameLink("#challenge"), root + "#challenge");
  for (const hash of ["", "#ready", "#room/1234", "#profile"]) assert.equal(mobileGameLink(hash), root);
});

test("email drafts use the player's recipient and a public desktop link, with no email in the shared URL", () => {
  const draft = new URL(mobileEmailDraft(" player+race@example.com ", "#challenge"));
  assert.equal(draft.protocol, "mailto:");
  assert.equal(decodeURIComponent(draft.pathname), "player+race@example.com");
  assert.equal(draft.searchParams.get("subject"), "Dino Type Racer");
  assert.match(draft.searchParams.get("body"), /https:\/\/dinotyperacer\.jonstoll\.com\/#challenge$/);
  assert.ok(!draft.searchParams.get("body").includes("example.com"));
});
