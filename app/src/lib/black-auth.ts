export type BlackPrincipal = {
  id: string;
  email: string;
  email_verified: number;
  plan: string;
};

export function readSessionCookie(
  request: Request,
  cookieName: "fos_session" | "core_black_session" = "fos_session",
): string | null {
  const cookie = request.headers.get("cookie") || "";
  const prefix = `${cookieName}=`;
  const entry = cookie.split(";").map((value) => value.trim()).find((value) => value.startsWith(prefix));
  const token = entry?.slice(prefix.length) || null;
  return token && token.length <= 128 ? token : null;
}

export function isAuthorizedBlackPrincipal(
  user: BlackPrincipal | null | undefined,
  configuredOwnerEmail: string | null | undefined,
): user is BlackPrincipal {
  const ownerEmail = configuredOwnerEmail?.trim().toLowerCase();
  return Boolean(
    ownerEmail &&
    user &&
    user.email_verified === 1 &&
    user.plan !== "demo" &&
    user.email.trim().toLowerCase() === ownerEmail
  );
}
