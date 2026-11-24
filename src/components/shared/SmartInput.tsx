import { useState, useEffect, useRef } from "react"
import { AlertTriangle } from "lucide-react"
import { parseCurrencyInput } from "../../engine"
import { useLang } from "../../i18n"
import { cn } from "../../utils/cn"

interface SmartInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  allowNegative?: boolean
}

export function SmartInput({ value, onChange, className, min, max, allowNegative = false, ...props }: SmartInputProps) {
  const { tr, locale } = useLang()
  const [text, setText] = useState(() => value.toLocaleString(locale))
  const [error, setError] = useState<string | null>(null)
  const ref = useRef<HTMLInputElement>(null)
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setText(value.toLocaleString(locale))
  }, [value, locale])

  useEffect(() => {
    if (!error) return
    if (errorTimer.current) clearTimeout(errorTimer.current)
    errorTimer.current = setTimeout(() => setError(null), 3000)
    return () => {
      if (errorTimer.current) clearTimeout(errorTimer.current)
    }
  }, [error])

  const handleBlur = () => {
    const trimmed = text.trim()
    if (trimmed === "") {
      setText(value.toLocaleString(locale))
      setError(null)
      return
    }
    const parsed = parseCurrencyInput(trimmed)
    if (!Number.isFinite(parsed)) {
      setText(value.toLocaleString(locale))
      setError(tr("Valeur invalide"))
      return
    }
    if (!allowNegative && parsed < 0) {
      setText(value.toLocaleString(locale))
      setError(tr("Valeur négative non acceptée"))
      return
    }
    if (max !== undefined && parsed > max) {
      onChange(max)
      setText(max.toLocaleString(locale))
      setError(tr("Limité au maximum ({max})", { max: max.toLocaleString(locale) }))
      return
    }
    if (min !== undefined && parsed < min) {
      onChange(min)
      setText(min.toLocaleString(locale))
      setError(tr("Limité au minimum ({min})", { min: min.toLocaleString(locale) }))
      return
    }
    onChange(parsed)
    setError(null)
  }

  return (
    <div className="relative">
      <input
        ref={ref}
        type="text"
        inputMode="decimal"
        value={text}
        aria-invalid={error ? true : undefined}
        onChange={e => setText(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={e => {
          if (e.key === "Enter") {
            e.currentTarget.blur()
            return
          }
          if (!allowNegative && (e.key === "-" || e.key === "+")) e.preventDefault()
          if (e.key === "e" || e.key === "E") e.preventDefault()
        }}
        className={cn(
          "mono text-right text-base sm:text-xs font-bold bg-glass border rounded-lg px-2.5 py-1.5 outline-none transition-colors min-w-0",
          error ? "border-danger/70 ring-1 ring-danger/40" : "border-border focus:border-primary/50",
          className,
        )}
        {...props}
      />
      {error && (
        <span
          role="alert"
          className="absolute right-0 top-full mt-1 z-50 whitespace-nowrap text-[10px] font-bold text-danger bg-glass-strong border border-danger/40 rounded-lg px-2 py-1 shadow-premium animate-fade-in"
        >
          <AlertTriangle size={11} className="shrink-0" aria-hidden /> {error}
        </span>
      )}
    </div>
  )
}
