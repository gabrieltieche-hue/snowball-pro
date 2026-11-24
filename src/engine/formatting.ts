import type { Lang } from "./i18n"

export function fmtCurrency(value: number, lang: Lang = "fr"): string {
  const n = Math.abs(value) < 0.005 ? 0 : value
  const abs = Math.abs(n)
  const sign = n < 0 ? "-" : ""
  if (lang === "en") {
    if (abs >= 1_000_000_000) return `${sign}€${(abs / 1_000_000_000).toFixed(2)}B`
    if (abs >= 1_000_000) return `${sign}€${(abs / 1_000_000).toFixed(2)}M`
    if (abs >= 10_000) return `${sign}€${Math.round(abs).toLocaleString("en-US")}`
    return `${sign}€${abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2).replace(".", ",")} Md€`
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2).replace(".", ",")} M€`
  if (abs >= 10_000) return `${sign}${Math.round(abs).toLocaleString("fr-FR")} €`
  return `${sign}${abs.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`
}

export function fmtCompact(value: number, lang: Lang = "fr"): string {
  const abs = Math.abs(value)
  const sign = value < 0 ? "-" : ""
  if (lang === "en") {
    if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)}B`
    if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`
    if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}K`
    return `${sign}${Math.round(abs)}`
  }
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1).replace(".", ",")}Md`
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1).replace(".", ",")}M`
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k`
  return `${sign}${Math.round(abs)}`
}

export function fmtPercent(value: number, digits = 1, lang: Lang = "fr"): string {
  const d = value.toFixed(digits)
  const formatted = lang === "en" ? d : d.replace(".", ",")
  return `${value >= 0 ? "+" : ""}${formatted}%`
}

export function fmtDecimal(value: number, digits = 1, lang: Lang = "fr"): string {
  const d = value.toFixed(digits)
  return lang === "en" ? d : d.replace(".", ",")
}

export function escapeCsvCell(value: string): string {
  let out = value
  if (/^[=+\-@]/.test(out)) out = `'${out}`
  if (/[;"\n\r]/.test(out)) out = `"${out.replace(/"/g, '""')}"`
  return out
}

export function parseCurrencyInput(raw: string): number {
  const compact = raw.trim().toLowerCase().replace(/\s/g, "").replace("€", "").replace(",", ".")
  const match = compact.match(/^(-?\d+(?:\.\d+)?)(k|m|md|b)?$/)
  if (!match) return Number.NaN
  const v = Number.parseFloat(match[1] ?? "0")
  const s = match[2]
  if (s === "k") return v * 1_000
  if (s === "m") return v * 1_000_000
  if (s === "md" || s === "b") return v * 1_000_000_000
  return v
}
