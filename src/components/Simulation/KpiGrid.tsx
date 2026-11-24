import { Activity, Gauge, Layers, Receipt, Shield, Timer, TrendingDown, TrendingUp, Wallet } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { getHistoricalDataset } from "../../engine"
import { useLang } from "../../i18n"
import { HelpTip } from "../shared/HelpTip"
import { SectionHeader } from "../shared/SectionHeader"
import type { KPIs, SimulationInputs } from "../../types"
import type { UiMode } from "../../utils/uiMode"

interface KpiGridProps {
  kpis: KPIs | null
  inputs: SimulationInputs
  uiMode?: UiMode
}

const GOLD = "var(--color-value-gold)"
const RED = "var(--color-value-red)"

interface KpiCard {
  key: keyof KPIs
  label: string
  suffix: string
  color: string
  digits?: number
  currency?: boolean
  sub: string
  subDebutant?: string
  icon: LucideIcon
  visible?: (k: KPIs) => boolean
}

const CARDS: KpiCard[] = [
  {
    key: "xirr",
    label: "Rendement net / an",
    suffix: "%",
    color: GOLD,
    digits: 2,
    sub: "",
    subDebutant: "",
    icon: TrendingUp,
  },
  {
    key: "sharpe",
    label: "Gain par risque",
    suffix: "",
    color: GOLD,
    digits: 2,
    sub: "le gain obtenu pour chaque risque pris (Sharpe)",
    icon: Activity,
    visible: k => k.sharpe > 0,
  },
  {
    key: "capitalMultiple",
    label: "Multiplié par",
    suffix: "x",
    color: GOLD,
    sub: "capital final ÷ argent épargné",
    icon: Layers,
    visible: k => k.capitalMultiple > 0,
  },
  {
    key: "doublingTime",
    label: "Pour doubler",
    suffix: " ans",
    color: GOLD,
    sub: "années pour que votre capital double",
    icon: Timer,
    visible: k => k.doublingTime !== null,
  },
  {
    key: "realReturn",
    label: "Après inflation",
    suffix: "%",
    color: GOLD,
    digits: 2,
    sub: "",
    icon: Shield,
  },
  {
    key: "maxDrawdownPct",
    label: "Pire chute",
    suffix: "%",
    color: RED,
    sub: "la plus grosse baisse du capital en cours de route",
    icon: TrendingDown,
    visible: k => k.maxDrawdownPct > 0.05,
  },
  {
    key: "totalFees",
    label: "Frais payés",
    suffix: "",
    color: RED,
    currency: true,
    sub: "tous les frais cumulés sur la durée",
    icon: Receipt,
    visible: k => k.totalFees > 0,
  },
  {
    key: "powerPurchaseRatio",
    label: "Pouvoir d'achat conservé",
    suffix: "%",
    color: GOLD,
    sub: "part de la valeur du capital restant après inflation",
    icon: Wallet,
    visible: k => k.powerPurchaseRatio > 0 && k.powerPurchaseRatio < 100,
  },
]

export function KpiGrid({ kpis, inputs, uiMode = "debutant" }: KpiGridProps) {
  const { tr, lang, fmtCurrency, fmtDecimal } = useLang()
  if (!kpis) return null

  const historical = getHistoricalDataset(inputs.historicalIndex)
  const scenarioRate =
    inputs.returnScenario === "prudent"
      ? historical.netReturn
      : inputs.returnScenario === "optimiste"
        ? historical.avgReturn
        : historical.compoundedReturn
  const scenarioLabel = { prudent: "Prudent", central: "Central", optimiste: "Optimiste" }[inputs.returnScenario]
  const fmt = (r: number): string => {
    const s = (r * 100).toFixed(2)
    const local = lang === "en" ? s : s.replace(".", ",")
    return local.replace(/0+$/, "").replace(/[.,]$/, "")
  }
  const xirrRatio = kpis.xirr / 100
  const realRatio = kpis.realReturn / 100
  const inflationPct =
    Number.isFinite(realRatio) && realRatio > -1 && Number.isFinite(xirrRatio) && xirrRatio > -1
      ? Number((((1 + xirrRatio) / (1 + realRatio) - 1) * 100).toFixed(2))
      : inputs.inflation * 100
  const eqPct =
    Number.isFinite(inflationPct) && inflationPct > -100
      ? Math.round(((1 + xirrRatio) / (1 + inflationPct / 100) - 1) * 10000) / 100
      : kpis.realReturn
  const inflationStr = fmtDecimal(inflationPct, 2)
  const dynamicSubs: Partial<Record<keyof KPIs, { sub: string; subDebutant: string }>> = {
    xirr: {
      sub: tr("XIRR de VOTRE projection : net de tous vos frais, avant impôts et inflation"),
      subDebutant: tr("rendement annuel moyen de votre épargne, après tous vos frais, avant impôts et inflation"),
    },
    realReturn: {
      sub: tr("net de frais et d'inflation : (1 + {a} %) ÷ (1 + {b} %) − 1 = {c} %", {
        a: fmt(xirrRatio),
        b: inflationStr,
        c: fmt(eqPct / 100),
      }),
      subDebutant: tr(
        "votre rendement après frais ET inflation : (1 + {a} %) ÷ (1 + {b} %) − 1 = {c} % — le pouvoir d'achat de votre épargne",
        { a: fmt(xirrRatio), b: inflationStr, c: fmt(eqPct / 100) },
      ),
    },
  }

  const cards = CARDS.filter(card => !card.visible || card.visible(kpis))

  return (
    <div className="animate-fade-in min-w-0">
      {/* v6 : rétrogradé au niveau « card » — le héro est désormais LE niveau
          « page » de l'onglet, « Statistiques clés » ne doit pas lui faire
          concurrence en pleine page (revue adverse). */}
      <SectionHeader title={tr("Statistiques clés")} icon={Gauge} level="card" as="h3" />
      {/* Chaîne de rendement (audit v6.6) : le lien visible entre les trois
          taux — brut appliqué → net de frais → réel. C'est la réponse en une
          ligne à « pourquoi 8,22 %/an devient 8,0 % puis 5,7 % ? ». */}
      <p className="text-[10px] text-text-muted leading-snug mt-1.5 mb-3">
        {tr("Taux appliqué :")}{" "}
        <strong className="text-text mono">
          {fmt(scenarioRate)}
          {tr(" %/an brut")}
        </strong>{" "}
        {tr("(scénario")} {tr(scenarioLabel)}) →{" "}
        <strong className="text-text mono">
          {fmt(xirrRatio)}
          {tr(" % net de frais")}
        </strong>{" "}
        →{" "}
        <strong className="text-text mono">
          {fmt(realRatio)}
          {tr(" % après inflation")}
        </strong>
      </p>
      {/* Grille 2×3 par défaut (6 cartes) : aucune case vide, contrairement à
          l'ancien auto-fit qui laissait un trou de 2 cartes sur les écrans
          larges. Les cartes sont plus hautes → le bloc remplit mieux la
          colonne à côté du panneau fiscal. */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {cards.map(kpi => {
          const val = kpis[kpi.key]
          const dyn = dynamicSubs[kpi.key]
          const display = kpi.currency
            ? fmtCurrency(val as number)
            : `${fmtDecimal(val as number, kpi.digits ?? 1)}${tr(kpi.suffix)}`
          const Icon = kpi.icon
          return (
            <div
              key={kpi.key}
              className="card-subtle rounded-2xl p-3 sm:p-4 card-interactive flex flex-col min-w-0 min-h-0 sm:min-h-[132px]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-text-muted leading-snug min-w-0">
                  {tr(kpi.label)}
                  {/* XIRR : terme technique masqué en mode Débutant (audit) ;
                      le sous-titre devient la source principale. */}
                  {kpi.key === "xirr" && uiMode === "avance" && (
                    <HelpTip
                      text={tr(
                        "XIRR : le rendement annuel réellement obtenu par VOTRE projection, versements étalés dans le temps inclus, après tous vos frais et avant inflation.",
                      )}
                      className="ml-1 align-[-1px]"
                    />
                  )}
                </div>
                <span
                  className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: `color-mix(in srgb, ${kpi.color} 12%, transparent)`, color: kpi.color }}
                >
                  <Icon size={12} aria-hidden />
                </span>
              </div>
              <div
                className="mono text-base sm:text-lg font-bold mt-1.5 sm:mt-2 leading-tight"
                style={{ color: kpi.color }}
              >
                {display}
              </div>
              {/* Mobile (v6.23) : libellé + valeur suffisent — les explications
                  restent sur ordinateur, où la place ne manque pas. */}
              <div className="hidden sm:block text-[10px] text-text-muted mt-auto pt-2 leading-snug">
                {dyn
                  ? uiMode === "debutant"
                    ? dyn.subDebutant
                    : dyn.sub
                  : uiMode === "debutant" && "subDebutant" in kpi
                    ? tr((kpi as KpiCard & { subDebutant: string }).subDebutant)
                    : tr(kpi.sub)}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
