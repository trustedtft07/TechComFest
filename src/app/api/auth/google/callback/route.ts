import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { setSessionCookie, toSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  assertGoogleCitizenEligibility,
  buildAuthErrorRedirectUrl,
  buildAuthRedirectUrl,
  exchangeGoogleCodeForIdToken,
  getGoogleOAuthConfig,
  OAUTH_TX_COOKIE_NAME,
  resolvePublicOrigin,
  timingSafeStringEqual,
  verifyGoogleIdToken,
  verifyOAuthTransaction,
} from "@/lib/google-oauth";
import { enforceRateLimit } from "@/lib/http";

function redirectWithClearedTxCookie(target: URL): NextResponse {
  const response = NextResponse.redirect(target);
  response.cookies.set(OAUTH_TX_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google",
    maxAge: 0,
  });
  return response;
}

export async function GET(request: Request) {
  const blocked = enforceRateLimit(request, "googleAuth");
  if (blocked) return blocked;

  const origin = resolvePublicOrigin(request);
  const cookieStore = await cookies();
  const txCookie = cookieStore.get(OAUTH_TX_COOKIE_NAME)?.value;
  const tx = txCookie ? await verifyOAuthTransaction(txCookie) : null;
  const nextPath = tx?.nextPath ?? "/";

  const config = getGoogleOAuthConfig();
  if (!config) {
    return redirectWithClearedTxCookie(
      buildAuthErrorRedirectUrl(origin, nextPath, "google_not_configured")
    );
  }

  const { searchParams } = new URL(request.url);
  if (searchParams.get("error")) {
    return redirectWithClearedTxCookie(
      buildAuthErrorRedirectUrl(origin, nextPath, "google_cancelled")
    );
  }

  const stateParam = searchParams.get("state");
  const codeParam = searchParams.get("code");
  if (!tx || !stateParam || !codeParam || !timingSafeStringEqual(stateParam, tx.state)) {
    return redirectWithClearedTxCookie(
      buildAuthErrorRedirectUrl(origin, nextPath, "google_state_invalid")
    );
  }

  const idToken = await exchangeGoogleCodeForIdToken({
    code: codeParam,
    codeVerifier: tx.codeVerifier,
    redirectUri: tx.redirectUri,
    clientId: config.clientId,
    clientSecret: config.clientSecret,
  });
  if (!idToken) {
    return redirectWithClearedTxCookie(
      buildAuthErrorRedirectUrl(origin, nextPath, "google_token_exchange_failed")
    );
  }

  const profile = await verifyGoogleIdToken(idToken, config.clientId, tx.nonce);
  if (!profile) {
    return redirectWithClearedTxCookie(
      buildAuthErrorRedirectUrl(origin, nextPath, "google_token_invalid")
    );
  }

  const [existingBySub, existingByEmail] = await Promise.all([
    prisma.user.findUnique({
      where: { googleSub: profile.sub },
      select: { id: true, role: true, googleSub: true },
    }),
    prisma.user.findUnique({
      where: { email: profile.email },
      select: { id: true, role: true, googleSub: true },
    }),
  ]);

  const verdict = assertGoogleCitizenEligibility({
    existingBySub,
    existingByEmail,
    googleSub: profile.sub,
  });
  if (!verdict.ok) {
    return redirectWithClearedTxCookie(
      buildAuthErrorRedirectUrl(origin, nextPath, verdict.errorCode)
    );
  }

  const userRecord = verdict.existingId
    ? await prisma.user.update({
        where: { id: verdict.existingId },
        data: {
          name: profile.name,
          email: profile.email,
          googleSub: profile.sub,
        },
        include: { agency: { select: { name: true } } },
      })
    : await prisma.user.create({
        data: {
          name: profile.name,
          email: profile.email,
          googleSub: profile.sub,
          passwordHash: null,
          role: "citizen",
          agencyId: null,
        },
        include: { agency: { select: { name: true } } },
      });

  await setSessionCookie(toSessionUser(userRecord));
  return redirectWithClearedTxCookie(buildAuthRedirectUrl(origin, nextPath));
}
