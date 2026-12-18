import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

const BASE_URL = (process.env.BASE_URL || "http://127.0.0.1:3100").replace(/\/$/, "");
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || "SaksidanaDemo#2026";

let sessionCookie = "";

function extractCookie(response) {
  const setCookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
  for (const raw of setCookies) {
    const pair = raw.split(";")[0];
    if (pair.startsWith("saksidana_session=")) {
      sessionCookie = pair.endsWith("=") ? "" : pair;
    }
  }
}

async function api(route, options = {}) {
  const headers = new Headers(options.headers || {});
  if (sessionCookie && !options.skipCookie) headers.set("Cookie", sessionCookie);
  if (options.json !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${BASE_URL}${route}`, {
    method: options.method || "GET",
    headers,
    body: options.json !== undefined ? JSON.stringify(options.json) : options.body,
  });

  if (!options.skipCookie) extractCookie(response);
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.arrayBuffer();

  return { status: response.status, headers: response.headers, body };
}

function makeUniquePngBytes(markerByte) {
  return Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
    0x04, 0x74, 0x45, 0x58, 0x74, markerByte, 0x41, 0x42, 0x43, 0x00, 0x00,
    0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
}

async function run() {
  const passed = [];
  const pass = (name) => {
    passed.push(name);
    console.log(`PASS: ${name}`);
  };

  const health = await api("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.body.ok, true);
  assert.equal(health.body.database, "connected");
  assert.equal(health.headers.get("x-frame-options"), "DENY");
  assert.equal(health.headers.get("x-content-type-options"), "nosniff");
  assert.equal(health.headers.get("x-powered-by"), null);
  assert.ok((health.headers.get("content-security-policy") || "").includes("frame-ancestors 'none'"));
  assert.equal(health.headers.get("cross-origin-opener-policy"), "same-origin");
  assert.equal(health.headers.get("cross-origin-resource-policy"), "same-origin");
  pass("GET /api/health + security headers (CSP, COOP, CORP, X-Frame-Options, nosniff)");

  const agenciesRes = await api("/api/agencies");
  assert.equal(agenciesRes.status, 200);
  assert.ok(agenciesRes.body.agencies.length >= 6);
  pass(`GET /api/agencies (${agenciesRes.body.agencies.length} agencies)`);

  const listRes = await api("/api/programs");
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.overview.totalPrograms, 48);
  assert.ok(listRes.body.overview.verifiedCount >= 20);
  assert.ok(listRes.body.overview.needsReviewCount >= 8);
  assert.ok(listRes.body.overview.anomalyCount >= 12);
  pass("GET /api/programs (48 programs + balanced overview distribution)");

  const filteredAid = await api("/api/programs?type=aid&status=anomaly");
  assert.equal(filteredAid.status, 200);
  assert.ok(filteredAid.body.programs.length >= 4);
  assert.ok(
    filteredAid.body.programs.every(
      (p) => p.programType === "aid" && p.verificationStatus === "anomaly"
    )
  );
  pass("GET /api/programs filters (?type=aid&status=anomaly)");

  const detailRes = await api("/api/programs/prog-infra-stalled-02");
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.body.program.code, "INF-2026-002");
  assert.ok(detailRes.body.program.officialUpdates.length >= 2);
  assert.ok(detailRes.body.program.gapAlerts.length >= 2);
  assert.ok(
    detailRes.body.program.citizenVerifications.every(
      (v) => v.reporterName === "Warga setempat (anonim)"
    )
  );
  pass("GET /api/programs/[id] (timeline, alerts, clarifications, anonymized citizen reports)");

  const scorecardRes = await api("/api/scorecard");
  assert.equal(scorecardRes.status, 200);
  assert.ok(scorecardRes.body.scorecard.length >= 6);
  pass("GET /api/scorecard (6-agency accountability scorecard)");

  // Security check: cross-site Origin rejected with 403.
  const csrfRes = await api("/api/auth/demo-switch", {
    method: "POST",
    headers: { Origin: "https://evil-attacker.example" },
    json: { role: "auditor" },
    skipCookie: true,
  });
  assert.equal(csrfRes.status, 403);

  // Security check: unauthenticated upload without claimCode rejected with 401.
  const anonForm = new FormData();
  anonForm.append("file", new Blob([makeUniquePngBytes(0x70)], { type: "image/png" }), "anon.png");
  const anonUpload = await api("/api/uploads", {
    method: "POST",
    body: anonForm,
    skipCookie: true,
  });
  assert.equal(anonUpload.status, 401);
  pass("Security guards: cross-origin CSRF 403 + anonymous upload 401 blocked");

  const badLogin = await api("/api/auth/login", {
    method: "POST",
    json: { email: "warga@saksidana.simulasi", password: "wrong-password" },
  });
  assert.equal(badLogin.status, 401);

  const okLogin = await api("/api/auth/login", {
    method: "POST",
    json: { email: "warga@saksidana.simulasi", password: DEMO_PASSWORD },
  });
  assert.equal(okLogin.status, 200);
  assert.equal(okLogin.body.user.role, "citizen");

  const meRes = await api("/api/auth/me");
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.user.email, "warga@saksidana.simulasi");
  assert.equal(typeof meRes.body.googleAuthEnabled, "boolean");
  assert.ok((meRes.headers.get("cache-control") || "").includes("no-store"));

  // Security check: Google OAuth forged callback must never set session cookie, and init never open-redirects.
  const forgedCallback = await fetch(
    `${BASE_URL}/api/auth/google/callback?state=forged&code=fake`,
    { redirect: "manual" }
  );
  assert.equal(forgedCallback.status >= 300 && forgedCallback.status < 400, true);
  const forgedLoc = forgedCallback.headers.get("location") || "";
  assert.ok(forgedLoc.includes("authError="));
  const forgedCookies = forgedCallback.headers.getSetCookie
    ? forgedCallback.headers.getSetCookie().join(";")
    : "";
  assert.ok(!forgedCookies.includes("saksidana_session="));

  const oauthInit = await fetch(
    `${BASE_URL}/api/auth/google?next=${encodeURIComponent("https://evil.example/phish")}`,
    { redirect: "manual" }
  );
  assert.equal(oauthInit.status >= 300 && oauthInit.status < 400, true);
  const oauthLoc = oauthInit.headers.get("location") || "";
  assert.ok(!oauthLoc.startsWith("https://evil.example"));

  const forbiddenOpd = await api("/api/programs", {
    method: "POST",
    json: { code: "NOPE" },
  });
  assert.equal(forbiddenOpd.status, 403);
  pass("Auth login, /api/auth/me cookie session, and citizen RBAC 403");

  const logoutRes = await api("/api/auth/logout", { method: "POST" });
  assert.equal(logoutRes.status, 200);
  const meAfterLogout = await api("/api/auth/me");
  assert.equal(meAfterLogout.body.user, null);
  pass("POST /api/auth/logout clears session cookie");

  const switchOpd = await api("/api/auth/demo-switch", {
    method: "POST",
    json: { role: "agency_admin" },
  });
  assert.equal(switchOpd.status, 200);
  assert.equal(switchOpd.body.user.role, "agency_admin");
  pass("POST /api/auth/demo-switch (agency_admin)");

  const fakeForm = new FormData();
  fakeForm.append("file", new Blob(["<svg></svg>"], { type: "image/png" }), "spoof.png");
  const spoofRes = await api("/api/uploads", { method: "POST", body: fakeForm });
  assert.equal(spoofRes.status, 400);

  const traversalRes = await api("/api/uploads/..%2F..%2F.env");
  assert.ok(traversalRes.status === 400 || traversalRes.status === 404);

  const pngBytes1 = makeUniquePngBytes(0x31);
  const form1 = new FormData();
  form1.append("file", new Blob([pngBytes1], { type: "image/png" }), "proof-1.png");
  const upload1 = await api("/api/uploads", { method: "POST", body: form1 });
  assert.equal(upload1.status, 201);

  const fetchedImg = await api(upload1.body.photoUrl);
  assert.equal(fetchedImg.status, 200);
  assert.equal(fetchedImg.headers.get("content-type"), "image/png");
  assert.ok((fetchedImg.headers.get("content-security-policy") || "").includes("sandbox"));
  pass("POST/GET /api/uploads + CSP sandbox + spoof & traversal rejection");

  const createdProg = await api("/api/programs", {
    method: "POST",
    json: {
      code: "INF-E2E-TEST01",
      agencyId: "agency-pu-nusantara",
      title: "Uji Integrasi Drainase E2E [Simulasi]",
      programType: "infrastructure",
      category: "Irigasi & Drainase",
      description: "Program sementara untuk pengujian otomatis end-to-end.",
      targetSpec: "Saluran beton 200 meter",
      targetVolume: 200,
      unitLabel: "meter",
      unitCostBenchmark: 800_000,
      budgetAllocated: 250_000_000,
      budgetDisbursed: 210_000_000,
      officialProgressPct: 20,
      contractorOrDistributor: "CV Uji Otomatis [Simulasi]",
      regionName: "Kec. Uji",
      latitude: -7.055,
      longitude: 110.435,
      radiusMeters: 250,
      startDate: "2026-09-01",
      endDate: "2026-11-01",
      isSimulated: true,
    },
  });
  assert.equal(createdProg.status, 201);
  const newProgId = createdProg.body.program.id;

  // Security check: javascript: photoUrl rejected with 400.
  const xssUpdate = await api(`/api/programs/${newProgId}/updates`, {
    method: "POST",
    json: {
      milestoneStage: "stage_50",
      reportedProgressPct: 50,
      note: "Mencoba injeksi URL berbahaya.",
      photoUrl: "javascript:alert(1)",
      latitude: -7.055,
      longitude: 110.435,
    },
  });
  assert.equal(xssUpdate.status, 400);

  const updateRes = await api(`/api/programs/${newProgId}/updates`, {
    method: "POST",
    json: {
      milestoneStage: "stage_50",
      reportedProgressPct: 50,
      note: "Dokumentasi progres 50% uji E2E.",
      photoUrl: upload1.body.photoUrl,
      photoHash: upload1.body.photoHash,
      latitude: -7.055,
      longitude: 110.435,
    },
  });
  assert.equal(updateRes.status, 201);

  const dupUploadForm = new FormData();
  dupUploadForm.append("file", new Blob([pngBytes1], { type: "image/png" }), "dup.png");
  const dupUploadRes = await api("/api/uploads", { method: "POST", body: dupUploadForm });
  assert.equal(dupUploadRes.status, 409);
  pass("POST /api/programs + /updates + XSS photoUrl 400 + SHA-256 duplicate 409");

  const clarifPost = await api("/api/clarifications", {
    method: "POST",
    json: {
      programId: newProgId,
      responseNote: "Klarifikasi uji E2E: pekerjaan dilanjutkan minggu ini.",
      evidencePhotoUrl: upload1.body.photoUrl,
    },
  });
  assert.equal(clarifPost.status, 201);
  const clarifId = clarifPost.body.clarification.id;

  await api("/api/auth/demo-switch", { method: "POST", json: { role: "auditor" } });
  const batchRes = await api("/api/aid/batch", {
    method: "POST",
    json: {
      programId: "prog-aid-rtlh-08",
      regionSubarea: "RW 09 Uji E2E",
      expectedPackageSpec: "Paket material uji E2E",
      count: 2,
    },
  });
  assert.equal(batchRes.status, 201);
  const generatedCode = batchRes.body.distributions[0].claimCode;
  pass("POST /api/clarifications + POST /api/aid/batch");

  // Test unauthenticated recipient upload using valid unclaimed claimCode + claim confirmation.
  const recipientForm = new FormData();
  recipientForm.append("claimCode", generatedCode);
  recipientForm.append(
    "file",
    new Blob([makeUniquePngBytes(0x39)], { type: "image/png" }),
    "recipient-proof.png"
  );
  const recipientUpload = await api("/api/uploads", {
    method: "POST",
    body: recipientForm,
    skipCookie: true,
  });
  assert.equal(recipientUpload.status, 201);

  const claimRes = await api("/api/aid/claim", {
    method: "POST",
    skipCookie: true,
    json: {
      claimCode: generatedCode,
      claimStatus: "received_incomplete",
      qualityNote: "Uji klaim paket kurang 1 item.",
      proofPhotoUrl: recipientUpload.body.photoUrl,
      proofPhotoHash: recipientUpload.body.photoHash,
      claimedByRole: "recipient",
    },
  });
  assert.equal(claimRes.status, 200);

  const doubleClaimRes = await api("/api/aid/claim", {
    method: "POST",
    skipCookie: true,
    json: {
      claimCode: generatedCode,
      claimStatus: "received_intact",
      claimedByRole: "recipient",
    },
  });
  assert.equal(doubleClaimRes.status, 409);
  pass("Recipient claimCode upload + POST /api/aid/claim + double-claim 409");

  await api("/api/auth/demo-switch", { method: "POST", json: { role: "citizen" } });
  const pngBytes2 = makeUniquePngBytes(0x32);
  const form2 = new FormData();
  form2.append("file", new Blob([pngBytes2], { type: "image/png" }), "citizen-proof.png");
  const upload2 = await api("/api/uploads", { method: "POST", body: form2 });
  assert.equal(upload2.status, 201);

  const verifyInRadius = await api(`/api/programs/${newProgId}/verifications`, {
    method: "POST",
    json: {
      conditionStatus: "poor_quality",
      comment: "Laporan warga uji dalam radius 50 meter.",
      photoUrl: upload2.body.photoUrl,
      photoHash: upload2.body.photoHash,
      latitude: -7.0553,
      longitude: 110.4352,
      isSimulatedLocation: true,
    },
  });
  assert.equal(verifyInRadius.status, 201);
  assert.equal(verifyInRadius.body.verification.isWithinRadius, true);
  pass("POST /api/programs/[id]/verifications (Haversine radius)");

  await api("/api/auth/demo-switch", { method: "POST", json: { role: "auditor" } });
  const auditorVerifyForbidden = await api(`/api/programs/${newProgId}/verifications`, {
    method: "POST",
    json: {
      conditionStatus: "poor_quality",
      comment: "Auditor tidak boleh mengirim laporan atas nama warga.",
      photoUrl: upload2.body.photoUrl,
      photoHash: upload2.body.photoHash,
      latitude: -7.0553,
      longitude: 110.4352,
      isSimulatedLocation: true,
    },
  });
  assert.equal(auditorVerifyForbidden.status, 403);

  const clarifQueue = await api("/api/clarifications?decision=pending");
  assert.equal(clarifQueue.status, 200);
  assert.ok(clarifQueue.body.clarifications.some((c) => c.id === clarifId));

  const decideRes = await api(`/api/clarifications/${clarifId}`, {
    method: "PATCH",
    json: {
      auditorDecision: "accepted",
      auditorNote: "Diterima pada pengujian otomatis auditor.",
    },
  });
  assert.equal(decideRes.status, 200);
  pass("GET/PATCH /api/clarifications (auditor queue & decision)");

  // Security check: CSV formula injection rejected with 400.
  const badCsv = await api("/api/import", {
    method: "POST",
    json: {
      csv: "code,agencyName,agencyRegion,title,programType,category,description,targetSpec,targetVolume,unitLabel,unitCostBenchmark,budgetAllocated,budgetDisbursed,officialProgressPct,contractorOrDistributor,regionName,latitude,longitude,startDate,endDate\nINF-BAD,=HYPERLINK(1),Kab,Judul Uji Formula,infrastructure,Jalan,Desc uji,Aspal 10 m,10,meter,100000,1000000,500000,50,CV,Desa,-7.05,110.43,2026-09-01,2026-12-20",
    },
  });
  assert.equal(badCsv.status, 400);

  const sampleCsvPath = path.resolve(process.cwd(), "public/samples/program-impor-demo.csv");
  const sampleCsv = await readFile(sampleCsvPath, "utf8");
  const importRes = await api("/api/import", {
    method: "POST",
    json: { csv: sampleCsv },
  });
  assert.equal(importRes.status, 201);
  assert.equal(importRes.body.importedCount + importRes.body.updatedCount, 3);
  pass("POST /api/import (CSV formula injection 400 + valid CSV bulk scan)");

  console.log(`\nALL ${passed.length} LIVE SECURITY & E2E CHECKS PASSED against ${BASE_URL}`);
}

run().catch((err) => {
  console.error("E2E VERIFICATION FAILED:", err);
  process.exit(1);
});
