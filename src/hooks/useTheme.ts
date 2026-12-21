import { useCallback, useState } from "react";
import { THEME_KEY } from "../lib/storage";

export type Theme = "light" | "dark";

const THEME_COLORS: Record<Theme, string> = { dark: "#121314", light: "#f6f4ef" };

/** index.html sets data-theme before first paint (stored choice, else system preference) */
const current = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(current);

  const toggle = useCallback(() => {
    const next: Theme = current() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[next]);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore: theme just won't persist
    }
    setTheme(next);
  }, []);

  return { theme, toggle };
}
