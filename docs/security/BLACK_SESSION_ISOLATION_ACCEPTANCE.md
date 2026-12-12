# Black / Customer Session Isolation — Live Acceptance

**Purpose:** Verify that the customer session and the private Black owner session remain independent in the deployed application.

**Scope:** This is a controlled, read-only API and logout acceptance check. It complements automated CI and post-deploy smoke checks; it does not replace them.

## Safety rules

- Perform this only as the authorized Black owner and with a dedicated customer test account.
- Do not share passwords, one-time sign-in links, cookies, session values, screenshots containing private data or customer records.
- Do not copy session cookies into scripts or external tools. Open the URLs below in the same browser profile so the browser sends its own cookies.
- Use separate browser profiles (not merely separate tabs) when testing a customer-only session versus a Black-only session. Tabs in one profile share cookies.
- These checks are read-only except for the explicit sign-out actions in the UI. Do not delete accounts, organizations or customer records as part of this test.

## Expected API behavior

| Browser state | Endpoint | Expected |
|---|---|---|
| Customer-only, signed in | `/api/auth/me` | HTTP 200; returns the signed-in customer |
| Customer-only, signed in | `/api/black/overview` | HTTP 404 |
| Customer-only, signed in | `/api/black/audit` | HTTP 404 |
| Customer-only, signed in | `/api/black/releases` | HTTP 404 |
| Black-owner-only, signed in | `/api/black/overview` | HTTP 200 |
| Black-owner-only, signed in | `/api/black/audit` | HTTP 200 |
| Black-owner-only, signed in | `/api/black/releases` | HTTP 200 |
| Black-owner-only, signed in | `/api/auth/me` | HTTP 401; returns `{"user":null}` |

## Test A — Customer-only browser profile

1. Open a fresh browser profile.
2. Sign in to the Client workspace with the dedicated customer test account.
3. Open `https://core.crt.rw/api/auth/me`; confirm HTTP 200 and the customer session is recognized.
4. Open each Black endpoint listed above; confirm each returns HTTP 404 and no owner data.
5. Record the status codes only. Do not capture or share response bodies containing account data.

## Test B — Black-owner-only browser profile

1. Open a different fresh browser profile.
2. Sign in to Black using the authorized owner's normal email-link flow. Keep the one-time link private.
3. Open `https://core.crt.rw/api/black/overview`, `/api/black/audit` and `/api/black/releases`; confirm each returns HTTP 200.
4. Open `https://core.crt.rw/api/auth/me`; confirm HTTP 401 and `{"user":null}`. A Black cookie must not authenticate a customer route.
5. Sign out of Black using the Black UI. Confirm a Black data endpoint now returns HTTP 404.

## Test C — Both sessions in one browser profile

1. In a fresh profile, sign in to the customer workspace.
2. In that same profile, sign in to Black as the authorized owner.
3. Confirm `/api/auth/me` returns HTTP 200 and `/api/black/overview` returns HTTP 200.
4. Sign out of the customer workspace using its own UI. Confirm `/api/auth/me` returns HTTP 401 while `/api/black/overview` still returns HTTP 200.
5. Sign in to the customer workspace again in the same profile. Confirm both endpoints return HTTP 200.
6. Sign out of Black using the Black UI. Confirm `/api/black/overview` returns HTTP 404 while `/api/auth/me` still returns HTTP 200.

## Record the result

Record only:

- Date/time and production release commit.
- Browser profile label (Customer-only, Black-only or Combined).
- Endpoint and HTTP status.
- Whether the independent sign-out checks passed.
- Any unexpected behavior, without tokens or private response data.

**Pass condition:** Every expected status matches, neither session authenticates the other's API, and signing out of one session leaves the other session active.

**Stop condition:** If a customer-only profile receives HTTP 200 from a Black data endpoint, or a Black-only profile receives HTTP 200 from `/api/auth/me`, stop testing and report the endpoint and status immediately. Do not continue exploring the exposed response.

## Current automated coverage

- CI tests the pure cookie parser and verified-owner authorization predicate.
- Structural route tests check the owner guard on Black data routes and same-origin checks on mutations.
- The post-deploy workflow checks anonymous and invalid customer-cookie requests against Black overview, audit and release APIs, and checks that cross-origin Black sign-in, verification and logout requests return HTTP 403.
- Automated checks do not possess two valid independent production sessions. Test A–C remains a human acceptance gate.
