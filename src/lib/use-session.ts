"use client";

import { useCallback, useEffect, useState } from "react";
import type { SessionUser } from "@/types";

type SessionState = {
  user: SessionUser | null | undefined;
  googleAuthEnabled: boolean;
};

export function useSession(refreshKey?: string): SessionState & { refresh: () => void } {
  const [state, setState] = useState<SessionState>({ user: undefined, googleAuthEnabled: false });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => response.json() as Promise<{ user: SessionUser | null; googleAuthEnabled: boolean }>)
      .then(({ user, googleAuthEnabled }) => setState({ user, googleAuthEnabled }))
      .catch(() => setState({ user: null, googleAuthEnabled: false }));
  }, [refreshKey, tick]);

  const refresh = useCallback(() => setTick((value) => value + 1), []);
  return { ...state, refresh };
}
