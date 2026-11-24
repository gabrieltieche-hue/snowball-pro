export interface TaxYearRules {
  year: number
  country: "FR"
  socialRate: number
  pfuIncomeRate: number
  avSocialRate: number
  avReducedIRRate: number
  avExcessIRRate: number
  avAllowanceSingle: number
  avAllowanceCouple: number
  avPremiumCapSingle: number
  avPremiumCapCouple: number
  perSocialRate: number
  peaCapSingle: number
  peaCapCouple: number
  sources: string[]
}

export const TAX_YEARS = [2025, 2026] as const
export type SupportedTaxYear = (typeof TAX_YEARS)[number]

export const CURRENT_TAX_YEAR: SupportedTaxYear = 2026

export const TAX_RULES: Record<number, TaxYearRules> = {
  2025: {
    year: 2025,
    country: "FR",
    socialRate: 0.172,
    pfuIncomeRate: 0.128,
    avSocialRate: 0.172,
    avReducedIRRate: 0.075,
    avExcessIRRate: 0.128,
    avAllowanceSingle: 4_600,
    avAllowanceCouple: 9_200,
    avPremiumCapSingle: 150_000,
    avPremiumCapCouple: 300_000,
    perSocialRate: 0.172,
    peaCapSingle: 150_000,
    peaCapCouple: 300_000,
    sources: [
      "CGI art. 200 A, 150-0 A ; CSS art. L136-7 / L136-8 (taux 2025)",
      "PFU = 12,8 % IR + 17,2 % prélèvements sociaux = 30 %",
    ],
  },
  2026: {
    year: 2026,
    country: "FR",
    socialRate: 0.186,
    pfuIncomeRate: 0.128,
    avSocialRate: 0.172,
    avReducedIRRate: 0.075,
    avExcessIRRate: 0.128,
    avAllowanceSingle: 4_600,
    avAllowanceCouple: 9_200,
    avPremiumCapSingle: 150_000,
    avPremiumCapCouple: 300_000,
    perSocialRate: 0.186,
    peaCapSingle: 150_000,
    peaCapCouple: 300_000,
    sources: [
      "LFSS 2026 — hausse de la CSG de 1,4 pt (CSS art. L136-8) : prélèvements sociaux 18,6 %",
      "service-public.fr (10/02/2026) : PFU = 12,8 % + 18,6 % = 31,4 %",
      "AV exclue : prélèvements sociaux maintenus à 17,2 %",
    ],
  },
}

export function resolveTaxYear(year: number | undefined): SupportedTaxYear {
  if (typeof year === "number" && TAX_RULES[year]) return year as SupportedTaxYear
  return CURRENT_TAX_YEAR
}

export function getTaxRules(year?: number): TaxYearRules {
  return TAX_RULES[resolveTaxYear(year)]
}

export function pfuRate(rules: TaxYearRules): number {
  return rules.pfuIncomeRate + rules.socialRate
}

export function fmtTaxPercent(rate: number, lang: "fr" | "en" = "fr"): string {
  const s = `${(rate * 100).toFixed(1)}`
  const trimmed = s.replace(/\.0$/, "").replace(/,0$/, "")
  return lang === "en" ? `${trimmed}%` : `${trimmed.replace(".", ",")} %`
}
