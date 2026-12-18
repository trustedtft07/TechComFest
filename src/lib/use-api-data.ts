"use client";

import { useCallback, useEffect, useState } from "react";
import { readApiError } from "@/lib/api-client";

type ApiDataState<T> = { data: T | null; error: string | null; loading: boolean };

export function useApiData<T>(url: string | null): ApiDataState<T> & { reload: () => void } {
  const [state, setState] = useState<ApiDataState<T>>({ data: null, error: null, loading: url !== null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    fetch(url, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(await readApiError(response));
        return response.json() as Promise<T>;
      })
      .then((data) => !cancelled && setState({ data, error: null, loading: false }))
      .catch((error: unknown) => {
        if (cancelled) return;
        setState({
          data: null,
          error: error instanceof Error ? error.message : "Data tidak dapat dimuat.",
          loading: false,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [url, tick]);

  const reload = useCallback(() => setTick((value) => value + 1), []);
  return { ...state, reload };
}
