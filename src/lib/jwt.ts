import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "pvtt_session";

export type SessionPayload = {
  sub: string;
  username: string;
  name: string;
  role: "PLAYER" | "GM" | "ADMIN";
};

function secret(): Uint8Array {
  const value =
    process.env.AUTH_SECRET ??
    "dev-only-secret-change-me-0123456789abcdef0123456789abcdef";
  return new TextEncoder().encode(value);
}

export async function signSession(payload: SessionPayload, days = 7) {
  return new SignJWT({
    username: payload.username,
    name: payload.name,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${days}d`)
    .sign(secret());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return {
      sub: payload.sub,
      username: String(payload.username ?? ""),
      name: String(payload.name ?? ""),
      role: (payload.role as SessionPayload["role"]) ?? "PLAYER",
    };
  } catch {
    return null;
  }
}

export function sessionCookieOptions(days = 7) {
  // COOKIE_SECURE=false allows plain-HTTP deployments (IP access without TLS).
  const secure =
    process.env.COOKIE_SECURE !== "false" && process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: days * 24 * 60 * 60,
  };
}
