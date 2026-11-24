import { sampleNormal } from "./math"

export interface RegimeParams {
  mu: number
  sigma: number
}

export function effectiveSampleSize(seriesLength: number, blockLength: number): number {
  return Math.max(2, Math.floor(seriesLength / blockLength))
}

export function sampleRegime(avgReturn: number, volatility: number, nObs: number, rng: () => number): RegimeParams {
  const sigmaHat = Math.max(volatility, 0.01)
  const n = Math.max(2, nObs)
  const se = sigmaHat / Math.sqrt(n)
  const sigma = sigmaHat * Math.exp(sampleNormal(0, 1 / Math.sqrt(2 * (n - 1)), rng))
  const mu = avgReturn + sampleNormal(0, se, rng)
  return {
    mu: Math.max(-0.2, Math.min(0.45, mu)),
    sigma: Math.max(sigmaHat * 0.6, Math.min(sigmaHat * 2.2, sigma)),
  }
}

export function applyRegime(returns: number[], regime: RegimeParams, avgReturn: number, volatility: number): number[] {
  const sigmaHat = Math.max(volatility, 1e-6)
  const scale = regime.sigma / sigmaHat
  return returns.map(r => {
    const shifted = regime.mu + scale * (r - avgReturn)
    return Math.max(-0.95, Math.min(3, shifted))
  })
}
