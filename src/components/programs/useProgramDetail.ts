"use client";

import { useEffect, useState } from "react";
import type { ProgramDetailDto, ProgramDetailResponse } from "@/types";

const detailCache = new Map<string, ProgramDetailDto>();

export function useProgramDetail(id: string): ProgramDetailDto | null {
  const [loaded, setLoaded] = useState<Record<string, ProgramDetailDto>>({});

  useEffect(() => {
    if (detailCache.has(id)) return;
    const controller = new AbortController();

    fetch(`/api/programs/${id}`, { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<ProgramDetailResponse>) : null))
      .then((body) => {
        if (!body) return;
        detailCache.set(id, body.program);
        setLoaded((current) => ({ ...current, [id]: body.program }));
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [id]);

  return detailCache.get(id) ?? loaded[id] ?? null;
}
