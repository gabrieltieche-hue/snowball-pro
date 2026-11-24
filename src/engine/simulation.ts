import type { SimulationInputs, YearRow } from "../types"
import { monthlyRate } from "./math"
import { roundCent, clamp, computeTaxBreakdown } from "./taxes"
import { getHistoricalDataset, INFLATION_SERIES } from "./historical"
import { sanitizeInputs } from "./validation"

const dateCache = new Map<string, string>()

function returnForYear(inputs: SimulationInputs, _yearIndex: number): number {
  const dataset = getHistoricalDataset(inputs.historicalIndex)
  if (inputs.returnScenario === "prudent") return dataset.netReturn
  if (inputs.returnScenario === "optimiste") return dataset.avgReturn
  return dataset.compoundedReturn
}

function overrideReturnForYear(returns: number[], yearIndex: number, fallback: number): number {
  if (!returns.length) return fallback
  return returns[yearIndex % returns.length] ?? fallback
}

function annualInflationForYear(inputs: SimulationInputs, yearIndex: number): number {
  if (inputs.inflationMode === "historical")
    return INFLATION_SERIES[yearIndex % INFLATION_SERIES.length] ?? inputs.inflation
  if (inputs.inflationMode === "dynamic") {
    const cycle = Math.sin((yearIndex / 7) * Math.PI * 2) * 0.006
    return clamp(inputs.inflation + cycle, -0.01, 0.12)
  }
  return inputs.inflation
}

function taxYearsHeld(inputs: SimulationInputs, projectionYear: number): number {
  if (inputs.envelope === "pea") return inputs.peaYearsHeld
  if (inputs.envelope === "av") return inputs.avYearsHeld + projectionYear
  return projectionYear
}

export function runSimulation(rawInputs: SimulationInputs, annualReturnsOverride?: number[]): YearRow[] {
  const inputs = sanitizeInputs(rawInputs)
  const hasOverride = Boolean(annualReturnsOverride?.length)
  const totalMonths = Math.max(0, Math.round(inputs.duration * 12))
  const rows: YearRow[] = []
  const startYear = new Date().getFullYear()
  const peaCap = inputs.envelope === "pea" ? (inputs.taxCouple ? 300_000 : 150_000) : Infinity

  let capital = roundCent(Math.max(0, inputs.capitalInitial))
  let investedNom = roundCent(Math.max(0, inputs.capitalInitial))
  let monthlyPayment = roundCent(Math.max(0, inputs.monthlyPayment))
  let inflationIndex = 1
  let feesLost = 0
  let annualFees = 0
  let annualContribution = 0
  let peak = Math.max(capital, 0.01)
  let previousCapitalExContribution = capital
  let previousTaxNetExContribution = capital

  const pushRow = (month: number) => {
    const year = Math.round(month / 12)
    const dateKey = `${startYear}-${month}`
    let date = dateCache.get(dateKey)
    if (date === undefined) {
      date = new Date(startYear, Math.max(0, month - 1), 1).toLocaleDateString("fr-FR", {
        month: "short",
        year: "numeric",
      })
      dateCache.set(dateKey, date)
    }
    const grossGains = Math.max(0, capital - investedNom)
    const tax = computeTaxBreakdown(
      grossGains,
      inputs.envelope,
      taxYearsHeld(inputs, year),
      inputs.taxCouple,
      investedNom,
      { tmi: inputs.tmi, ctoTaxMode: inputs.ctoTaxMode, taxYear: inputs.taxYear },
    )
    const exitTax = Math.max(0, tax.totalTax)
    const taxNet = Math.max(0, capital - exitTax)
    peak = Math.max(peak, capital)
    const drawdownPct = peak > 0 ? (capital - peak) / peak : 0
    const yearlyReturn =
      month === 0 || previousCapitalExContribution <= 0
        ? 0
        : Math.max(-1, (capital - annualContribution) / previousCapitalExContribution - 1)
    const netYield =
      month === 0 || previousTaxNetExContribution <= 0
        ? 0
        : Math.max(-1, (taxNet - annualContribution) / previousTaxNetExContribution - 1)
    rows.push({
      year,
      month,
      date,
      nominal: roundCent(capital),
      real: roundCent(capital / inflationIndex),
      investedNom: roundCent(investedNom),
      interestsNom: roundCent(Math.max(0, capital - investedNom)),
      grossGains: roundCent(grossGains),
      netGains: tax.netGains,
      tax: tax.totalTax,
      socialCharges: tax.socialCharges,
      incomeTax: tax.incomeTax,
      taxNet: roundCent(taxNet),
      fees: roundCent(annualFees),
      feesLost: roundCent(feesLost),
      annualContribution: roundCent(annualContribution),
      yearlyReturn: roundCent(yearlyReturn * 100) / 100,
      netYield: roundCent(netYield * 100) / 100,
      drawdownPct: roundCent(drawdownPct * 10000) / 100,
      investedReal: roundCent(investedNom / inflationIndex),
      interestsReal: roundCent(Math.max(0, capital / inflationIndex - investedNom / inflationIndex)),
    })
    previousCapitalExContribution = capital
    previousTaxNetExContribution = taxNet
    annualFees = 0
    annualContribution = 0
  }

  pushRow(0)

  for (let month = 1; month <= totalMonths; month += 1) {
    const yearIndex = Math.floor((month - 1) / 12)
    const monthInYear = (month - 1) % 12
    if (monthInYear === 0 && month > 1) {
      monthlyPayment = roundCent(monthlyPayment * (1 + inputs.indexation))
    }

    const annualReturn = hasOverride
      ? overrideReturnForYear(annualReturnsOverride ?? [], yearIndex, returnForYear(inputs, yearIndex))
      : returnForYear(inputs, yearIndex)
    const baseMarketReturn = monthlyRate(annualReturn)
    capital = roundCent(Math.max(0, capital * (1 + baseMarketReturn)))

    const aumFeeRate = monthlyRate(
      Math.max(0, inputs.etfFees + inputs.managementFees + (inputs.envelope === "av" ? inputs.insuranceFees : 0)),
    )
    const aumFee = roundCent(Math.max(0, capital * aumFeeRate))
    capital = roundCent(Math.max(0, capital - aumFee))
    feesLost = roundCent(feesLost + aumFee)
    annualFees = roundCent(annualFees + aumFee)

    const allowedPayment = Math.max(0, Math.min(monthlyPayment, peaCap - investedNom))
    const brokerFee = roundCent(allowedPayment * Math.max(0, inputs.brokerageFees))
    const perTaxSaving = inputs.envelope === "per" ? roundCent(allowedPayment * inputs.tmi) : 0
    capital = roundCent(Math.max(0, capital + allowedPayment + perTaxSaving - brokerFee))
    investedNom = roundCent(investedNom + allowedPayment)
    annualContribution = roundCent(annualContribution + allowedPayment)
    feesLost = roundCent(feesLost + brokerFee)
    annualFees = roundCent(annualFees + brokerFee)

    const annualInflation = annualInflationForYear(inputs, yearIndex)
    inflationIndex *= 1 + monthlyRate(annualInflation)

    if (month % 12 === 0) pushRow(month)
  }

  return rows
}
