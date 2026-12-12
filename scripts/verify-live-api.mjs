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
  if (sessionCookie) headers.set("Cookie", sessionCookie);
  if (options.json !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${BASE_URL}${route}`, {
    method: options.method || "GET",
    headers,
    body: options.json !== undefined ? JSON.stringify(options.json) : options.body,
  });

  extractCookie(response);
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.arrayBuffer();

  return { status: response.status, headers: response.headers, body };
}

function makeUniquePngBytes(markerByte) {
  // Minimal valid 1x1 PNG header + marker chunk suffix so each test photo gets a distinct SHA-256.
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
  pass("GET /api/health (PostgreSQL connected)");

  const agenciesRes = await api("/api/agencies");
  assert.equal(agenciesRes.status, 200);
  assert.ok(agenciesRes.body.agencies.length >= 4);
  pass(`GET /api/agencies (${agenciesRes.body.agencies.length} agencies)`);

  const listRes = await api("/api/programs");
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.overview.totalPrograms, 16);
  assert.ok(listRes.body.overview.verifiedCount >= 4);
  assert.ok(listRes.body.overview.needsReviewCount >= 2);
  assert.ok(listRes.body.overview.anomalyCount >= 4);
  pass("GET /api/programs (16 programs + overview distribution)");

  const filteredAid = await api("/api/programs?type=aid&status=anomaly");
  assert.equal(filteredAid.status, 200);
  assert.ok(filteredAid.body.programs.every((p) => p.programType === "aid" && p.verificationStatus === "anomaly"));
  pass("GET /api/programs filters (?type=aid&status=anomaly)");

  const detailRes = await api("/api/programs/prog-infra-stalled-02");
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.body.program.code, "INF-2026-002");
  assert.ok(detailRes.body.program.gapAlerts.length >= 2);
  assert.ok(detailRes.body.program.citizenVerifications.length >= 3);
  pass("GET /api/programs/[id] (detail, timeline, alerts, clarifications)");

  const scorecardRes = await api("/api/scorecard");
  assert.equal(scorecardRes.status, 200);
  assert.ok(scorecardRes.body.scorecard.length >= 4);
  assert.ok(scorecardRes.body.scorecard.some((row) => row.postHandoverDecayCount >= 1));
  pass("GET /api/scorecard (agency accountability aggregation)");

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
  assert.ok(upload1.body.photoUrl.startsWith("/api/uploads/"));
  assert.equal(upload1.body.photoHash.length, 64);

  const fetchedImg = await api(upload1.body.photoUrl);
  assert.equal(fetchedImg.status, 200);
  assert.equal(fetchedImg.headers.get("content-type"), "image/png");
  assert.equal(Buffer.from(fetchedImg.body).length, pngBytes1.length);
  pass("POST /api/uploads + GET /api/uploads/[filename] + spoof & traversal rejection");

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
  assert.ok(createdProg.body.program.realityGapScore >= 65);
  assert.equal(createdProg.body.program.verificationStatus, "anomaly");

  const patchProg = await api(`/api/programs/${newProgId}`, {
    method: "PATCH",
    json: { officialProgressPct: 30 },
  });
  assert.equal(patchProg.status, 200);
  assert.equal(patchProg.body.program.officialProgressPct, 30);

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
  pass("POST/PATCH /api/programs + /updates + SHA-256 duplicate photo 409 rejection");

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
  assert.ok(generatedCode.startsWith("SKD-"));
  pass("POST /api/clarifications + POST /api/aid/batch (QR code generation)");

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
  assert.ok(verifyInRadius.body.verification.distanceMeters <= 250);

  const dupCitizen = await api(`/api/programs/${newProgId}/verifications`, {
    method: "POST",
    json: {
      conditionStatus: "poor_quality",
      comment: "Mencoba pakai foto yang sama.",
      photoUrl: upload2.body.photoUrl,
      photoHash: upload2.body.photoHash,
      latitude: -7.0553,
      longitude: 110.4352,
      isSimulatedLocation: true,
    },
  });
  assert.equal(dupCitizen.status, 409);
  pass("POST /api/programs/[id]/verifications (Haversine radius + duplicate rejection)");

  const lookupRes = await api(`/api/aid/claim?code=${encodeURIComponent(generatedCode)}`);
  assert.equal(lookupRes.status, 200);
  assert.equal(lookupRes.body.distribution.claimStatus, "unclaimed");

  const claimRes = await api("/api/aid/claim", {
    method: "POST",
    json: {
      claimCode: generatedCode,
      claimStatus: "received_incomplete",
      qualityNote: "Uji klaim paket kurang 1 item.",
      claimedByRole: "recipient",
    },
  });
  assert.equal(claimRes.status, 200);
  assert.equal(claimRes.body.distribution.claimStatus, "received_incomplete");

  const doubleClaimRes = await api("/api/aid/claim", {
    method: "POST",
    json: {
      claimCode: generatedCode,
      claimStatus: "received_intact",
      claimedByRole: "recipient",
    },
  });
  assert.equal(doubleClaimRes.status, 409);
  pass("GET/POST /api/aid/claim + double-claim 409 rejection");

  await api("/api/auth/demo-switch", { method: "POST", json: { role: "auditor" } });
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
  assert.equal(decideRes.body.clarification.auditorDecision, "accepted");
  pass("GET /api/clarifications + PATCH /api/clarifications/[id] (auditor workflow)");

  const sampleCsvPath = path.resolve(process.cwd(), "public/samples/program-impor-demo.csv");
  const sampleCsv = await readFile(sampleCsvPath, "utf8");
  const importRes = await api("/api/import", {
    method: "POST",
    json: { csv: sampleCsv },
  });
  assert.equal(importRes.status, 201);
  assert.equal(importRes.body.importedCount + importRes.body.updatedCount, 3);
  assert.ok(importRes.body.programs.some((p) => p.code === "INF-2026-101" && p.verificationStatus === "anomaly"));
  pass("POST /api/import (real CSV bulk import + automatic Reality Gap scan)");

  console.log(`\nALL ${passed.length} LIVE E2E CHECKS PASSED against ${BASE_URL}`);
}

run().catch((err) => {
  console.error("E2E VERIFICATION FAILED:", err);
  process.exit(1);
});
