import type { SimulationInputs } from "../types"
import { clamp } from "./taxes"
import { resolveTaxYear } from "./taxRules"

export const RECOMMENDED_RETURN_MIN = 0.07
export const RECOMMENDED_RETURN_MAX = 0.12

export interface ValidationError {
  field: keyof SimulationInputs
  message: string
  severity: "error" | "warning"
  value: number
  min?: number
  max?: number
}

export function validateInputs(inputs: SimulationInputs): ValidationError[] {
  const errors: ValidationError[] = []

  if (inputs.capitalInitial < 0) {
    errors.push({
      field: "capitalInitial",
      message: "Le capital initial ne peut pas être négatif",
      severity: "error",
      value: inputs.capitalInitial,
    })
  }
  if (inputs.capitalInitial > 100_000_000) {
    errors.push({
      field: "capitalInitial",
      message: "Capital initial très élevé : limité à 100 M€ pour le calcul",
      severity: "warning",
      value: inputs.capitalInitial,
      max: 100_000_000,
    })
  }

  if (inputs.monthlyPayment < 0) {
    errors.push({
      field: "monthlyPayment",
      message: "Le versement mensuel ne peut pas être négatif",
      severity: "error",
      value: inputs.monthlyPayment,
    })
  }
  if (inputs.monthlyPayment > 200_000) {
    errors.push({
      field: "monthlyPayment",
      message: "Versement mensuel très élevé : limité à 200 k€/mois pour le calcul",
      severity: "warning",
      value: inputs.monthlyPayment,
      max: 200_000,
    })
  }

  if (inputs.duration < 1) {
    errors.push({
      field: "duration",
      message: "La durée doit être d'au moins 1 an",
      severity: "error",
      value: inputs.duration,
      min: 1,
    })
  }
  if (inputs.duration > 80) {
    errors.push({
      field: "duration",
      message: "La durée maximale est de 80 ans : valeur limitée pour le calcul",
      severity: "error",
      value: inputs.duration,
      max: 80,
    })
  }

  if (inputs.inflation < -0.1) {
    errors.push({
      field: "inflation",
      message: "Inflation anormalement basse (<-10%)",
      severity: "warning",
      value: inputs.inflation,
      min: -0.1,
    })
  }
  if (inputs.inflation > 1) {
    errors.push({
      field: "inflation",
      message: "Inflation anormalement élevée (>100%)",
      severity: "warning",
      value: inputs.inflation,
      max: 1,
    })
  }

  if (inputs.etfFees < 0 || inputs.brokerageFees < 0 || inputs.managementFees < 0) {
    errors.push({
      field: "etfFees",
      message: "Les frais ne peuvent pas être négatifs",
      severity: "error",
      value: Math.min(inputs.etfFees, inputs.brokerageFees, inputs.managementFees),
    })
  }

  if (inputs.tmi < 0) {
    errors.push({
      field: "tmi",
      message: "La tranche marginale d'imposition ne peut pas être négative",
      severity: "error",
      value: inputs.tmi,
      min: 0,
    })
  }
  if (inputs.tmi > 0.45) {
    errors.push({
      field: "tmi",
      message: "TMI très élevée (>45 %) — vérifiez le barème en vigueur",
      severity: "warning",
      value: inputs.tmi,
      max: 0.45,
    })
  }

  if (inputs.ctoTaxMode !== "pfu" && inputs.ctoTaxMode !== "bareme") {
    errors.push({
      field: "ctoTaxMode",
      message: "Mode fiscal CTO invalide (PFU ou barème progressif)",
      severity: "error",
      value: 0,
    })
  }

  if (inputs.goalTarget <= 0) {
    errors.push({
      field: "goalTarget",
      message: "L'objectif doit être supérieur à 0",
      severity: "error",
      value: inputs.goalTarget,
    })
  }

  if (inputs.mcRuns < 100 || inputs.mcRuns > 10000) {
    errors.push({
      field: "mcRuns",
      message: "Nombre de simulations limité à la fourchette 100-10 000 pour le calcul",
      severity: "warning",
      value: inputs.mcRuns,
      min: 100,
      max: 10000,
    })
  }

  if (inputs.retirementYears < 1 || inputs.retirementYears > 60) {
    errors.push({
      field: "retirementYears",
      message: "Durée de la rente limitée à la fourchette 1-60 ans pour le calcul",
      severity: "warning",
      value: inputs.retirementYears,
      min: 1,
      max: 60,
    })
  }

  if (inputs.ageRetirement < inputs.ageNow) {
    errors.push({
      field: "ageRetirement",
      message: `Âge de retraite (${inputs.ageRetirement} ans) antérieur à l'âge actuel (${inputs.ageNow} ans) : la rente démarrerait avant aujourd'hui.`,
      severity: "error",
      value: inputs.ageRetirement,
      min: inputs.ageNow,
    })
  }
  if (inputs.ageRetirement >= inputs.ageNow) {
    const ageAtEnd = inputs.ageNow + inputs.duration
    if (ageAtEnd < inputs.ageRetirement) {
      errors.push({
        field: "ageRetirement",
        message: `La projection s'arrête à ${ageAtEnd} ans (âge actuel ${inputs.ageNow} + durée ${inputs.duration} ans), avant la retraite prévue à ${inputs.ageRetirement} ans : le capital projeté ne couvre pas votre retraite. Allongez la durée ou avancez l'âge de retraite.`,
        severity: "warning",
        value: inputs.ageRetirement,
      })
    } else if (ageAtEnd > inputs.ageRetirement) {
      errors.push({
        field: "ageRetirement",
        message: `La projection s'étend jusqu'à ${ageAtEnd} ans alors que votre retraite démarre à ${inputs.ageRetirement} ans : les ${ageAtEnd - inputs.ageRetirement} dernières années de projection ne servent pas au capital de la rente (ou réduisez la durée).`,
        severity: "warning",
        value: inputs.ageRetirement,
      })
    }
  }

  return errors
}

export function autoFixValidationErrors(inputs: SimulationInputs): Partial<SimulationInputs> {
  const patch: Partial<SimulationInputs> = {}

  if (inputs.capitalInitial < 0 || inputs.capitalInitial > 100_000_000) {
    patch.capitalInitial = clamp(inputs.capitalInitial, 0, 100_000_000)
  }
  if (inputs.monthlyPayment < 0 || inputs.monthlyPayment > 200_000) {
    patch.monthlyPayment = clamp(inputs.monthlyPayment, 0, 200_000)
  }
  if (inputs.duration < 1 || inputs.duration > 80) {
    patch.duration = clamp(inputs.duration, 1, 80)
  }
  if (inputs.inflation < -0.1 || inputs.inflation > 1) {
    patch.inflation = clamp(inputs.inflation, -0.1, 1)
  }
  if (inputs.etfFees < 0 || inputs.brokerageFees < 0 || inputs.managementFees < 0) {
    if (inputs.etfFees < 0) patch.etfFees = clamp(inputs.etfFees, 0, 0.5)
    if (inputs.brokerageFees < 0) patch.brokerageFees = clamp(inputs.brokerageFees, 0, 0.5)
    if (inputs.managementFees < 0) patch.managementFees = clamp(inputs.managementFees, 0, 0.5)
  }
  if (inputs.tmi < 0 || inputs.tmi > 0.45) {
    patch.tmi = clamp(inputs.tmi, 0, 0.45)
  }
  if (inputs.ctoTaxMode !== "pfu" && inputs.ctoTaxMode !== "bareme") {
    patch.ctoTaxMode = "pfu"
  }
  if (inputs.goalTarget <= 0) {
    patch.goalTarget = 1
  }
  if (inputs.mcRuns < 100 || inputs.mcRuns > 10000) {
    patch.mcRuns = Math.round(clamp(inputs.mcRuns, 100, 10000))
  }
  if (inputs.retirementYears < 1 || inputs.retirementYears > 60) {
    patch.retirementYears = Math.round(clamp(inputs.retirementYears, 1, 60))
  }

  const ageAtEnd = inputs.ageNow + inputs.duration
  if (inputs.ageRetirement < inputs.ageNow) {
    patch.ageRetirement = Math.min(inputs.ageNow + inputs.duration, 100)
  } else if (ageAtEnd !== inputs.ageRetirement) {
    patch.duration = clamp(inputs.ageRetirement - inputs.ageNow, 1, 80)
  }

  return patch
}

export function sanitizeInputs(inputs: SimulationInputs): SimulationInputs {
  return {
    ...inputs,
    capitalInitial: clamp(inputs.capitalInitial, 0, 100_000_000),
    monthlyPayment: clamp(inputs.monthlyPayment, 0, 200_000),
    duration: clamp(inputs.duration, 1, 80),
    indexation: clamp(inputs.indexation, 0, 0.5),
    inflation: clamp(inputs.inflation, -0.1, 1),
    etfFees: clamp(inputs.etfFees, 0, 0.5),
    brokerageFees: clamp(inputs.brokerageFees, 0, 0.5),
    managementFees: clamp(inputs.managementFees, 0, 0.5),
    insuranceFees: clamp(inputs.insuranceFees, 0, 0.5),
    peaYearsHeld: clamp(inputs.peaYearsHeld, 0, 50),
    avYearsHeld: clamp(inputs.avYearsHeld, 0, 50),
    mcRuns: Math.round(clamp(inputs.mcRuns, 100, 10000)),
    retirementYears: Math.round(clamp(inputs.retirementYears, 1, 60)),
    goalTarget: Math.max(inputs.goalTarget, 1),
    goalAnnualReturn: clamp(inputs.goalAnnualReturn, -0.95, 10),
    returnScenario:
      inputs.returnScenario === "prudent" || inputs.returnScenario === "optimiste" ? inputs.returnScenario : "central",
    goalSync: Boolean(inputs.goalSync),
    ageNow: Math.round(clamp(inputs.ageNow, 16, 100)),
    ageRetirement: Math.round(clamp(inputs.ageRetirement, 16, 100)),
    retirementExpenses: clamp(inputs.retirementExpenses, 0, 1_000_000),
    otherPensions: clamp(inputs.otherPensions, 0, 1_000_000),
    riskTolerance:
      inputs.riskTolerance === "prudent" || inputs.riskTolerance === "audacieux" ? inputs.riskTolerance : "equilibre",
    maxDrawdownTolerance: clamp(inputs.maxDrawdownTolerance, 0.05, 0.6),
    seed: Math.abs(inputs.seed) || 1,
    tmi: clamp(inputs.tmi, 0, 0.45),
    ctoTaxMode: inputs.ctoTaxMode === "bareme" ? "bareme" : "pfu",
    taxYear: resolveTaxYear(inputs.taxYear),
    crisisStartOffset: Math.round(clamp(inputs.crisisStartOffset, 0, 10)),
    crisisIntensity: clamp(inputs.crisisIntensity, 0.05, 0.95),
  }
}
