"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

const KEY = "daveup.vid";

/** A random id kept in this browser, so unique visitors can be counted. It is not linked to any account. */
function visitorId(): string | null {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

/**
 * Counts page views for the DaveUp staff console (Visits): the path only, no
 * query string. The first view also says which site or campaign (utm_source)
 * the visitor came from.
 */
export function VisitTracker() {
  const path = usePathname();
  useEffect(() => {
    if (!path || path.startsWith("/staff")) return;
    const id = visitorId();
    if (!id) return;
    let first = true;
    try {
      first = !sessionStorage.getItem("daveup.visit");
      sessionStorage.setItem("daveup.visit", "1");
    } catch {
      // Storage blocked: count the view anyway.
    }
    const utm = first ? new URLSearchParams(window.location.search).get("utm_source") || undefined : undefined;
    void fetch("/api/visits", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path, visitorId: id, referrer: first ? document.referrer || undefined : undefined, utmSource: utm }),
      credentials: "same-origin",
      keepalive: true,
    }).catch(() => {});
  }, [path]);
  return null;
}
