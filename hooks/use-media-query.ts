import { useCallback, useSyncExternalStore } from "react";

/** False on the server and until the page is interactive. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((callback: () => void) => {
    const list = window.matchMedia(query);

    list.addEventListener("change", callback);

    return () => list.removeEventListener("change", callback);
  }, [query]);

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
