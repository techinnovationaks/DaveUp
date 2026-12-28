import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { api } from "./session";

/** Load from the API, and again each time the screen is shown. What was loaded stays while it refreshes. */
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);
  const reload = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const got = await api<T>(path);
      if (mine !== latest.current) return;
      setData(got);
      setError(null);
    } catch (e) {
      if (mine === latest.current) setError(e instanceof Error ? e.message : "Something went wrong");
    }
  }, [path]);
  useFocusEffect(useCallback(() => void reload(), [reload]));
  return { data, error, reload };
}
