"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { IUser } from "@/types";
import { getMeAction, updateMeAction } from "@/app/actions/auth.actions";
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

  const refreshUser = useCallback(async () => {
    try {
      const data = await getMeAction();
      if (data) {
        setClientCacheUserScope(data._id);
        setUser(data);
      } else {
        setClientCacheUserScope(null);
      }
    } catch {
      // keep existing state on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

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
