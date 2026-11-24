import { motion } from "framer-motion"
import { Sparkles } from "lucide-react"
import { deflationFactor, getHistoricalDataset } from "../../engine"
import { useLang } from "../../i18n"
import { SectionHeader } from "../shared/SectionHeader"
import type { SimulationInputs, YearRow, KPIs } from "../../types"
import type { UiMode } from "../../utils/uiMode"

interface AIInsightCardProps {
  rows: YearRow[]
  inputs: SimulationInputs
  kpis: KPIs | null
  uiMode?: UiMode
}

export function AIInsightCard({ rows, inputs, kpis, uiMode = "debutant" }: AIInsightCardProps) {
  const { tr, fmtCurrency, fmtDecimal } = useLang()
  const lastRow = rows[rows.length - 1]
  if (!lastRow || !kpis) return null

  const insights: string[] = []
  const interests = inputs.showReal ? lastRow.interestsNom * deflationFactor(lastRow) : lastRow.interestsNom
  if (lastRow.interestsNom > lastRow.investedNom) {
    insights.push(
      tr(
        "Votre argent a rapporté plus que ce que vous avez mis de côté : {amount} proviennent de la croissance de la bourse.",
        {
          amount: fmtCurrency(interests),
        },
      ),
    )
  }
  if (kpis.gainsPct > 50) {
    insights.push(
      tr("{pct}% de votre capital provient de la croissance de la bourse, pas de votre épargne.", {
        pct: kpis.gainsPct.toFixed(0),
      }),
    )
  }
  const effectiveReturn = kpis.xirr > 0 ? kpis.xirr : kpis.cagr
  const historical = getHistoricalDataset(inputs.historicalIndex)
  const scenarioRate =
    (inputs.returnScenario === "prudent"
      ? historical.netReturn
      : inputs.returnScenario === "optimiste"
        ? historical.avgReturn
        : historical.compoundedReturn) * 100
  const scenarioLabel = { prudent: "Prudent", central: "Central", optimiste: "Optimiste" }[inputs.returnScenario]
  const gap = Math.abs(effectiveReturn - scenarioRate)
  const fmt2 = (r: number): string => fmtDecimal(r, 2)
  const returnLabel = tr(
    uiMode === "avance"
      ? "(XIRR après frais, avant inflation, versements inclus)"
      : "(après frais, avant inflation, versements inclus)",
  )
  const scenarioName = tr(scenarioLabel)
  if (gap > 0.5) {
    insights.push(
      effectiveReturn > scenarioRate
        ? tr("Votre rendement annuel de {r}% {label} dépasse le taux brut appliqué de {s}%/an (scénario {name}).", {
            r: fmt2(effectiveReturn),
            label: returnLabel,
            s: fmt2(scenarioRate),
            name: scenarioName,
          })
        : tr("Votre rendement annuel de {r}% {label} reste sous le taux brut appliqué de {s}%/an (scénario {name}).", {
            r: fmt2(effectiveReturn),
            label: returnLabel,
            s: fmt2(scenarioRate),
            name: scenarioName,
          }),
    )
  } else if (effectiveReturn > 0) {
    insights.push(
      tr("Votre rendement annuel de {r}% {label} est proche du taux brut appliqué de {s}%/an (scénario {name}).", {
        r: fmt2(effectiveReturn),
        label: returnLabel,
        s: fmt2(scenarioRate),
        name: scenarioName,
      }),
    )
  }
  if (insights.length === 0) {
    insights.push(
      tr(
        "Épargnez plus ou prolongez la durée : avec le temps, la bourse fait travailler votre argent (intérêts composés).",
      ),
    )
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-gold rounded-2xl p-5">
      <SectionHeader title={tr("Analyse & conseils")} icon={Sparkles} level="card" />
      {insights.map((text, i) => (
        <p key={i} className="text-xs text-text-muted leading-relaxed mb-1 flex items-start gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-[5px]" aria-hidden />
          <span>{text}</span>
        </p>
      ))}
      <p className="text-[10px] text-text-dim mt-3 italic">
        {tr("Projections hypothétiques. Les performances passées ne préjugent pas des résultats futurs.")}
      </p>
    </motion.div>
  )
}
