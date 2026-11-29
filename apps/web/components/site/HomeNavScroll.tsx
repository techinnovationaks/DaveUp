"use client";
import { useEffect } from "react";

/** Once the page scrolls, the homepage header floats as rounded frosted glass (.nav-scrolled on .dvh). */
export function HomeNavScroll() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".dvh");
    if (!root) return;
    const on = () => root.classList.toggle("nav-scrolled", window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return null;
}
