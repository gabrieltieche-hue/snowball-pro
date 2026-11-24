import { SETTINGS_KEY, SNAPSHOT_STORAGE_KEY } from "../engine"

export const SETTINGS_B_KEY = "snowball_v5_settings_b"

export const SCOPED_BASE_KEYS = [SETTINGS_KEY, SETTINGS_B_KEY, SNAPSHOT_STORAGE_KEY] as const

export function scopeKey(userId: string | null, key: string): string {
  return userId ? `u:${userId}:${key}` : key
}

export function removeScopedData(userId: string): void {
  for (const baseKey of SCOPED_BASE_KEYS) {
    try {
      localStorage.removeItem(scopeKey(userId, baseKey))
    } catch {
      /* localStorage indisponible */
    }
  }
}
