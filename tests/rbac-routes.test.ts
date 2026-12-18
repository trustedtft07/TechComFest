import { afterEach, describe, expect, it, vi } from "vitest";
import { canActAsCitizen, ROLE_LABELS } from "@/lib/navigation";
import type { SessionUser } from "@/types";

const mockedSession = vi.hoisted(() => ({
  user: null as SessionUser | null,
}));

vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return {
    ...actual,
    getSessionUser: vi.fn(async () => mockedSession.user),
  };
});

vi.mock("@/lib/db", () => ({
  prisma: {},
}));

import { POST as postAidClaim } from "@/app/api/aid/claim/route";
import { GET as getMe } from "@/app/api/auth/me/route";
import { POST as postVerification } from "@/app/api/programs/[id]/verifications/route";

const STAFF_USERS: Record<"agency_admin" | "auditor", SessionUser> = {
  agency_admin: {
    id: "opd-1",
    name: "Admin PU",
    email: "opd@saksidana.simulasi",
    role: "agency_admin",
    agencyId: "agency-pu-nusantara",
    agencyName: "Dinas PU",
  },
  auditor: {
    id: "auditor-1",
    name: "Auditor Inspektorat",
    email: "auditor@saksidana.simulasi",
    role: "auditor",
    agencyId: null,
    agencyName: null,
  },
};

afterEach(() => {
  mockedSession.user = null;
  delete process.env.DEMO_MODE;
});

describe("citizen-only verification & aid claim RBAC", () => {
  it("canActAsCitizen hanya mengizinkan tamu dan warga", () => {
    expect(canActAsCitizen(undefined)).toBe(true);
    expect(canActAsCitizen(null)).toBe(true);
    expect(
      canActAsCitizen({
        id: "warga-1",
        name: "Warga",
        email: "warga@saksidana.simulasi",
        role: "citizen",
        agencyId: null,
        agencyName: null,
      })
    ).toBe(true);
    expect(canActAsCitizen(STAFF_USERS.agency_admin)).toBe(false);
    expect(canActAsCitizen(STAFF_USERS.auditor)).toBe(false);
    expect(ROLE_LABELS).toEqual({
      citizen: "Warga",
      agency_admin: "Admin OPD",
      auditor: "Auditor",
    });
  });

  it("menolak tamu (401) dan akun internal OPD/Auditor (403) pada POST verifikasi lapangan", async () => {
    const makeRequest = () =>
      new Request("https://saksidana.example.com/api/programs/prog-1/verifications", {
        method: "POST",
        headers: { host: "saksidana.example.com", origin: "https://saksidana.example.com" },
        body: JSON.stringify({}),
      });
    const context = { params: Promise.resolve({ id: "prog-1" }) };

    mockedSession.user = null;
    expect((await postVerification(makeRequest(), context)).status).toBe(401);

    mockedSession.user = STAFF_USERS.agency_admin;
    expect((await postVerification(makeRequest(), context)).status).toBe(403);

    mockedSession.user = STAFF_USERS.auditor;
    expect((await postVerification(makeRequest(), context)).status).toBe(403);
  });

  it("menolak akun internal OPD/Auditor (403) pada POST klaim bantuan", async () => {
    const makeRequest = () =>
      new Request("https://saksidana.example.com/api/aid/claim", {
        method: "POST",
        headers: { host: "saksidana.example.com", origin: "https://saksidana.example.com" },
        body: JSON.stringify({}),
      });

    mockedSession.user = STAFF_USERS.agency_admin;
    expect((await postAidClaim(makeRequest())).status).toBe(403);

    mockedSession.user = STAFF_USERS.auditor;
    expect((await postAidClaim(makeRequest())).status).toBe(403);
  });

  it("mengembalikan demoModeEnabled sesuai environment DEMO_MODE pada GET /api/auth/me", async () => {
    delete process.env.DEMO_MODE;
    const defaultBody = (await (await getMe()).json()) as { demoModeEnabled: boolean };
    expect(defaultBody.demoModeEnabled).toBe(true);

    process.env.DEMO_MODE = "false";
    const disabledBody = (await (await getMe()).json()) as { demoModeEnabled: boolean };
    expect(disabledBody.demoModeEnabled).toBe(false);
  });
});
