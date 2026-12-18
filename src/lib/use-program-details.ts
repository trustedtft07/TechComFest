"use client";

import { useEffect, useState } from "react";
import type { ProgramDetailDto, ProgramDetailResponse } from "@/types";

export function useProgramDetails(
  ids: string[],
  refreshKey = 0,
): Record<string, ProgramDetailDto> {
  const [details, setDetails] = useState<Record<string, ProgramDetailDto>>({});
  const key = ids.join(",");

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    Promise.all(
      key.split(",").map((id) =>
        fetch(`/api/programs/${id}`, { cache: "no-store" }).then((response) =>
          response.ok ? (response.json() as Promise<ProgramDetailResponse>) : null
        )
      )
    )
      .then((results) => {
        if (cancelled) return;
        const loaded = results.flatMap((result) => (result ? [result.program] : []));
        setDetails(Object.fromEntries(loaded.map((program) => [program.id, program])));
      })
      .catch(() => !cancelled && setDetails({}));
    return () => {
      cancelled = true;
    };
  }, [key, refreshKey]);

  return details;
}
