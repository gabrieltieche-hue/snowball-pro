import type { ScenarioId, SimulationInputs } from "../types"

export interface ScenarioState {
  A: SimulationInputs
  B: SimulationInputs | null
}

export interface ScenarioPatchResult {
  state: ScenarioState
  target: ScenarioId
}

export function resolveScenarioTarget(comparing: boolean, explicit: ScenarioId | null): ScenarioId {
  if (explicit) return explicit
  return comparing ? "B" : "A"
}

export function applyScenarioPatch(
  state: ScenarioState,
  patch: Partial<SimulationInputs>,
  comparing: boolean,
  explicit: ScenarioId | null = null,
): ScenarioPatchResult {
  const target = resolveScenarioTarget(comparing, explicit)
  if (target === "B") {
    const base = state.B ?? state.A
    return { state: { A: state.A, B: { ...base, ...patch } }, target }
  }
  return { state: { A: { ...state.A, ...patch }, B: state.B }, target }
}

export function enterComparison(state: ScenarioState): ScenarioState {
  return {
    A: { ...state.A },
    B: { ...state.A },
  }
}

export function exitComparison(state: ScenarioState): ScenarioState {
  return { A: state.A, B: state.B }
}
