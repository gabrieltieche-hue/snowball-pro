import type { ElementType, ReactNode } from "react"
import { cn } from "../../utils/cn"

interface SectionHeaderProps {
  title?: ReactNode
  children?: ReactNode
  icon?: ElementType
  level?: "page" | "card" | "label"
  as?: "h2" | "h3" | "span" | "div"
  sub?: ReactNode
  trailing?: ReactNode
  iconClassName?: string
  nowrap?: boolean
  bare?: boolean
  className?: string
}

export function SectionHeader({
  title,
  children,
  icon: Icon,
  level = "card",
  as: Tag = "h3",
  sub,
  trailing,
  iconClassName,
  nowrap = false,
  bare = false,
  className,
}: SectionHeaderProps) {
  if (level === "label") {
    return (
      <div
        className={cn(
          "flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em] text-text-muted mb-3",
          className,
        )}
      >
        <span className="w-1 h-3 rounded-full bg-primary shrink-0" aria-hidden />
        {children ?? title}
      </div>
    )
  }

  const titleSize = level === "page" ? "text-[15px] sm:text-[17px]" : "text-[13px] sm:text-sm"
  const iconSize = level === "page" ? 18 : 16

  if (bare) {
    return (
      <span className={cn("flex items-center gap-3", className)}>
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="w-1 h-5 rounded-full bg-primary shrink-0" aria-hidden />
            {Icon && <Icon size={iconSize} className={cn("shrink-0", iconClassName ?? "text-primary")} aria-hidden />}
            <span
              className={cn(
                "font-extrabold uppercase tracking-[0.08em] text-text leading-none",
                titleSize,
                nowrap && "whitespace-nowrap",
              )}
            >
              {title}
            </span>
          </span>
          {sub && (
            <span className="block text-[10px] font-medium uppercase tracking-wide text-text-muted mt-1.5 ml-7 truncate">
              {sub}
            </span>
          )}
        </span>
        {trailing}
      </span>
    )
  }

  return (
    <div className={cn("flex items-start justify-between gap-3 flex-wrap mb-4", className)}>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="w-1 h-5 rounded-full bg-primary shrink-0" aria-hidden />
          {Icon && <Icon size={iconSize} className={cn("shrink-0", iconClassName ?? "text-primary")} aria-hidden />}
          <Tag
            className={cn(
              "font-extrabold uppercase tracking-[0.08em] text-text leading-none",
              titleSize,
              nowrap && "whitespace-nowrap",
            )}
          >
            {title}
          </Tag>
        </div>
        {sub && (
          <p
            className="text-[10px] font-medium uppercase tracking-wide text-text-muted mt-1.5 ml-7 truncate"
            title={typeof sub === "string" ? sub : undefined}
          >
            {sub}
          </p>
        )}
      </div>
      {trailing}
    </div>
  )
}
