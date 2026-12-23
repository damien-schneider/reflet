"use client";

import { usePathname, useSearchParams } from "next/navigation";
import type { UptimeWindow } from "@/components/status/uptime/uptime-days";
import { UPTIME_WINDOWS } from "@/components/status/uptime/uptime-days";

type HealthParam = "days" | "incident" | "monitor";

const DEFAULT_WINDOW: UptimeWindow = 90;

const readWindow = (value: string | null): UptimeWindow =>
  UPTIME_WINDOWS.find((days) => String(days) === value) ?? DEFAULT_WINDOW;

interface HealthParams {
  days: UptimeWindow;
  incidentId: string | null;
  monitorId: string | null;
  setDays: (days: UptimeWindow) => void;
  showIncident: (id: string | null) => void;
  showMonitor: (id: string | null) => void;
}

/** Read now and not in render, for an answer that took a while. */
export const isMonitorShown = (id: string): boolean => {
  const shown: HealthParam = "monitor";
  return new URLSearchParams(window.location.search).get(shown) === id;
};

/** What is open lives in the address, so a link shows a teammate the same thing. */
export function useHealthParams(): HealthParams {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const set = (key: HealthParam, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value === null) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    const query = next.toString();
    window.history.replaceState(
      null,
      "",
      query ? `${pathname}?${query}` : pathname
    );
  };

  return {
    days: readWindow(searchParams.get("days")),
    incidentId: searchParams.get("incident"),
    monitorId: searchParams.get("monitor"),
    setDays: (days) =>
      set("days", days === DEFAULT_WINDOW ? null : String(days)),
    showIncident: (id) => set("incident", id),
    showMonitor: (id) => set("monitor", id),
  };
}
