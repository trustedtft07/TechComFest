"use client";

import { useCallback, useEffect, useState } from "react";
import type { SessionUser } from "@/types";

const SESSION_EVENT = "saksidana:session-changed";

export function notifySessionChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SESSION_EVENT));
  }
}

type SessionState = {
  user: SessionUser | null | undefined;
  googleAuthEnabled: boolean;
  demoModeEnabled: boolean;
};

type SessionFlags = {
  googleAuthEnabled?: boolean;
  demoModeEnabled?: boolean;
};

export function useSession(
  refreshKey?: string,
  initialFlags?: SessionFlags
): SessionState & { refresh: () => void } {
  const [state, setState] = useState<SessionState>({
    user: undefined,
    googleAuthEnabled: initialFlags?.googleAuthEnabled ?? false,
    demoModeEnabled: initialFlags?.demoModeEnabled ?? false,
  });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(
        (response) =>
          response.json() as Promise<{
            user: SessionUser | null;
            googleAuthEnabled: boolean;
            demoModeEnabled?: boolean;
          }>
      )
      .then(({ user, googleAuthEnabled, demoModeEnabled }) => {
        if (active) {
          setState({
            user,
            googleAuthEnabled,
            demoModeEnabled: demoModeEnabled ?? true,
          });
        }
      })
      .catch(() => {
        if (active) {
          setState((prev) => ({ ...prev, user: null }));
        }
      });

    return () => {
      active = false;
    };
  }, [refreshKey, tick]);

  useEffect(() => {
    function handleSessionChange() {
      setTick((value) => value + 1);
    }
    window.addEventListener(SESSION_EVENT, handleSessionChange);
    window.addEventListener("pageshow", handleSessionChange);
    window.addEventListener("popstate", handleSessionChange);
    return () => {
      window.removeEventListener(SESSION_EVENT, handleSessionChange);
      window.removeEventListener("pageshow", handleSessionChange);
      window.removeEventListener("popstate", handleSessionChange);
    };
  }, []);

  const refresh = useCallback(() => setTick((value) => value + 1), []);
  return { ...state, refresh };
}
