import { useEffect, useRef } from "react"

export function useChartA11y(label: string) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = ref.current
    if (!host) return
    const fix = () => {
      const wrapper = host.querySelector<HTMLElement>("[role='application']")
      if (wrapper && wrapper.getAttribute("role") !== "img") {
        wrapper.setAttribute("role", "img")
        wrapper.setAttribute("aria-label", label)
        wrapper.setAttribute("tabindex", "-1")
      }
    }
    fix()
    const observer = new MutationObserver(fix)
    observer.observe(host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["role"],
    })
    return () => observer.disconnect()
  }, [label])

  return ref
}
