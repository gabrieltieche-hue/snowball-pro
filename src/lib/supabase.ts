import { createClient, type SupabaseClient } from "@supabase/supabase-js"

let cached: SupabaseClient | null | undefined

export function getSupabase(): SupabaseClient | null {
  if (cached !== undefined) return cached
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) {
    cached = null
    return null
  }
  try {
    cached = createClient(url, key)
  } catch {
    cached = null
  }
  return cached
}

export function isCloudSyncAvailable(): boolean {
  return getSupabase() !== null
}
