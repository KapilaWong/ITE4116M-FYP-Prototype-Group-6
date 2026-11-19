import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import {
  SESSION_COOKIE,
  signSession,
  verifySession,
  sessionCookieOptions,
  type SessionPayload,
} from "./jwt";

export type SafeUser = {
  id: string;
  username: string;
  email: string;
  displayName: string;
  role: "PLAYER" | "GM" | "ADMIN";
  avatarColor: string;
  bio: string;
  createdAt: Date;
};

export type Role = SessionPayload["role"];

export const SESSION_DAYS = Number(process.env.SESSION_DAYS ?? 7);

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSession(user: {
  id: string;
  username: string;
  displayName: string;
  role: string;
}) {
  const token = await signSession(
    {
      sub: user.id,
      username: user.username,
      name: user.displayName,
      role: user.role as Role,
    },
    SESSION_DAYS,
  );

  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions(SESSION_DAYS));

  await prisma.authSession.create({
    data: {
      userId: user.id,
      tokenHash: await bcrypt.hash(token.slice(-48), 8),
      expiresAt: new Date(Date.now() + SESSION_DAYS * 864e5),
    },
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** Reads the JWT and resolves the fresh user row (role may have changed). */
export async function getCurrentUser(): Promise<SafeUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifySession(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) return null;

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    role: user.role as Role,
    avatarColor: user.avatarColor,
    bio: user.bio,
    createdAt: user.createdAt,
  };
}

export async function requireUser(): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("Not signed in", 401);
  return user;
}

export async function requireRole(roles: Role[]): Promise<SafeUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw new AuthError("Forbidden", 403);
  return user;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export function isGm(user: Pick<SafeUser, "role">) {
  return user.role === "GM" || user.role === "ADMIN";
}
