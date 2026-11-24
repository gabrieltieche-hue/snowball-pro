export const SIDEBAR_COLLAPSED_KEY = "snowball_v62_sidebar_collapsed"

export function loadSidebarCollapsed(): boolean {
  try {
    const stored = localStorage.getItem(SIDEBAR_COLLAPSED_KEY)
    if (stored !== null) return stored === "1"
  } catch {
    /* localStorage indisponible */
  }
  return true
}

export function saveSidebarCollapsed(collapsed: boolean): void {
  try {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? "1" : "0")
  } catch {
    /* localStorage indisponible */
  }
}
