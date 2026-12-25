"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { IUser } from "@/types";
import { getMeAction, getSessionExpiryAction, updateMeAction } from "@/app/actions/auth.actions";
import { setClientCacheUserScope } from "@/lib/swr-cache";

interface UserContextType {
  user: IUser | null;
  loading: boolean;
  initials: string;
  firstName: string;
  refreshUser: () => Promise<void>;
  updateProfile: (patch: Partial<IUser>) => Promise<IUser>;
}

const UserContext = createContext<UserContextType>({
  user: null,
  loading: true,
  initials: "DF",
  firstName: "there",
  refreshUser: async () => {},
  updateProfile: async () => {
    throw new Error("UserProvider not initialized");
  },
});

function computeInitials(name?: string, email?: string): string {
  const source = (name || email || "DF").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<IUser | null>(null);
  const [loading, setLoading] = useState(true);
  const loggingOutRef = useRef(false);
  const expiresAtRef = useRef<number | null>(null);

  const forceExpiredLogout = useCallback(async () => {
    if (loggingOutRef.current) return;
    loggingOutRef.current = true;
    try {
      setClientCacheUserScope(null);
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    } finally {
      if (typeof window !== "undefined") {
        window.location.replace("/sign-in?expired=1");
      }
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await getMeAction();
      if (data) {
        setClientCacheUserScope(data._id);
        setUser(data);
      } else {
        setClientCacheUserScope(null);
      }
    } catch (err) {
      if (err instanceof Error && err.message.toLowerCase().includes("unauthorized")) {
        void forceExpiredLogout();
      }
    } finally {
      setLoading(false);
    }
  }, [forceExpiredLogout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Strict 24-hour auto-logout watcher: logs out even if idle, on tab focus, or device wake
  useEffect(() => {
    let active = true;
    let expiryTimer: ReturnType<typeof setTimeout> | null = null;

    const checkExpiryNow = () => {
      const exp = expiresAtRef.current;
      if (exp !== null && Date.now() >= exp) {
        void forceExpiredLogout();
        return true;
      }
      return false;
    };

    const scheduleCheck = (expiresAt: number) => {
      expiresAtRef.current = expiresAt;
      if (checkExpiryNow()) return;
      if (expiryTimer) clearTimeout(expiryTimer);
      const remaining = Math.max(0, expiresAt - Date.now());
      // Cap setTimeout to 24h + 1s (well inside 32-bit signed int max)
      expiryTimer = setTimeout(() => {
        void forceExpiredLogout();
      }, Math.min(remaining, 86_401_000));
    };

    getSessionExpiryAction()
      .then((res) => {
        if (!active) return;
        if (res.expiresAt === 0) {
          void forceExpiredLogout();
        } else if (res.expiresAt) {
          scheduleCheck(res.expiresAt);
        }
      })
      .catch(() => undefined);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        checkExpiryNow();
      }
    };
    const handleFocus = () => {
      checkExpiryNow();
    };
    const heartbeat = setInterval(checkExpiryNow, 60_000);

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);

    return () => {
      active = false;
      if (expiryTimer) clearTimeout(expiryTimer);
      clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
    };
  }, [forceExpiredLogout]);

  const updateProfile = useCallback(async (patch: Partial<IUser>): Promise<IUser> => {
    const data = await updateMeAction({
      name: patch.name,
      email: patch.email,
      avatarUrl: patch.avatarUrl,
      timezone: patch.timezone,
      theme: patch.theme,
    });
    setUser(data);
    return data;
  }, []);

  const initials = useMemo(() => computeInitials(user?.name, user?.email), [user?.name, user?.email]);
  const firstName = useMemo(() => {
    const trimmed = (user?.name || "").trim();
    if (!trimmed) return "there";
    return trimmed.split(/\s+/)[0];
  }, [user?.name]);

  return (
    <UserContext.Provider
      value={{
        user,
        loading,
        initials,
        firstName,
        refreshUser,
        updateProfile,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUserProfile() {
  return useContext(UserContext);
}
