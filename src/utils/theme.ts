export const THEME_KEY = "snowball_v5_theme"

export function loadInitialDarkMode(): boolean {
  try {
    const stored = localStorage.getItem(THEME_KEY)
    if (stored) return stored === "dark"
  } catch {
    /* localStorage indisponible */
  }
  return false
}

export function applyThemeClass(darkMode: boolean): void {
  document.documentElement.classList.toggle("light-mode", !darkMode)
}

export function persistThemeClass(darkMode: boolean): void {
  applyThemeClass(darkMode)
  try {
    localStorage.setItem(THEME_KEY, darkMode ? "dark" : "light")
  } catch {
    /* localStorage indisponible */
  }
}
