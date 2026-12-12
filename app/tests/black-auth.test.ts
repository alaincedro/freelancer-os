import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  isAuthorizedBlackPrincipal,
  readSessionCookie,
} from "../src/lib/black-auth.ts";

const owner = {
  id: "owner-1",
  email: "alain@crt.rw",
  email_verified: 1,
  plan: "pro",
};

test("customer and Black session cookies cannot authenticate each other's routes", () => {
  const request = new Request("https://core.crt.rw/api/private", {
    headers: {
      cookie: "fos_session=customer-token; core_black_session=black-token",
    },
  });

  assert.equal(readSessionCookie(request), "customer-token");
  assert.equal(readSessionCookie(request, "core_black_session"), "black-token");

  const customerOnly = new Request("https://core.crt.rw/api/private", {
    headers: { cookie: "fos_session=customer-token" },
  });
  const blackOnly = new Request("https://core.crt.rw/api/private", {
    headers: { cookie: "core_black_session=black-token" },
  });

  assert.equal(readSessionCookie(customerOnly, "core_black_session"), null);
  assert.equal(readSessionCookie(blackOnly), null);
});

test("session cookie parsing rejects missing, empty and oversized tokens", () => {
  assert.equal(readSessionCookie(new Request("https://core.crt.rw")), null);
  assert.equal(
    readSessionCookie(new Request("https://core.crt.rw", {
      headers: { cookie: "fos_session=" },
    })),
    null,
  );
  assert.equal(
    readSessionCookie(new Request("https://core.crt.rw", {
      headers: { cookie: `core_black_session=${"x".repeat(129)}` },
    }), "core_black_session"),
    null,
  );
});

test("Black authorization requires the configured verified non-demo owner", () => {
  assert.equal(isAuthorizedBlackPrincipal(owner, "ALAIN@CRT.RW"), true);
  assert.equal(isAuthorizedBlackPrincipal(owner, undefined), false);
  assert.equal(isAuthorizedBlackPrincipal(owner, "other@crt.rw"), false);
  assert.equal(isAuthorizedBlackPrincipal(null, "alain@crt.rw"), false);
  assert.equal(isAuthorizedBlackPrincipal({ ...owner, email_verified: 0 }, "alain@crt.rw"), false);
  assert.equal(isAuthorizedBlackPrincipal({ ...owner, plan: "demo" }, "alain@crt.rw"), false);
  assert.equal(isAuthorizedBlackPrincipal({ ...owner, email: " attacker@crt.rw " }, "alain@crt.rw"), false);
});


const blackVerifyRoute = readFileSync(
  new URL("../src/routes/api/black.verify-email.ts", import.meta.url),
  "utf8",
);

test("Black email verification consumes only the configured non-demo owner's token", () => {
  const ownerConfig = blackVerifyRoute.indexOf("const ownerEmail =");
  const ownerGuard = blackVerifyRoute.indexOf("if (!ownerEmail)");
  const tokenDelete = blackVerifyRoute.indexOf("DELETE FROM email_tokens");

  assert.ok(ownerConfig >= 0 && ownerGuard > ownerConfig && tokenDelete > ownerGuard);
  assert.match(
    blackVerifyRoute,
    /user_id IN \(SELECT id FROM users WHERE LOWER\(TRIM\(email\)\)=\? AND plan!='demo'\)/,
  );
  assert.match(blackVerifyRoute, /\.bind\(hash, now, ownerEmail\)/);
});
