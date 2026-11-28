import { useCallback, useEffect, useRef, useState } from "react";
import { asSearchError, SearchError } from "./errors";
import { loadProfileSnapshot, ProfileSnapshot } from "./search-browser";

export function useProfiles() {
  const [snapshot, setSnapshot] = useState<ProfileSnapshot | null>(null);
  const [error, setError] = useState<SearchError | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    setIsLoading(true);

    try {
      const next = await loadProfileSnapshot();
      if (mounted.current) {
        setSnapshot(next);
        setError(null);
      }
      return next;
    } catch (caught) {
      if (mounted.current) {
        setError(asSearchError(caught));
      }
      return null;
    } finally {
      if (mounted.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { snapshot, error, isLoading, reload, setSnapshot };
}
