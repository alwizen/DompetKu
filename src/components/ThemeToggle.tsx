"use client";

import { MoonIcon, SunIcon } from "@/components/icons";

export function ThemeToggle() {
  function toggle() {
    const isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch {
      // ignore
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn btn-subtle !p-2"
      aria-label="Ganti mode terang/gelap"
    >
      <MoonIcon className="theme-moon size-[18px]" />
      <SunIcon className="theme-sun size-[18px]" />
    </button>
  );
}
