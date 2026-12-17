import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import type { SessionUser, UserRole } from "@/types";

export const SESSION_COOKIE_NAME = "saksidana_session";
const TOKEN_TTL = "7d";

// Valid bcrypt hash dipakai untuk menjaga waktu respons konstan saat akun tidak punya password lokal.
export const DUMMY_BCRYPT_HASH =
  "$2b$10$CwTycUXWue0Thq9StjUM0uJ8dP4B5O8v7c4V8p.bI8m9r9H7lK5qW";

export function getJwtSecretBytes(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET wajib diatur minimal 32 karakter di environment.");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    agencyId: user.agencyId,
    agencyName: user.agencyName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(TOKEN_TTL)
    .sign(getJwtSecretBytes());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes(), {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.sub !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.email !== "string" ||
      (payload.role !== "citizen" &&
        payload.role !== "agency_admin" &&
        payload.role !== "auditor")
    ) {
      return null;
    }

    return {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      agencyId: typeof payload.agencyId === "string" ? payload.agencyId : null,
      agencyName: typeof payload.agencyName === "string" ? payload.agencyName : null,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const token = await signSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function hasRole(user: SessionUser | null, allowed: UserRole[]): boolean {
  return user !== null && allowed.includes(user.role);
}

export function canManageAgencyProgram(user: SessionUser, programAgencyId: string): boolean {
  if (user.role === "auditor") return true;
  if (user.role !== "agency_admin") return false;
  return Boolean(user.agencyId) && user.agencyId === programAgencyId;
}

export function toSessionUser(record: {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  agencyId: string | null;
  agency?: { name: string } | null;
}): SessionUser {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
    agencyId: record.agencyId,
    agencyName: record.agency ? record.agency.name : null,
  };
}
