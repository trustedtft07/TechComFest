import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { UserRole } from "@prisma/client";
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";
import { getJwtSecretBytes } from "@/lib/auth";

export const OAUTH_TX_COOKIE_NAME = "saksidana_oauth_tx";
const OAUTH_TX_PURPOSE = "google_oauth_tx";
const OAUTH_TX_TTL = "10m";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const FORMULA_PREFIX = /^[=+@\t\r]+/;

let cachedRemoteJwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getGoogleJwks() {
  if (!cachedRemoteJwks) {
    cachedRemoteJwks = createRemoteJWKSet(new URL(GOOGLE_JWKS_URL));
  }
  return cachedRemoteJwks;
}

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUriOverride: string | null;
}

export interface OAuthTransaction {
  state: string;
  nonce: string;
  codeVerifier: string;
  nextPath: string;
  redirectUri: string;
}

export interface VerifiedGoogleProfile {
  sub: string;
  email: string;
  name: string;
}

export interface ExistingUserRef {
  id: string;
  role: UserRole;
  googleSub: string | null;
}

export function getGoogleOAuthConfig(): GoogleOAuthConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  const redirectUriOverride = process.env.GOOGLE_REDIRECT_URI?.trim() || null;
  return { clientId, clientSecret, redirectUriOverride };
}

export function isGoogleOAuthConfigured(): boolean {
  return getGoogleOAuthConfig() !== null;
}

export function sanitizeNextPath(raw: string | null | undefined): string {
  if (!raw) return "/";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return "/";
  }
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return "/";

  try {
    const parsed = new URL(trimmed, "https://saksidana.local");
    if (parsed.origin !== "https://saksidana.local") return "/";
    if (parsed.pathname.startsWith("/api/auth/google")) return "/";
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}

export function resolvePublicOrigin(request: Request): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (appUrl) {
    try {
      const parsed = new URL(appUrl);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      // Abaikan URL konfigurasi yang belum valid.
    }
  }

  const redirectOverride = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (redirectOverride) {
    try {
      return new URL(redirectOverride).origin;
    } catch {
      // Abaikan override tidak valid.
    }
  }

  try {
    const reqUrl = new URL(request.url);
    if (reqUrl.hostname === "localhost" || reqUrl.hostname === "127.0.0.1") {
      return reqUrl.origin;
    }
  } catch {
    // Fallback ke origin lokal standar.
  }

  return "http://localhost:3000";
}

export function buildGoogleRedirectUri(request: Request): string {
  const config = getGoogleOAuthConfig();
  if (config?.redirectUriOverride) {
    return config.redirectUriOverride;
  }
  return `${resolvePublicOrigin(request)}/api/auth/google/callback`;
}

export function buildAuthRedirectUrl(
  origin: string,
  nextPath: string,
  authError?: string
): URL {
  const safePath = sanitizeNextPath(nextPath);
  const url = new URL(safePath, origin);
  if (authError) {
    url.searchParams.set("authError", authError);
  }
  return url;
}

export function buildAuthErrorRedirectUrl(
  origin: string,
  nextPath: string,
  authError: string
): URL {
  const safeNext = sanitizeNextPath(nextPath);
  const url = new URL("/masuk", origin);
  url.searchParams.set("authError", authError);
  if (safeNext !== "/" && safeNext !== "/masuk") {
    url.searchParams.set("next", safeNext);
  }
  return url;
}

export function createOAuthStateAndPkce(): {
  state: string;
  nonce: string;
  codeVerifier: string;
  codeChallenge: string;
} {
  const state = randomBytes(32).toString("base64url");
  const nonce = randomBytes(32).toString("base64url");
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
  return { state, nonce, codeVerifier, codeChallenge };
}

export function buildGoogleAuthorizationUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  nonce: string;
  codeChallenge: string;
}): string {
  const url = new URL(GOOGLE_AUTH_URL);
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("nonce", params.nonce);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export async function signOAuthTransaction(tx: OAuthTransaction): Promise<string> {
  return new SignJWT({
    purpose: OAUTH_TX_PURPOSE,
    state: tx.state,
    nonce: tx.nonce,
    codeVerifier: tx.codeVerifier,
    nextPath: tx.nextPath,
    redirectUri: tx.redirectUri,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(OAUTH_TX_TTL)
    .sign(getJwtSecretBytes());
}

export async function verifyOAuthTransaction(token: string): Promise<OAuthTransaction | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes(), {
      algorithms: ["HS256"],
    });
    if (
      payload.purpose !== OAUTH_TX_PURPOSE ||
      typeof payload.state !== "string" ||
      typeof payload.nonce !== "string" ||
      typeof payload.codeVerifier !== "string" ||
      typeof payload.nextPath !== "string" ||
      typeof payload.redirectUri !== "string"
    ) {
      return null;
    }

    return {
      state: payload.state,
      nonce: payload.nonce,
      codeVerifier: payload.codeVerifier,
      nextPath: sanitizeNextPath(payload.nextPath),
      redirectUri: payload.redirectUri,
    };
  } catch {
    return null;
  }
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function sanitizeGoogleDisplayName(rawName: string | undefined, email: string): string {
  const cleaned = (rawName ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(FORMULA_PREFIX, "")
    .slice(0, 100);

  if (cleaned.length >= 2) return cleaned;

  const fallback = email
    .split("@")[0]
    ?.replace(FORMULA_PREFIX, "")
    .slice(0, 60);
  return fallback && fallback.length >= 2 ? fallback : "Warga Terverifikasi";
}

export function assertGoogleCitizenEligibility(params: {
  existingBySub: ExistingUserRef | null;
  existingByEmail: ExistingUserRef | null;
  googleSub: string;
}):
  | { ok: true; existingId: string | null }
  | { ok: false; errorCode: "google_role_restricted" | "google_account_conflict" } {
  const { existingBySub, existingByEmail, googleSub } = params;

  if (existingBySub) {
    if (existingBySub.role !== "citizen") {
      return { ok: false, errorCode: "google_role_restricted" };
    }
    if (existingByEmail && existingByEmail.id !== existingBySub.id) {
      return { ok: false, errorCode: "google_account_conflict" };
    }
    return { ok: true, existingId: existingBySub.id };
  }

  if (existingByEmail) {
    if (existingByEmail.role !== "citizen") {
      return { ok: false, errorCode: "google_role_restricted" };
    }
    if (existingByEmail.googleSub && existingByEmail.googleSub !== googleSub) {
      return { ok: false, errorCode: "google_account_conflict" };
    }
    return { ok: true, existingId: existingByEmail.id };
  }

  return { ok: true, existingId: null };
}

export async function verifyGoogleIdTokenWithKeySet(
  idToken: string,
  expectedClientId: string,
  expectedNonce: string,
  keySet: Parameters<typeof jwtVerify>[1]
): Promise<VerifiedGoogleProfile | null> {
  try {
    const { payload } = await jwtVerify(idToken, keySet, {
      issuer: GOOGLE_ISSUERS,
      audience: expectedClientId,
      algorithms: ["RS256"],
    });

    if (
      typeof payload.sub !== "string" ||
      payload.sub.length === 0 ||
      typeof payload.email !== "string" ||
      payload.email.length === 0 ||
      payload.email_verified !== true ||
      typeof payload.nonce !== "string" ||
      !timingSafeStringEqual(payload.nonce, expectedNonce)
    ) {
      return null;
    }

    const email = payload.email.trim().toLowerCase();
    const rawName = typeof payload.name === "string" ? payload.name : undefined;

    return {
      sub: payload.sub,
      email,
      name: sanitizeGoogleDisplayName(rawName, email),
    };
  } catch {
    return null;
  }
}

export async function verifyGoogleIdToken(
  idToken: string,
  expectedClientId: string,
  expectedNonce: string
): Promise<VerifiedGoogleProfile | null> {
  return verifyGoogleIdTokenWithKeySet(
    idToken,
    expectedClientId,
    expectedNonce,
    getGoogleJwks()
  );
}

export async function exchangeGoogleCodeForIdToken(params: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
  clientId: string;
  clientSecret: string;
}): Promise<string | null> {
  const body = new URLSearchParams({
    code: params.code,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    redirect_uri: params.redirectUri,
    grant_type: "authorization_code",
    code_verifier: params.codeVerifier,
  });

  try {
    const response = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!response.ok) return null;

    const json = (await response.json()) as { id_token?: unknown };
    return typeof json.id_token === "string" && json.id_token.length > 0
      ? json.id_token
      : null;
  } catch {
    return null;
  }
}
