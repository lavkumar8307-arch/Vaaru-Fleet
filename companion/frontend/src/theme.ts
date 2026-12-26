const STORAGE_KEY = "vf_theme";

export type Theme = "dark" | "light";

function readSavedTheme(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage may be blocked (for example in private browsing). The theme still applies for this session.
  }
}

function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

/**
 * Reads the saved theme (default dark) and applies it to the document.
 */
export function applySavedTheme(): void {
  applyTheme(readSavedTheme());
}

/**
 * Returns the theme currently applied to the document.
 */
export function getTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

/**
 * Switches between dark and light, saves the choice, and applies it.
 */
export function toggleTheme(): void {
  const next: Theme = getTheme() === "dark" ? "light" : "dark";
  saveTheme(next);
  applyTheme(next);
}

