interface LegendChipProps {
  color: string
  label: string
  dashed?: boolean
}

export function LegendChip({ color, label, dashed = false }: LegendChipProps) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-glass px-2 py-0.5 text-[10px] text-text-dim whitespace-nowrap">
      {dashed ? (
        <span className="w-3.5 h-0" style={{ borderTop: `2px dashed ${color}`, borderRadius: 1 }} aria-hidden="true" />
      ) : (
        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} aria-hidden="true" />
      )}
      {label}
    </span>
  )
}
