import { useLang } from "../../i18n"

interface DualAmountProps {
  nominal: number
  real: number
  showReal: boolean
  color?: string
  endYear?: string
  prefix?: string
  hideSecondaryLabel?: boolean
  primaryLabelInline?: boolean
  size?: "md" | "lg"
  className?: string
}

export function DualAmount({
  nominal,
  real,
  showReal,
  color = "var(--color-text)",
  endYear,
  prefix = "",
  hideSecondaryLabel = false,
  primaryLabelInline = false,
  size = "md",
  className,
}: DualAmountProps) {
  const { tr, fmtCurrency } = useLang()
  const accountLabel = endYear ? tr("sur le compte en {year}", { year: endYear }) : tr("sur le compte")
  const todayLabel = tr("en euros d'aujourd'hui")
  const primary = showReal ? real : nominal
  const secondary = showReal ? nominal : real
  const primaryLabel = showReal ? todayLabel : accountLabel
  const secondaryLabel = showReal ? accountLabel : todayLabel
  const primarySize = size === "lg" ? "text-lg sm:text-xl" : "text-sm sm:text-base"

  return (
    <div
      className={className}
      aria-label={`${prefix}${fmtCurrency(primary)} ${primaryLabel}, ${prefix}${fmtCurrency(secondary)} ${secondaryLabel}`}
    >
      {primaryLabelInline ? (
        <div className="flex items-baseline gap-x-1.5 flex-wrap min-w-0">
          <span
            className={`mono ${primarySize} font-bold truncate min-w-0`}
            style={{ color }}
            title={`${prefix}${fmtCurrency(primary)}`}
          >
            {prefix}
            {fmtCurrency(primary)}
          </span>
          <span className="text-[10px] text-text-dim"> {primaryLabel}</span>
        </div>
      ) : (
        <div
          className={`mono ${primarySize} font-bold truncate`}
          style={{ color }}
          title={`${prefix}${fmtCurrency(primary)}`}
        >
          {prefix}
          {fmtCurrency(primary)}
        </div>
      )}
      <div
        className="flex items-baseline gap-x-1 flex-wrap mt-0.5"
        title={`${prefix}${fmtCurrency(secondary)} ${secondaryLabel}`}
      >
        {/* La valeur seule peut tronquer (colonne très étroite) mais le
            libellé passe à la ligne au lieu d'être coupé : l'échelle reste
            toujours lisible (retour utilisateur). */}
        <span className="text-[10px] text-text-dim truncate min-w-0">
          {prefix}
          {fmtCurrency(secondary)}
        </span>
        {!hideSecondaryLabel && <span className="text-[10px] text-text-dim opacity-80"> {secondaryLabel}</span>}
      </div>
    </div>
  )
}
