import { useCallback, useEffect, useState } from "react";

export function useDashboardStats<T>(endpoint: string) {
  const [stats, setStats] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(undefined);
    async function load() {
      try {
        const response = await fetch(endpoint, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error(String(response.status));
        const result = await response.json();
        if (!controller.signal.aborted) setStats(result);
      } catch {
        if (!controller.signal.aborted) setError("Dashboard stats could not be loaded.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt, endpoint]);

  return { stats, loading, error, retry };
}
