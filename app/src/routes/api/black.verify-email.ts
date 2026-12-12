import { createFileRoute } from "@tanstack/react-router";
import { blackSessionCookie, consumeRateLimit, createSession, db, json, readJson, sameOrigin, sha256 } from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";
import { recordPlatformAudit } from "@/lib/platform-audit.server";

export const Route = createFileRoute("/api/black/verify-email")({
  server: { handlers: { POST: async ({ request }) => {
    if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
    if (!(await consumeRateLimit(request, "black-verify-email", 8))) return json({ error: "Too many attempts. Try again later." }, 429);
    const body = await readJson(request, 2_000), token = typeof body?.token === "string" ? body.token : "";
    if (token.length < 30 || token.length > 128) return json({ error: "This verification link is invalid or expired." }, 400);
    try {
      const ownerEmail = (bindings() as ReturnType<typeof bindings> & { BLACK_OWNER_EMAIL?: string }).BLACK_OWNER_EMAIL?.trim().toLowerCase();
      if (!ownerEmail) return json({ error: "Black owner is not configured." }, 403);
      const hash = await sha256(token);
      const now = Math.floor(Date.now() / 1000);
      // Scope token consumption to the configured, non-demo owner. A customer
      // verification token must remain usable by the customer verification route.
      const consumed = await db()
        .prepare("DELETE FROM email_tokens WHERE token_hash=? AND purpose='verify' AND expires_at>? AND user_id IN (SELECT id FROM users WHERE LOWER(TRIM(email))=? AND plan!='demo') RETURNING user_id")
        .bind(hash, now, ownerEmail)
        .first<{ user_id: string }>();
      if (!consumed) return json({ error: "This verification link is invalid or expired." }, 400);
      const actor = await db()
        .prepare("SELECT email,plan FROM users WHERE id=?")
        .bind(consumed.user_id)
        .first<{ email: string; plan: string }>();
      if (!actor || actor.email.trim().toLowerCase() !== ownerEmail || actor.plan === "demo") {
        return json({ error: "This verification link is not authorized for Black." }, 403);
      }
      await db().prepare("UPDATE users SET email_verified=1 WHERE id=?").bind(consumed.user_id).run();
      const session = await createSession(consumed.user_id);
      await recordPlatformAudit({ actorUserId: consumed.user_id, actorEmail: actor.email, eventType: "owner.email_verified", metadata: { method: "black_email_link" } });
      return json({ ok: true }, 200, { "Set-Cookie": blackSessionCookie(session) });
    } catch { return json({ error: "Black email verification is temporarily unavailable." }, 503); }
  } } }
});
