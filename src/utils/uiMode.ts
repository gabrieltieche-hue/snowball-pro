export type UiMode = "debutant" | "avance"

export const UI_MODE_KEY = "snowball_v5_ui_mode"

export function loadUiMode(): UiMode {
  try {
    return localStorage.getItem(UI_MODE_KEY) === "avance" ? "avance" : "debutant"
  } catch {
    return "debutant"
  }
}

export function saveUiMode(mode: UiMode): void {
  try {
    localStorage.setItem(UI_MODE_KEY, mode)
  } catch {
    /* localStorage indisponible */
  }
}
