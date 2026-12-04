"use client";
// The homepage's sun/moon button. It sits in the header markup's slot
// (#dvh-theme-slot) and uses the same light/dark choice as the app.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "@/lib/theme";

/** Light now? A chosen theme wins; otherwise the device decides. */
function homeIsLight(): boolean {
  const chosen = document.documentElement.getAttribute("data-site-theme");
  if (chosen) return chosen === "light";
  return window.matchMedia("(prefers-color-scheme: light)").matches;
}

export function HomeThemeToggle() {
  const { set, choice } = useTheme();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [light, setLight] = useState(false);

  useEffect(() => {
    setSlot(document.getElementById("dvh-theme-slot"));
    setLight(homeIsLight());
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const on = () => setLight(homeIsLight());
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [choice]);

  if (!slot) return null;
  const label = light ? "Switch to dark mode" : "Switch to light mode";
  return createPortal(
    <button
      type="button"
      className="theme-tg"
      aria-label={label}
      title={label}
      onClick={() => {
        set(light ? "dark" : "light");
        setLight(!light);
      }}
    >
      {light ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      )}
    </button>,
    slot,
  );
}
