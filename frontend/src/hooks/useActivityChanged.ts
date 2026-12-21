import { useEffect } from "react";

export function useActivityChanged(refetch: () => void) {
  useEffect(() => {
    const handler = () => refetch();
    window.addEventListener("activity-changed", handler);
    return () => window.removeEventListener("activity-changed", handler);
  }, [refetch]);
}
