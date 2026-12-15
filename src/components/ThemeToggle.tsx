"use client";

import { MoonIcon, SunIcon } from "@/components/icons";

export function ThemeToggle() {
  function toggle() {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", isDark ? "dark" : "light");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn btn-ghost !p-2"
      aria-label="Ganti mode terang/gelap"
    >
      <MoonIcon className="theme-moon size-4" />
      <SunIcon className="theme-sun size-4" />
    </button>
  );
}
