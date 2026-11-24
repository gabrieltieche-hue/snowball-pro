import type { SimulationInputs, DecumulationResult, StressTestResult, StressTestScenario } from "../types"
import { mulberry32 } from "./rng"
import { monthlyRate, percentile, average, buildTerminalHistogram, wilsonScoreCI, calcMaxDrawdown } from "./math"
import { roundCent, clamp, computeTaxBreakdown } from "./taxes"
import { sampleHistoricalReturns } from "./montecarlo"
import {
  getHistoricalPool,
  sampleBlocks,
  BLOCK_LENGTH,
  FRENCH_INFLATION_1970_2025,
  MSCI_WORLD_AVG_RETURN,
} from "./historical"
import { applyRegime, effectiveSampleSize, sampleRegime } from "./reliability"

const DECUM_CHUNK_SIZE = 150

export function baseMonthlyWithdrawal(inputs: SimulationInputs, startingCapital: number): number {
  if (inputs.withdrawalModel === "rule-4") return (startingCapital * 0.04) / 12
  if (inputs.withdrawalModel === "ultra-safe") return (startingCapital * 0.025) / 12
  if (inputs.withdrawalModel === "optimistic") return (startingCapital * 0.055) / 12
  return Math.max(0, inputs.withdrawalFixed)
}

interface DecumAccumulator {
  paths: number[][]
  ruinYears: number[]
  withdrawalByYear: number[]
  withdrawalNetByYear: number[]
  withdrawalNetRealByYear: number[]
  totalTaxPaid: number
  totalFeesPaid: number
}

function runDecumulationPath(
  inputs: SimulationInputs,
  startingCapital: number,
  startingBasis: number,
  baseWithdrawal: number,
  years: number,
  returns: number[],
  inflations: number[] | null,
  applyGuardrails: boolean,
  applyCrisis: boolean,
): {
  capitalPath: number[]
  ruinYear: number | null
  withdrawalByYear: number[]
  withdrawalNetByYear: number[]
  withdrawalNetRealByYear: number[]
  totalTax: number
  totalFees: number
} {
  const capitalPath: number[] = [roundCent(startingCapital)]
  const withdrawalByYear: number[] = Array.from({ length: years + 1 }, () => 0)
  let basis = Math.max(0, Math.min(startingBasis, startingCapital))
  let totalTax = 0
  let totalFees = 0
  const withdrawalNetByYear: number[] = Array.from({ length: years + 1 }, () => 0)
  const withdrawalNetRealByYear: number[] = Array.from({ length: years + 1 }, () => 0)
  let inflationIndex = 1
  const aumFeeRate = monthlyRate(
    Math.max(0, inputs.etfFees + inputs.managementFees + (inputs.envelope === "av" ? inputs.insuranceFees : 0)),
  )
  let capital = startingCapital
  let monthlyWithdrawal = baseWithdrawal
  let ruinYear: number | null = null
  let lastYearReturn = 0
  let guardrailCut = false

  for (let month = 1; month <= years * 12; month += 1) {
    const yearIndex = Math.floor((month - 1) / 12)
    const monthInYear = (month - 1) % 12
    if (monthInYear === 0) {
      if (month > 1) {
        guardrailCut = applyGuardrails && (lastYearReturn ?? 0) < 0
        if (guardrailCut) monthlyWithdrawal = roundCent(monthlyWithdrawal * 0.9)
      } else {
        guardrailCut = false
      }
    }
    const annualReturn =
      applyCrisis && yearIndex === inputs.crisisStartOffset
        ? -clamp(Math.abs(inputs.crisisIntensity), 0.05, 0.95)
        : (returns[yearIndex] ?? MSCI_WORLD_AVG_RETURN)
    const marketReturn = monthlyRate(annualReturn)
    const capitalAfterReturn = roundCent(capital * (1 + marketReturn))
    const aumFee = roundCent(Math.max(0, capitalAfterReturn * aumFeeRate))
    const capitalAfterFees = roundCent(Math.max(0, capitalAfterReturn - aumFee))
    totalFees += aumFee
    const actualWithdrawal = roundCent(Math.min(monthlyWithdrawal, Math.max(0, capitalAfterFees)))
    let tax = 0
    let netWithdrawal = 0
    if (actualWithdrawal > 0) {
      const gainRatio = capitalAfterFees > 0 ? Math.max(0, (capitalAfterFees - basis) / capitalAfterFees) : 0
      const taxableGain = roundCent(actualWithdrawal * gainRatio)
      const principalPortion = roundCent(actualWithdrawal * (1 - gainRatio))
      const taxYearsHeld =
        inputs.envelope === "pea" || inputs.envelope === "av"
          ? inputs.envelope === "pea"
            ? inputs.peaYearsHeld + yearIndex
            : inputs.avYearsHeld + yearIndex
          : yearIndex
      tax = computeTaxBreakdown(
        taxableGain,
        inputs.envelope,
        taxYearsHeld,
        inputs.taxCouple,
        inputs.envelope === "per" ? principalPortion : basis,
        { tmi: inputs.tmi, ctoTaxMode: inputs.ctoTaxMode, taxYear: inputs.taxYear, noNotes: true },
      ).totalTax
      netWithdrawal = roundCent(Math.max(0, actualWithdrawal - tax))
      if (capitalAfterFees > 0 && basis > 0) {
        basis = roundCent(Math.max(0, basis - actualWithdrawal * (basis / capitalAfterFees)))
      }
    }
    totalTax += tax
    capital = roundCent(Math.max(0, capitalAfterFees - actualWithdrawal))
    const annualInflation = inflations?.[yearIndex] ?? inputs.inflation
    if (inputs.withdrawalInflation && !guardrailCut) {
      monthlyWithdrawal = roundCent(monthlyWithdrawal * (1 + monthlyRate(annualInflation)))
    }
    if (capital <= 0 && ruinYear === null) ruinYear = Math.ceil(month / 12)
    withdrawalByYear[Math.ceil(month / 12)] = roundCent(
      (withdrawalByYear[Math.ceil(month / 12)] ?? 0) + actualWithdrawal,
    )
    withdrawalNetByYear[Math.ceil(month / 12)] = roundCent(
      (withdrawalNetByYear[Math.ceil(month / 12)] ?? 0) + netWithdrawal,
    )
    if (month % 12 === 0) {
      capitalPath.push(roundCent(capital))
      inflationIndex *= 1 + annualInflation
      withdrawalNetRealByYear[yearIndex + 1] = roundCent((withdrawalNetByYear[yearIndex + 1] ?? 0) / inflationIndex)
      lastYearReturn = annualReturn
    }
  }
  return {
    capitalPath,
    ruinYear,
    withdrawalByYear,
    withdrawalNetByYear,
    withdrawalNetRealByYear,
    totalTax,
    totalFees,
  }
}

function runDecumulationRange(
  inputs: SimulationInputs,
  startingCapital: number,
  startingBasis: number,
  baseWithdrawal: number,
  years: number,
  simStart: number,
  simCount: number,
  acc: DecumAccumulator,
): void {
  const pool = getHistoricalPool(inputs.historicalIndex, inputs.extendedHistory)
  for (let sim = simStart; sim < simStart + simCount; sim += 1) {
    const rng = mulberry32(inputs.seed + 100_003 + sim * 3571)
    let historicalReturns = sampleHistoricalReturns(inputs, years, rng)
    if (inputs.parameterUncertainty) {
      const regime = sampleRegime(
        pool.avgReturn,
        pool.volatility,
        effectiveSampleSize(pool.returns.length, BLOCK_LENGTH),
        rng,
      )
      historicalReturns = applyRegime(historicalReturns, regime, pool.avgReturn, pool.volatility)
    }
    const inflations =
      inputs.withdrawalInflation && inputs.stochasticInflation
        ? sampleBlocks(FRENCH_INFLATION_1970_2025, years, rng, BLOCK_LENGTH)
        : null
    const path = runDecumulationPath(
      inputs,
      startingCapital,
      startingBasis,
      baseWithdrawal,
      years,
      historicalReturns,
      inflations,
      inputs.dynamicGuardrails,
      inputs.crisisScenario,
    )
    if (path.ruinYear !== null) acc.ruinYears.push(path.ruinYear)
    acc.paths.push(path.capitalPath)
    for (let y = 1; y <= years; y += 1) {
      acc.withdrawalByYear[y] = roundCent((acc.withdrawalByYear[y] ?? 0) + (path.withdrawalByYear[y] ?? 0))
      acc.withdrawalNetByYear[y] = roundCent((acc.withdrawalNetByYear[y] ?? 0) + (path.withdrawalNetByYear[y] ?? 0))
      acc.withdrawalNetRealByYear[y] = roundCent(
        (acc.withdrawalNetRealByYear[y] ?? 0) + (path.withdrawalNetRealByYear[y] ?? 0),
      )
    }
    acc.totalTaxPaid = roundCent(acc.totalTaxPaid + path.totalTax)
    acc.totalFeesPaid = roundCent(acc.totalFeesPaid + path.totalFees)
  }
}

function finalizeDecumulation(
  years: number,
  paths: number[][],
  ruinYears: number[],
  withdrawalByYear: number[],
  withdrawalNetByYear: number[],
  withdrawalNetRealByYear: number[],
  totalTaxPaid: number,
  totalFeesPaid: number,
  simCount: number,
  baseWithdrawal: number,
): DecumulationResult {
  const yearAxis = Array.from({ length: years + 1 }, (_, i) => i)
  const band = (pct: number) =>
    yearAxis.map((_, year) => {
      const values = paths.map(p => p[year] ?? 0).sort((a, b) => a - b)
      return roundCent(percentile(values, pct))
    })
  const ruinProbability = ruinYears.length / simCount
  const sortedRuin = [...ruinYears].sort((a, b) => a - b)
  const withdrawals = withdrawalByYear.map(v => roundCent(v / simCount))
  const terminalValues = paths.map(p => p[p.length - 1] ?? 0)
  const survived = simCount - ruinYears.length
  const withdrawalsNet = withdrawalNetByYear.map(v => roundCent(v / simCount))

  return {
    years: yearAxis,
    p10: band(0.1),
    p50: band(0.5),
    p90: band(0.9),
    withdrawals,
    withdrawalsNet,
    withdrawalsNetReal: withdrawalNetRealByYear.map(v => roundCent(v / simCount)),
    totalTaxPaid: roundCent(totalTaxPaid / simCount),
    totalFeesPaid: roundCent(totalFeesPaid / simCount),
    netInitialWithdrawal: roundCent((withdrawalsNet[1] ?? 0) / 12),
    ruinProbability: roundCent(ruinProbability * 100),
    survivalProbability: roundCent((1 - ruinProbability) * 100),
    survivalRateCI: wilsonScoreCI(survived, simCount),
    mean: roundCent(average(terminalValues)),
    terminalDistribution: buildTerminalHistogram(terminalValues),
    ruinYearMedian: sortedRuin.length ? Math.round(percentile(sortedRuin, 0.5)) : null,
    initialWithdrawal: roundCent(baseWithdrawal),
    runs: simCount,
    capital: band(0.5),
    success: 1 - ruinProbability > 0.85,
    withdrawal: withdrawals,
  }
}

export const STRESS_TEST_SCENARIOS: StressTestScenario[] = [
  {
    id: "1973",
    startYear: 1973,
    label: "Choc pétrolier 1973-74",
    desc: "−30 % puis −31 % deux années de suite, avec 9-14 % d'inflation (stagflation)",
    color: "#F87171",
  },
  {
    id: "2000",
    startYear: 2000,
    label: "Bulle internet 2000-03",
    desc: "Trois années de baisse consécutives (−6 %, −12 %, −33 %) après le pic",
    color: "#FB923C",
  },
  {
    id: "2008",
    startYear: 2008,
    label: "Crise financière 2008",
    desc: "−37 % sur un an (GFC), la pire année de l'après-guerre",
    color: "#F59E0B",
  },
]

export function runStressTest(
  inputs: SimulationInputs,
  startingCapital: number,
  scenario: StressTestScenario,
  startingBasis = startingCapital,
): StressTestResult {
  const pool = getHistoricalPool(inputs.historicalIndex, inputs.extendedHistory)
  const startIdx = Math.max(0, scenario.startYear - pool.startYear)
  const windowLen = Math.min(Math.max(1, inputs.retirementYears), Math.max(0, pool.returns.length - startIdx))
  const windowReturns = pool.returns.slice(startIdx, startIdx + windowLen)
  const inflations = windowReturns.map((_, i) => {
    const year = pool.startYear + startIdx + i
    const frIndex = year - 1970
    return frIndex >= 0 && frIndex < FRENCH_INFLATION_1970_2025.length
      ? (FRENCH_INFLATION_1970_2025[frIndex] ?? inputs.inflation)
      : inputs.inflation
  })
  const baseWithdrawal = baseMonthlyWithdrawal(inputs, startingCapital)
  const path = runDecumulationPath(
    inputs,
    startingCapital,
    startingBasis,
    baseWithdrawal,
    windowLen,
    windowReturns,
    inflations,
    inputs.dynamicGuardrails,
    false,
  )
  const { maxDrawdownPct } = calcMaxDrawdown(path.capitalPath)
  return {
    scenario,
    finalCapital: path.capitalPath[path.capitalPath.length - 1] ?? 0,
    survived: path.ruinYear === null,
    ruinYear: path.ruinYear,
    minCapital: Math.min(...path.capitalPath),
    worstDrawdown: maxDrawdownPct,
    totalWithdrawn: path.withdrawalByYear.reduce((s, v) => s + v, 0),
    yearsPath: path.capitalPath,
    windowReturns: windowReturns.map((r, i) => ({ year: pool.startYear + startIdx + i, return: r })),
  }
}

export function runDecumulation(
  inputs: SimulationInputs,
  startingCapital: number,
  runs = Math.min(inputs.mcRuns, 10_000),
  startingBasis = startingCapital,
): DecumulationResult {
  const simCount = Math.round(clamp(runs, 100, 10_000))
  const years = Math.round(clamp(inputs.retirementYears, 1, 60))
  const baseWithdrawal = baseMonthlyWithdrawal(inputs, startingCapital)
  const acc: DecumAccumulator = {
    paths: [],
    ruinYears: [],
    withdrawalByYear: Array.from({ length: years + 1 }, () => 0),
    withdrawalNetByYear: Array.from({ length: years + 1 }, () => 0),
    withdrawalNetRealByYear: Array.from({ length: years + 1 }, () => 0),
    totalTaxPaid: 0,
    totalFeesPaid: 0,
  }
  runDecumulationRange(inputs, startingCapital, startingBasis, baseWithdrawal, years, 0, simCount, acc)
  return finalizeDecumulation(
    years,
    acc.paths,
    acc.ruinYears,
    acc.withdrawalByYear,
    acc.withdrawalNetByYear,
    acc.withdrawalNetRealByYear,
    acc.totalTaxPaid,
    acc.totalFeesPaid,
    simCount,
    baseWithdrawal,
  )
}

export async function runDecumulationAsync(
  inputs: SimulationInputs,
  startingCapital: number,
  runs = Math.min(inputs.mcRuns, 10_000),
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal,
  startingBasis = startingCapital,
): Promise<DecumulationResult> {
  const simCount = Math.round(clamp(runs, 100, 10_000))
  const years = Math.round(clamp(inputs.retirementYears, 1, 60))
  const baseWithdrawal = baseMonthlyWithdrawal(inputs, startingCapital)
  const acc: DecumAccumulator = {
    paths: [],
    ruinYears: [],
    withdrawalByYear: Array.from({ length: years + 1 }, () => 0),
    withdrawalNetByYear: Array.from({ length: years + 1 }, () => 0),
    withdrawalNetRealByYear: Array.from({ length: years + 1 }, () => 0),
    totalTaxPaid: 0,
    totalFeesPaid: 0,
  }
  const breathe = () => new Promise<void>(resolve => setTimeout(resolve, 0))

  for (let sim = 0; sim < simCount; sim += DECUM_CHUNK_SIZE) {
    if (signal?.aborted) throw new DOMException("Décaissement annulé", "AbortError")
    const chunk = Math.min(DECUM_CHUNK_SIZE, simCount - sim)
    runDecumulationRange(inputs, startingCapital, startingBasis, baseWithdrawal, years, sim, chunk, acc)
    onProgress?.(Math.min(sim + chunk, simCount), simCount)
    await breathe()
  }

  return finalizeDecumulation(
    years,
    acc.paths,
    acc.ruinYears,
    acc.withdrawalByYear,
    acc.withdrawalNetByYear,
    acc.withdrawalNetRealByYear,
    acc.totalTaxPaid,
    acc.totalFeesPaid,
    simCount,
    baseWithdrawal,
  )
}
