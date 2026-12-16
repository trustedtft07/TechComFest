import { generateKeyPairSync } from "node:crypto";
import { createLocalJWKSet, exportJWK, SignJWT } from "jose";
import { describe, expect, it } from "vitest";
import {
  assertGoogleCitizenEligibility,
  buildAuthErrorRedirectUrl,
  buildAuthRedirectUrl,
  createOAuthStateAndPkce,
  sanitizeGoogleDisplayName,
  sanitizeNextPath,
  signOAuthTransaction,
  verifyGoogleIdTokenWithKeySet,
  verifyOAuthTransaction,
} from "@/lib/google-oauth";
import { sanitizeNextPath as sanitizeNavNextPath } from "@/lib/navigation";

describe("Google OAuth open-redirect, PKCE, and transaction token", () => {
  it("menolak URL redirect eksternal, protocol-relative, dan loop OAuth", () => {
    expect(sanitizeNextPath("/programs/abc?tab=verif")).toBe("/programs/abc?tab=verif");
    expect(sanitizeNextPath("https://evil.example/steal")).toBe("/");
    expect(sanitizeNextPath("//evil.example/steal")).toBe("/");
    expect(sanitizeNextPath("/\\evil.example")).toBe("/");
    expect(sanitizeNextPath("/api/auth/google?next=/")).toBe("/");

    const errUrl = buildAuthRedirectUrl(
      "https://saksidana.example.com",
      "//evil.example",
      "google_role_restricted"
    );
    expect(errUrl.toString()).toBe(
      "https://saksidana.example.com/?authError=google_role_restricted"
    );

    expect(
      buildAuthErrorRedirectUrl(
        "https://saksidana.example.com",
        "/programs/prog-1",
        "google_role_restricted"
      ).toString()
    ).toBe(
      "https://saksidana.example.com/masuk?authError=google_role_restricted&next=%2Fprograms%2Fprog-1"
    );

    expect(sanitizeNavNextPath("/programs/abc?tab=verif")).toBe("/programs/abc?tab=verif");
    expect(sanitizeNavNextPath("/\\evil.example")).toBeNull();
    expect(sanitizeNavNextPath("/ok\nSet-Cookie: a=1")).toBeNull();
    expect(sanitizeNavNextPath("/api/auth/google?next=/")).toBeNull();
  });

  it("menandatangani dan memverifikasi transaksi OAuth PKCE serta menolak manipulasi", async () => {
    process.env.JWT_SECRET = "test_secret_minimal_32_karakter_aman_untuk_vitest";
    const { state, nonce, codeVerifier, codeChallenge } = createOAuthStateAndPkce();
    expect(codeChallenge).not.toBe(codeVerifier);
    expect(codeChallenge.length).toBeGreaterThanOrEqual(40);

    const token = await signOAuthTransaction({
      state,
      nonce,
      codeVerifier,
      nextPath: "/programs/prog-1",
      redirectUri: "https://saksidana.example.com/api/auth/google/callback",
    });

    const verified = await verifyOAuthTransaction(token);
    expect(verified).toEqual({
      state,
      nonce,
      codeVerifier,
      nextPath: "/programs/prog-1",
      redirectUri: "https://saksidana.example.com/api/auth/google/callback",
    });

    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(await verifyOAuthTransaction(tampered)).toBeNull();
  });

  it("membersihkan nama profil Google dari karakter kontrol dan prefiks formula CSV", () => {
    expect(sanitizeGoogleDisplayName("=CMD|calc", "warga@example.com")).toBe("CMD|calc");
    expect(sanitizeGoogleDisplayName("  ", "budi.santoso@gmail.com")).toBe("budi.santoso");
    expect(sanitizeGoogleDisplayName("Siti Rahmawati\n", "siti@gmail.com")).toBe("Siti Rahmawati");
  });
});

describe("Google ID token validation and citizen-only RBAC", () => {
  it("memvalidasi tanda tangan ID token, audience, email_verified, dan nonce", async () => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const publicJwk = await exportJWK(publicKey);
    publicJwk.kid = "test-google-key";
    publicJwk.alg = "RS256";
    const localJwks = createLocalJWKSet({ keys: [publicJwk] });

    const clientId = "test-client-id.apps.googleusercontent.com";
    const validNonce = "nonce-unik-12345";

    const validJwt = await new SignJWT({
      sub: "google-sub-1001",
      email: "Warga.Asli@Gmail.com",
      email_verified: true,
      name: "Budi Santoso",
      nonce: validNonce,
    })
      .setProtectedHeader({ alg: "RS256", kid: "test-google-key" })
      .setIssuer("https://accounts.google.com")
      .setAudience(clientId)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey);

    const profile = await verifyGoogleIdTokenWithKeySet(
      validJwt,
      clientId,
      validNonce,
      localJwks
    );
    expect(profile).toEqual({
      sub: "google-sub-1001",
      email: "warga.asli@gmail.com",
      name: "Budi Santoso",
    });

    // Nonce salah wajib ditolak
    expect(
      await verifyGoogleIdTokenWithKeySet(validJwt, clientId, "wrong-nonce", localJwks)
    ).toBeNull();

    // Email belum terverifikasi wajib ditolak
    const unverifiedJwt = await new SignJWT({
      sub: "google-sub-1002",
      email: "spoof@gmail.com",
      email_verified: false,
      nonce: validNonce,
    })
      .setProtectedHeader({ alg: "RS256", kid: "test-google-key" })
      .setIssuer("https://accounts.google.com")
      .setAudience(clientId)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey);

    expect(
      await verifyGoogleIdTokenWithKeySet(unverifiedJwt, clientId, validNonce, localJwks)
    ).toBeNull();
  });

  it("membatasi login Google khusus citizen dan memblokir OPD/Auditor serta konflik akun", () => {
    expect(
      assertGoogleCitizenEligibility({
        existingBySub: null,
        existingByEmail: null,
        googleSub: "sub-new",
      })
    ).toEqual({ ok: true, existingId: null });

    expect(
      assertGoogleCitizenEligibility({
        existingBySub: null,
        existingByEmail: { id: "u-opd", role: "agency_admin", googleSub: null },
        googleSub: "sub-1",
      })
    ).toEqual({ ok: false, errorCode: "google_role_restricted" });

    expect(
      assertGoogleCitizenEligibility({
        existingBySub: { id: "u-aud", role: "auditor", googleSub: "sub-aud" },
        existingByEmail: null,
        googleSub: "sub-aud",
      })
    ).toEqual({ ok: false, errorCode: "google_role_restricted" });

    expect(
      assertGoogleCitizenEligibility({
        existingBySub: null,
        existingByEmail: { id: "u-cit", role: "citizen", googleSub: "sub-other" },
        googleSub: "sub-new",
      })
    ).toEqual({ ok: false, errorCode: "google_account_conflict" });

    expect(
      assertGoogleCitizenEligibility({
        existingBySub: null,
        existingByEmail: { id: "u-cit", role: "citizen", googleSub: null },
        googleSub: "sub-123",
      })
    ).toEqual({ ok: true, existingId: "u-cit" });
  });
});
