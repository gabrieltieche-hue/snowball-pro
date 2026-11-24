import type { SimulationInputs } from "../types"

export type FieldSectionId = "epargne" | "avance" | "compte" | "frais" | "profil"

export const TAB_FIELD: Partial<Record<keyof SimulationInputs, "goal" | "rente">> = {
  goalTarget: "goal",
  retirementYears: "rente",
}

export const FIELD_SECTION: Partial<Record<keyof SimulationInputs, FieldSectionId>> = {
  capitalInitial: "epargne",
  monthlyPayment: "epargne",
  duration: "epargne",
  indexation: "avance",
  inflation: "avance",
  mcRuns: "avance",
  etfFees: "frais",
  brokerageFees: "frais",
  managementFees: "frais",
  tmi: "compte",
  ctoTaxMode: "compte",
  peaYearsHeld: "compte",
  avYearsHeld: "compte",
  ageNow: "profil",
  ageRetirement: "profil",
  retirementExpenses: "profil",
  otherPensions: "profil",
  riskTolerance: "profil",
  maxDrawdownTolerance: "profil",
}

export const FIELD_INPUT_ID: Partial<Record<keyof SimulationInputs, string>> = {
  capitalInitial: "capital-initial",
  monthlyPayment: "monthly-payment",
  duration: "duration",
  indexation: "indexation",
  inflation: "inflation",
  mcRuns: "mc-runs",
  tmi: "tmi",
  peaYearsHeld: "pea-years",
  avYearsHeld: "av-years",
  ageNow: "age-now",
  ageRetirement: "age-retirement",
  retirementExpenses: "retirement-expenses",
  otherPensions: "other-pensions",
}
