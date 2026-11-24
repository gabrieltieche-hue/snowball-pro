import type { EnvelopeType, SimulationInputs } from "../types"
import { CURRENT_TAX_YEAR } from "./taxRules"

export const V4_SETTINGS_KEY = "snowball_v4_settings"
export const SETTINGS_KEY = "snowball_v5_settings"

export const STORAGE_VERSION = 1

export function serializeInputs(inputs: SimulationInputs): string {
  return JSON.stringify({ version: STORAGE_VERSION, inputs })
}

export interface V4Settings {
  p: number
  m: number
  r: number
  t: number
  idx: number
  inf: number
  envelope: string
  kraschYear: number
  kraschPct: number
  showReal: boolean
  activeTab?: string
}

export const DEFAULT_INPUTS: SimulationInputs = {
  capitalInitial: 10000,
  monthlyPayment: 500,
  duration: 25,
  indexation: 0,
  inflation: 0.021,
  inflationMode: "custom",
  envelope: "cto",
  taxCouple: false,
  peaYearsHeld: 0,
  avYearsHeld: 0,
  historicalIndex: "msci-world",
  etfFees: 0.0025,
  brokerageFees: 0,
  insuranceFees: 0.0075,
  managementFees: 0,
  showReal: false,
  withdrawalModel: "custom",
  withdrawalRate: 0.04,
  withdrawalFixed: 2000,
  withdrawalInflation: false,
  retirementYears: 30,
  goalTarget: 500000,
  goalDuration: 28,
  goalCapital: 10000,
  goalPayment: 500,
  goalAnnualReturn: 0.0822,
  returnScenario: "central",
  goalSync: false,
  ageNow: 30,
  ageRetirement: 62,
  retirementExpenses: 2000,
  otherPensions: 0,
  riskTolerance: "equilibre",
  maxDrawdownTolerance: 0.35,
  mcRuns: 10000,
  seed: 42,
  tmi: 0.3,
  ctoTaxMode: "pfu",
  taxYear: CURRENT_TAX_YEAR,
  parameterUncertainty: true,
  extendedHistory: true,
  stochasticInflation: true,
  dynamicGuardrails: true,
  crisisScenario: false,
  crisisStartOffset: 1,
  crisisIntensity: 0.3,
}

const VALID_ENVELOPES: EnvelopeType[] = ["cto", "pea", "av", "per", "none"]

const num = (v: unknown, fallback: number): number => (typeof v === "number" && Number.isFinite(v) ? v : fallback)

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v))

export function v4SettingsToInputs(s: Partial<V4Settings>): SimulationInputs {
  const envelope = VALID_ENVELOPES.includes(s.envelope as EnvelopeType)
    ? (s.envelope as EnvelopeType)
    : DEFAULT_INPUTS.envelope

  return {
    ...DEFAULT_INPUTS,
    capitalInitial: clamp(num(s.p, DEFAULT_INPUTS.capitalInitial), 0, 100_000_000),
    monthlyPayment: clamp(num(s.m, DEFAULT_INPUTS.monthlyPayment), 0, 200_000),
    duration: clamp(num(s.t, DEFAULT_INPUTS.duration), 1, 80),
    indexation: clamp(num(s.idx, 0) / 100, 0, 0.5),
    inflation: clamp(num(s.inf, 2.1) / 100, -0.1, 1),
    envelope,
    showReal: s.showReal === true,
  }
}

const NUMERIC_KEYS: (keyof SimulationInputs)[] = [
  "capitalInitial",
  "monthlyPayment",
  "duration",
  "indexation",
  "inflation",
  "peaYearsHeld",
  "avYearsHeld",
  "etfFees",
  "brokerageFees",
  "insuranceFees",
  "managementFees",
  "withdrawalRate",
  "withdrawalFixed",
  "retirementYears",
  "goalTarget",
  "goalDuration",
  "goalCapital",
  "goalPayment",
  "goalAnnualReturn",
  "ageNow",
  "ageRetirement",
  "retirementExpenses",
  "otherPensions",
  "maxDrawdownTolerance",
  "mcRuns",
  "seed",
  "tmi",
  "taxYear",
  "crisisStartOffset",
  "crisisIntensity",
]

const BOOLEAN_KEYS: (keyof SimulationInputs)[] = [
  "taxCouple",
  "showReal",
  "withdrawalInflation",
  "parameterUncertainty",
  "extendedHistory",
  "stochasticInflation",
  "dynamicGuardrails",
  "crisisScenario",
  "goalSync",
]

const STRING_KEYS: (keyof SimulationInputs)[] = [
  "inflationMode",
  "envelope",
  "historicalIndex",
  "withdrawalModel",
  "ctoTaxMode",
  "returnScenario",
  "riskTolerance",
]

const ENUM_VALUES: Record<string, string[]> = {
  inflationMode: ["custom", "historical", "dynamic"],
  envelope: ["cto", "pea", "av", "per", "none"],
  historicalIndex: ["msci-world", "sp500", "nasdaq", "cac40", "bitcoin", "gold"],
  withdrawalModel: ["rule-4", "ultra-safe", "optimistic", "custom"],
  ctoTaxMode: ["pfu", "bareme"],
  returnScenario: ["prudent", "central", "optimiste"],
  riskTolerance: ["prudent", "equilibre", "audacieux"],
}

export function parseStoredInputs(raw: string | null): SimulationInputs {
  if (!raw) return DEFAULT_INPUTS
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return DEFAULT_INPUTS

    const source =
      (parsed.version as number | undefined) === STORAGE_VERSION && parsed.inputs
        ? (parsed.inputs as Record<string, unknown>)
        : parsed
    const merged = { ...DEFAULT_INPUTS } as SimulationInputs
    const target = merged as unknown as Record<string, unknown>
    for (const key of NUMERIC_KEYS) {
      const v = source[key]
      if (typeof v === "number" && Number.isFinite(v)) target[key] = v
    }
    for (const key of BOOLEAN_KEYS) {
      const v = source[key]
      if (typeof v === "boolean") target[key] = v
    }
    for (const key of STRING_KEYS) {
      const v = source[key]
      const allowed = ENUM_VALUES[key]
      if (typeof v === "string" && allowed && allowed.includes(v)) target[key] = v
    }
    target.inflationMode = "custom"
    target.historicalIndex = "msci-world"
    return merged
  } catch {
    return DEFAULT_INPUTS
  }
}
