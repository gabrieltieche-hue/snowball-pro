export type EnvelopeType = "cto" | "pea" | "av" | "per" | "none"
export type ScenarioId = "A" | "B"
export type HistoricalIndex = "msci-world" | "sp500" | "nasdaq" | "cac40" | "bitcoin" | "gold"
export type WithdrawalModel = "rule-4" | "ultra-safe" | "optimistic" | "custom"
export type InflationMode = "custom" | "historical" | "dynamic"
export type GoalDifficulty = "easy" | "moderate" | "ambitious" | "impossible"
export type CtoTaxMode = "pfu" | "bareme"
export type ReturnScenario = "prudent" | "central" | "optimiste"
export type RiskTolerance = "prudent" | "equilibre" | "audacieux"

export interface TaxBreakdownOptions {
  tmi?: number
  ctoTaxMode?: CtoTaxMode
  taxYear?: number
  noNotes?: boolean
  lang?: "fr" | "en"
}

export interface YearRow {
  year: number
  month: number
  date: string
  nominal: number
  real: number
  investedNom: number
  investedReal: number
  interestsNom: number
  interestsReal: number
  grossGains: number
  netGains: number
  tax: number
  socialCharges: number
  incomeTax: number
  taxNet: number
  fees: number
  feesLost: number
  annualContribution: number
  yearlyReturn: number
  netYield: number
  drawdownPct: number
}

export interface ConfidenceInterval {
  low: number
  high: number
}

export interface TerminalBin {
  index: number
  low: number
  high: number
  value: number
  count: number
}

export interface MonteCarloResult {
  years: number[]
  p5: number[]
  p10: number[]
  p25: number[]
  p50: number[]
  p75: number[]
  p90: number[]
  p95: number[]
  p10r: number[]
  p50r: number[]
  p90r: number[]
  successRateReal: number
  successRate: number
  mean: number
  terminalDistribution: TerminalBin[]
  successRateCI: ConfidenceInterval
  bestCase: number
  worstCase: number
  goalTarget: number
  runs: number
}

export interface DecumulationResult {
  years: number[]
  p10: number[]
  p50: number[]
  p90: number[]
  withdrawals: number[]
  withdrawalsNet: number[]
  withdrawalsNetReal: number[]
  totalTaxPaid: number
  totalFeesPaid: number
  netInitialWithdrawal: number
  ruinProbability: number
  survivalProbability: number
  survivalRateCI: ConfidenceInterval
  mean: number
  terminalDistribution: TerminalBin[]
  ruinYearMedian: number | null
  initialWithdrawal: number
  runs: number
  capital: number[]
  success: boolean
  withdrawal: number[]
}

export interface KPIs {
  cagr: number
  xirr: number
  sharpe: number
  maxDrawdown: number
  maxDrawdownPct: number
  capitalMultiple: number
  doublingTime: number | null
  contributionPct: number
  gainsPct: number
  realReturn: number
  feeImpactPct: number
  totalFees: number
  totalTax: number
  netCapital: number
  powerPurchaseRatio: number
}

export interface Milestone {
  id: string
  year: number
  value: number
  label: string
  reached: boolean
}

export interface GoalResult {
  pmtPerMonth: number | null
  requiredRate: number | null
  requiredYears: number | null
  totalInvested: number | null
  totalGains: number | null
  achievable: boolean
  difficulty: GoalDifficulty
}

export interface ScenarioComparison {
  diffAbsolute: number
  diffPercent: number
  betterScenario: ScenarioId | "equal"
  finalA: number
  finalB: number
}

export interface TaxBreakdown {
  grossGains: number
  taxableGains: number
  taxableContributions: number
  contributionsTax: number
  socialCharges: number
  incomeTax: number
  flatTax: number
  netGains: number
  totalTax: number
  effectiveRate: number
  notes: string[]
}

export interface SimulationInputs {
  capitalInitial: number
  monthlyPayment: number
  duration: number
  indexation: number
  inflation: number
  inflationMode: InflationMode
  envelope: EnvelopeType
  taxCouple: boolean
  peaYearsHeld: number
  avYearsHeld: number
  historicalIndex: HistoricalIndex
  etfFees: number
  brokerageFees: number
  insuranceFees: number
  managementFees: number
  showReal: boolean
  withdrawalModel: WithdrawalModel
  withdrawalRate: number
  withdrawalFixed: number
  withdrawalInflation: boolean
  retirementYears: number
  goalTarget: number
  goalDuration: number
  goalCapital: number
  goalPayment: number
  goalAnnualReturn: number
  mcRuns: number
  seed: number
  tmi: number
  ctoTaxMode: CtoTaxMode
  returnScenario: ReturnScenario
  goalSync: boolean
  ageNow: number
  ageRetirement: number
  retirementExpenses: number
  otherPensions: number
  riskTolerance: RiskTolerance
  maxDrawdownTolerance: number
  taxYear?: number
  parameterUncertainty: boolean
  extendedHistory: boolean
  stochasticInflation: boolean
  dynamicGuardrails: boolean
  crisisScenario: boolean
  crisisStartOffset: number
  crisisIntensity: number
}

export interface HistoricalDataset {
  id: HistoricalIndex
  name: string
  avgReturn: number
  compoundedReturn: number
  netReturn: number
  volatility: number
  years: { year: number; return: number; inflation: number }[]
}

export interface HistoricalPool {
  returns: number[]
  avgReturn: number
  volatility: number
  startYear: number
  label: string
}

export interface EnvelopeConfig {
  id: EnvelopeType
  name: string
  shortLabel: string
  desc: string
  color: string
  cap?: number
}

export interface SavedSnapshot {
  id: string
  name: string
  createdAt: string
  inputs: SimulationInputs
  finalCapital: number
}

export interface StressTestScenario {
  id: string
  startYear: number
  label: string
  desc: string
  color: string
}

export interface StressTestResult {
  scenario: StressTestScenario
  finalCapital: number
  survived: boolean
  ruinYear: number | null
  minCapital: number
  worstDrawdown: number
  totalWithdrawn: number
  yearsPath: number[]
  windowReturns: { year: number; return: number }[]
}
