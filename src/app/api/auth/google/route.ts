import { NextResponse } from "next/server";
import {
  buildAuthErrorRedirectUrl,
  buildGoogleAuthorizationUrl,
  buildGoogleRedirectUri,
  createOAuthStateAndPkce,
  getGoogleOAuthConfig,
  OAUTH_TX_COOKIE_NAME,
  resolvePublicOrigin,
  sanitizeNextPath,
  signOAuthTransaction,
} from "@/lib/google-oauth";
import { enforceRateLimit } from "@/lib/http";

export async function GET(request: Request) {
  const blocked = enforceRateLimit(request, "googleAuth");
  if (blocked) return blocked;

  const { searchParams } = new URL(request.url);
  const nextPath = sanitizeNextPath(searchParams.get("next"));
  const origin = resolvePublicOrigin(request);

  const config = getGoogleOAuthConfig();
  if (!config) {
    return NextResponse.redirect(
      buildAuthErrorRedirectUrl(origin, nextPath, "google_not_configured")
    );
  }

  const redirectUri = buildGoogleRedirectUri(request);
  const { state, nonce, codeVerifier, codeChallenge } = createOAuthStateAndPkce();
  const txToken = await signOAuthTransaction({
    state,
    nonce,
    codeVerifier,
    nextPath,
    redirectUri,
  });

  const response = NextResponse.redirect(
    buildGoogleAuthorizationUrl({
      clientId: config.clientId,
      redirectUri,
      state,
      nonce,
      codeChallenge,
    })
  );

  response.cookies.set(OAUTH_TX_COOKIE_NAME, txToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google",
    maxAge: 60 * 10,
  });

  return response;
}
