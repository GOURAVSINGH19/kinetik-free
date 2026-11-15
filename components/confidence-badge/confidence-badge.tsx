"use client"

import { AnimatePresence, motion } from "framer-motion"
import { Check, CircleAlert, X } from "lucide-react"
import { useId, useRef, useState } from "react"
import { cn } from "@/lib/utils"

export type ConfidenceLevel = "high" | "medium" | "low" | "checking"

export type ConfidenceCheck = {
  label: string
  status: "pass" | "warn" | "fail"
}

const LEVELS: Record<ConfidenceLevel, { label: string; bars: number; tone: string; text: string; ring: string }> = {
  high: {
    label: "High confidence",
    bars: 4,
    tone: "bg-emerald-500",
    text: "text-emerald-700 dark:text-emerald-400",
    ring: "border-emerald-500/25 bg-emerald-500/[0.07]",
  },
  medium: {
    label: "Medium confidence",
    bars: 2,
    tone: "bg-amber-500",
    text: "text-amber-700 dark:text-amber-400",
    ring: "border-amber-500/25 bg-amber-500/[0.07]",
  },
  low: {
    label: "May be inaccurate",
    bars: 1,
    tone: "bg-rose-500",
    text: "text-rose-700 dark:text-rose-400",
    ring: "border-rose-500/25 bg-rose-500/[0.07]",
  },
  checking: {
    label: "Checking facts…",
    bars: 0,
    tone: "bg-ui-caption",
    text: "text-ui-caption",
    ring: "border-ui-border bg-ui-subtle",
  },
}

/** Score 0–1 → level. 0.75 and up is high, 0.45 and up is medium, the rest is low. */
export const levelFromScore = (score: number): Exclude<ConfidenceLevel, "checking"> =>
  score >= 0.75 ? "high" : score >= 0.45 ? "medium" : "low"

/** Four bars like a signal meter. While checking, they pulse one after another. */
function Meter({ level }: { level: ConfidenceLevel }) {
  const { bars, tone } = LEVELS[level]
  const checking = level === "checking"

  return (
    <span aria-hidden className="flex h-3 items-end gap-[2px]">
      {[0, 1, 2, 3].map((i) => (
        <motion.span
          key={i}
          className={cn("w-[3px] rounded-full", i < bars || checking ? tone : "bg-current")}
          // grow upward from the bottom
          style={{ height: `${40 + i * 20}%`, originY: 1 }}
          initial={false}
          animate={
            checking
              ? { opacity: [0.25, 0.9, 0.25] }
              : { opacity: i < bars ? 1 : 0.2, scaleY: [0.4, 1] }
          }
          transition={
            checking
              ? { duration: 1.1, repeat: Infinity, delay: i * 0.14, ease: "easeInOut" }
              : { duration: 0.3, delay: i * 0.06, ease: "easeOut" }
          }
        />
      ))}
    </span>
  )
}

function CheckIcon({ status }: { status: ConfidenceCheck["status"] }) {
  if (status === "pass") return <Check aria-label="Passed" className="size-3.5 shrink-0 text-emerald-500" />
  if (status === "warn") return <CircleAlert aria-label="Warning" className="size-3.5 shrink-0 text-amber-500" />
  return <X aria-label="Failed" className="size-3.5 shrink-0 text-rose-500" />
}

export function ConfidenceBadge({
  score,
  level: levelProp,
  label,
  showScore = true,
  checks,
  className,
}: {
  /** 0–1. Picks the level unless you pass one. */
  score?: number
  /** Overrides the level from the score. "checking" shows a pulsing meter. */
  level?: ConfidenceLevel
  /** Replaces the default text, e.g. "Verified". */
  label?: string
  /** Show the score as a percentage after the label. */
  showScore?: boolean
  /** The checks behind the rating, shown in a card on hover or focus. */
  checks?: ConfidenceCheck[]
  className?: string
}) {
  const level = levelProp ?? (score === undefined ? "checking" : levelFromScore(score))
  const style = LEVELS[level]
  const text = label ?? style.label
  const percent = score !== undefined && level !== "checking" ? Math.round(score * 100) : undefined

  const [open, setOpen] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cardId = useId()
  const hasCard = Boolean(checks?.length) && level !== "checking"

  const show = () => {
    if (!hasCard) return
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setOpen(true)
  }
  const hide = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 120)
  }

  const pill = (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full border pl-2 pr-2.5 text-[12px] font-medium whitespace-nowrap",
        style.ring,
        style.text,
        hasCard && "cursor-default",
      )}
    >
      <Meter level={level} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={level}
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -3 }}
          transition={{ duration: 0.15 }}
        >
          {text}
          {showScore && percent !== undefined && <span className="ml-1 tabular-nums opacity-70">{percent}%</span>}
        </motion.span>
      </AnimatePresence>
    </span>
  )

  const summary = percent !== undefined ? `${text}, ${percent}%` : text

  if (!hasCard) {
    return (
      <span role="status" aria-label={summary} className={cn("inline-flex", className)}>
        {pill}
      </span>
    )
  }

  return (
    <span className={cn("relative inline-flex", className)} onMouseEnter={show} onMouseLeave={hide}>
      <button
        type="button"
        aria-label={summary}
        aria-expanded={open}
        aria-describedby={open ? cardId : undefined}
        onFocus={show}
        onBlur={hide}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ui-accent/60"
      >
        {pill}
      </button>

      <AnimatePresence>
        {open && (
          <motion.span
            id={cardId}
            role="tooltip"
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            onMouseEnter={show}
            onMouseLeave={hide}
            className="absolute left-0 top-full z-50 block w-64 max-w-[calc(100vw-2rem)] pt-2"
            style={{ transformOrigin: "top left" }}
          >
            <span className="block rounded-xl border border-ui-border bg-ui-bg p-3 shadow-lg shadow-black/10">
              <span className="flex items-baseline justify-between gap-2">
                <span className={cn("text-[12px] font-medium", style.text)}>{style.label}</span>
                {percent !== undefined && (
                  <span className="text-[12px] tabular-nums text-ui-caption">{percent}/100</span>
                )}
              </span>
              {percent !== undefined && (
                <span className="mt-2 block h-1 overflow-hidden rounded-full bg-ui-muted">
                  <motion.span
                    className={cn("block h-full rounded-full", style.tone)}
                    initial={{ width: 0 }}
                    animate={{ width: `${percent}%` }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                  />
                </span>
              )}
              <span className="mt-2.5 flex flex-col gap-1.5">
                {checks!.map((check, i) => (
                  <motion.span
                    key={`${check.label}-${i}`}
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: 0.05 + i * 0.05 }}
                    className="flex items-start gap-2 text-[12px] leading-[18px] text-ui-secondary"
                  >
                    <span className="mt-0.5">
                      <CheckIcon status={check.status} />
                    </span>
                    {check.label}
                  </motion.span>
                ))}
              </span>
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}
