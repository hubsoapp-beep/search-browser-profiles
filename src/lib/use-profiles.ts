import { useCallback, useEffect, useRef, useState } from "react";
import { asSearchError, SearchError } from "./errors";
import { applyActiveProfile, loadProfileList, ProfileSnapshot, readActiveProfileSafely } from "./search-browser";

export function useProfiles() {
  const [snapshot, setSnapshot] = useState<ProfileSnapshot | null>(null);
  const [error, setError] = useState<SearchError | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const mounted = useRef(true);
  const requestId = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    const id = ++requestId.current;
    setIsLoading(true);

    try {
      const list = await loadProfileList();

      if (!mounted.current || id !== requestId.current) {
        return null;
      }

      const base: ProfileSnapshot = { ...list, activeProfile: null };
      setSnapshot(base);
      setError(null);
      setIsLoading(false);

      // The active profile needs AppleScript. Read it *after* the list is on
      // screen so a slow or unavailable System Events never blocks the UI.
      const activeProfile = await readActiveProfileSafely();

      if (mounted.current && id === requestId.current && activeProfile) {
        setSnapshot((current) => (current ? applyActiveProfile(current, activeProfile) : current));
      }

      return base;
    } catch (caught) {
      if (mounted.current && id === requestId.current) {
        setError(asSearchError(caught));
      }
      return null;
    } finally {
      if (mounted.current && id === requestId.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { snapshot, error, isLoading, reload, setSnapshot };
}
