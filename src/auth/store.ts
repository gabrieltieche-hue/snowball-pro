import { useSyncExternalStore } from "react"
import { browserStorage, getSession } from "./auth"
import type { AuthSession } from "./auth"

let cachedSession: AuthSession | null | undefined = undefined
const listeners = new Set<() => void>()

function load(): AuthSession | null {
  return getSession(browserStorage)
}

export function getCachedSession(): AuthSession | null {
  if (cachedSession === undefined) cachedSession = load()
  return cachedSession
}

function emit(): void {
  listeners.forEach(listener => listener())
}

export function syncSession(): void {
  cachedSession = load()
  emit()
}

export function resetSessionStoreForTests(): void {
  cachedSession = undefined
  listeners.clear()
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useSession(): AuthSession | null {
  return useSyncExternalStore(subscribeSession, getCachedSession)
}
