"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { GOVERNANCE_PREVIEW_PROGRAMS } from "@/lib/governance-preview";
import type {
  AgencyDto,
  ClarificationQueueItemDto,
  ProgramSummaryDto,
  SessionUser,
} from "@/types";

interface GovernanceDataOptions {
  includeAgencies?: boolean;
}

interface WorkspaceSnapshot {
  session: SessionUser | null;
  programs: ProgramSummaryDto[];
  agencies: AgencyDto[];
  clarifications: ClarificationQueueItemDto[];
}

async function fetchClarificationsForUser(
  user: SessionUser | null
): Promise<ClarificationQueueItemDto[]> {
  if (!user || (user.role !== "agency_admin" && user.role !== "auditor")) {
    return [];
  }

  try {
    const response = await apiRequest<{ clarifications: ClarificationQueueItemDto[] }>(
      "/api/clarifications"
    );
    return response.clarifications;
  } catch {
    return [];
  }
}

async function fetchWorkspaceSnapshot(includeAgencies: boolean): Promise<WorkspaceSnapshot> {
  const [meRes, programsRes, agenciesRes] = await Promise.all([
    apiRequest<{ user: SessionUser | null }>("/api/auth/me").catch(() => ({ user: null })),
    apiRequest<{ programs: ProgramSummaryDto[] }>("/api/programs?sort=score_desc"),
    includeAgencies
      ? apiRequest<{ agencies: AgencyDto[] }>("/api/agencies")
      : Promise.resolve({ agencies: [] as AgencyDto[] }),
  ]);

  const clarifications = await fetchClarificationsForUser(meRes.user);
  return {
    session: meRes.user,
    programs: programsRes.programs,
    agencies: agenciesRes.agencies,
    clarifications,
  };
}

export function useGovernanceData(options: GovernanceDataOptions = {}) {
  const { includeAgencies = false } = options;

  const [session, setSession] = useState<SessionUser | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(true);
  const [programs, setPrograms] = useState<ProgramSummaryDto[]>([]);
  const [agencies, setAgencies] = useState<AgencyDto[]>([]);
  const [clarifications, setClarifications] = useState<ClarificationQueueItemDto[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isOfflinePreview, setIsOfflinePreview] = useState<boolean>(false);

  const applySnapshot = useCallback(
    (snapshot: WorkspaceSnapshot) => {
      setSession(snapshot.session);
      setPrograms(snapshot.programs);
      if (includeAgencies) {
        setAgencies(snapshot.agencies);
      }
      setClarifications(snapshot.clarifications);
      setLoadError(null);
      setIsOfflinePreview(false);
    },
    [includeAgencies]
  );

  useEffect(() => {
    let active = true;
    void fetchWorkspaceSnapshot(includeAgencies)
      .then((snapshot) => {
        if (!active) return;
        applySnapshot(snapshot);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Gagal terhubung ke API /api/programs. Pastikan PostgreSQL atau DEV_API_PROXY_URL aktif."
        );
      })
      .finally(() => {
        if (!active) return;
        setIsLoadingData(false);
        setIsLoadingSession(false);
      });

    return () => {
      active = false;
    };
  }, [applySnapshot, includeAgencies]);

  const reloadWorkspace = useCallback(async () => {
    setIsLoadingData(true);
    setIsLoadingSession(true);
    setLoadError(null);
    setIsOfflinePreview(false);

    try {
      const snapshot = await fetchWorkspaceSnapshot(includeAgencies);
      applySnapshot(snapshot);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Gagal terhubung ke API /api/programs. Pastikan PostgreSQL atau DEV_API_PROXY_URL aktif."
      );
    } finally {
      setIsLoadingData(false);
      setIsLoadingSession(false);
    }
  }, [applySnapshot, includeAgencies]);

  const handleSessionUpdated = useCallback(
    async (nextUser: SessionUser | null) => {
      setSession(nextUser);
      if (!isOfflinePreview) {
        const nextClarifications = await fetchClarificationsForUser(nextUser);
        setClarifications(nextClarifications);
      }
    },
    [isOfflinePreview]
  );

  const enableOfflinePreview = useCallback(() => {
    setIsOfflinePreview(true);
    setLoadError(null);
    setPrograms(GOVERNANCE_PREVIEW_PROGRAMS);
    setAgencies(
      Array.from(
        new Map(
          GOVERNANCE_PREVIEW_PROGRAMS.map((item) => [item.agency.id, item.agency])
        ).values()
      )
    );
    setClarifications([]);
  }, []);

  return {
    session,
    isLoadingSession,
    programs,
    setPrograms,
    agencies,
    clarifications,
    isLoadingData,
    loadError,
    isOfflinePreview,
    reloadWorkspace,
    handleSessionUpdated,
    enableOfflinePreview,
  };
}
