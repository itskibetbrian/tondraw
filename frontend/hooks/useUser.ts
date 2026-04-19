"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchUser, getUser, type User } from "@/lib/api";
import { initTelegram } from "@/lib/telegram";

type UseUserState = {
  user: User | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

export function useUser(): UseUserState {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      const nextUser = await fetchUser();
      setUser(nextUser);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh user");
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const bootstrap = async () => {
      try {
        initTelegram();
        const currentUser = await getUser();
        if (isMounted) {
          setUser(currentUser);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Failed to load user");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void bootstrap();

    const interval = window.setInterval(() => {
      void refetch();
    }, 15000);

    return () => {
      isMounted = false;
      window.clearInterval(interval);
    };
  }, [refetch]);

  return { user, loading, error, refetch };
}

