"use client"

import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRight, ChevronRight } from "lucide-react"
import { createContext, useContext, useId, useRef, useState } from "react"
import { FlickeringGrid } from "@/components/button/flickering-grid"
import { cn } from "@/lib/utils"

export type CitationSource = {
  title: string
  url: string
  snippet?: string
  favicon?: string
  siteName?: string
}

const domainOf = (source: CitationSource) => {
  if (source.siteName) return source.siteName
  try {
    return new URL(source.url).hostname.replace(/^www\./, "")
  } catch {
    return source.url
  }
}

const HUES = [262, 200, 150, 30, 340, 90, 220, 10]
const hueOf = (text: string) => HUES[[...text].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % HUES.length]

export function SourceIcon({ source, className }: { source: CitationSource; className?: string }) {
  const [broken, setBroken] = useState(false)
  const domain = domainOf(source)

  if (source.favicon && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={source.favicon}
        alt=""
        width={16}
        height={16}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className={cn("size-4 shrink-0 rounded-full bg-ui-muted object-cover ring-2 ring-ui-bg", className)}
      />
    )
  }

  const hue = hueOf(domain)
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold uppercase ring-2 ring-ui-bg",
        className,
      )}
      style={{ backgroundColor: `oklch(0.72 0.13 ${hue})`, color: "oklch(0.2 0.05 0)" }}
    >
      {domain.charAt(0)}
    </span>
  )
}

const CARD_WIDTH = 288
const EDGE = 8
const CARD_HEIGHT_GUESS = 160
const SPOTLIGHT = "radial-gradient(circle 120px at 100% 0%, black, transparent)"
const SourcesContext = createContext<CitationSource[] | null>(null)

export function CitationProvider({ sources, children }: { sources: CitationSource[]; children: React.ReactNode }) {
  return <SourcesContext.Provider value={sources}>{children}</SourcesContext.Provider>
}

export function Citation({
  index,
  source: sourceProp,
  flicker = true,
  flickerColor = "black",
  className,
}: {
  index: number
  source?: CitationSource
  flicker?: boolean
  flickerColor?: string
  className?: string
}) {
  const sources = useContext(SourcesContext)
  const source = sourceProp ?? sources?.[index - 1]
  const [open, setOpen] = useState(false)
  const [place, setPlace] = useState({ shift: 0, below: false })
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const anchorRef = useRef<HTMLSpanElement>(null)
  const cardId = useId()

  const show = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    if (!open && anchorRef.current) {
      const rect = anchorRef.current.getBoundingClientRect()
      const width = Math.min(CARD_WIDTH, window.innerWidth - EDGE * 2)
      const left = rect.left + rect.width / 2 - width / 2
      const clamped = Math.min(Math.max(left, EDGE), window.innerWidth - EDGE - width)
      setPlace({ shift: clamped - left, below: rect.top < CARD_HEIGHT_GUESS })
    }
    setOpen(true)
  }
  const hide = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 120)
  }

  if (!source) return null
  const domain = domainOf(source)

  return (
    <span
      ref={anchorRef}
      className={cn("relative inline-block align-baseline", className)}
      onMouseEnter={show}
      onMouseLeave={hide}
    >
      <a
        href={source.url}
        target="_blank"
        rel="noreferrer"
        aria-label={`Source ${index}: ${source.title}`}
        aria-describedby={open ? cardId : undefined}
        onFocus={show}
        onBlur={hide}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className={cn(
          "mx-0.5 inline-flex h-[18px] min-w-[18px] -translate-y-px items-center justify-center rounded-[5px] px-1",
          "bg-ui-muted text-[11px] font-medium tabular-nums leading-none text-ui-secondary no-underline",
          "transition-colors hover:bg-ui-accent hover:text-white focus-visible:bg-ui-accent focus-visible:text-white focus-visible:outline-none",
          open && "bg-ui-accent text-white",
        )}
      >
        {index}
      </a>

      <AnimatePresence>
        {open && (
          <motion.span
            id={cardId}
            role="tooltip"
            initial={{ opacity: 0, x: `calc(-50% + ${place.shift}px)`, y: place.below ? -4 : 4, scale: 0.97 }}
            animate={{ opacity: 1, x: `calc(-50% + ${place.shift}px)`, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: `calc(-50% + ${place.shift}px)`, y: place.below ? -4 : 4, scale: 0.97 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            onMouseEnter={show}
            onMouseLeave={hide}
            className={cn(
              "absolute left-1/2 z-50 block w-72 max-w-[calc(100vw-1rem)]",
              place.below ? "top-full pt-2" : "bottom-full pb-2",
            )}
            style={{ transformOrigin: place.below ? "top center" : "bottom center" }}
          >
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              tabIndex={-1}
              className="group relative isolate block overflow-hidden rounded-xl border border-ui-border bg-ui-bg p-3 text-left no-underline shadow-lg shadow-black/10"
            >
              {flicker && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 -z-10 motion-reduce:hidden"
                  style={{ maskImage: SPOTLIGHT, WebkitMaskImage: SPOTLIGHT }}
                >
                  <FlickeringGrid
                    color={flickerColor}
                    squareSize={3}
                    gridGap={2}
                    flickerChance={2.5}
                    maxOpacity={0.45}
                    density={0.6}
                  />
                </span>
              )}
              <span className="flex items-center gap-2 text-[12px] text-ui-caption">
                <SourceIcon source={source} className="ring-0" />
                <span className="truncate">{domain}</span>
                <ArrowUpRight
                  aria-hidden
                  className="ml-auto size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                />
              </span>
              <span className="mt-1.5 line-clamp-2 block text-[13px] font-medium leading-5 text-ui-heading">
                {source.title}
              </span>
              {source.snippet && (
                <span className="mt-1 line-clamp-3 block text-[12px] leading-[18px] text-ui-caption">
                  {source.snippet}
                </span>
              )}
            </a>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}

export function CitationSources({
  sources,
  defaultOpen = false,
  max = 4,
  className,
}: {
  sources: CitationSource[]
  defaultOpen?: boolean
  max?: number
  className?: string
}) {
  const [open, setOpen] = useState(defaultOpen)
  const noun = sources.length === 1 ? "source" : "sources"

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="-ml-1 flex items-center gap-2 rounded-full px-1 py-0.5 text-[13px] text-ui-caption transition-colors hover:text-ui-heading"
      >
        <span className="flex -space-x-1.5">
          {sources.slice(0, max).map((source, i) => (
            <SourceIcon key={`${source.url}-${i}`} source={source} />
          ))}
        </span>
        {sources.length} {noun}
        <ChevronRight aria-hidden className={cn("size-3.5 transition-transform", open && "rotate-90")} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.ol
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-2 overflow-hidden pt-2 sm:grid-cols-2"
          >
            {sources.map((source, i) => (
              <li key={`${source.url}-${i}`}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-full flex-col gap-1.5 rounded-xl border border-ui-border bg-ui-subtle p-3 no-underline transition-colors hover:border-ui-border-strong hover:bg-ui-muted"
                >
                  <span className="flex items-center gap-2 text-[12px] text-ui-caption">
                    <span className="flex size-[18px] shrink-0 items-center justify-center rounded-[5px] bg-ui-muted text-[11px] font-medium tabular-nums text-ui-secondary">
                      {i + 1}
                    </span>
                    <SourceIcon source={source} className="ring-0" />
                    <span className="truncate">{domainOf(source)}</span>
                  </span>
                  <span className="line-clamp-2 text-[13px] font-medium leading-5 text-ui-heading">{source.title}</span>
                </a>
              </li>
            ))}
          </motion.ol>
        )}
      </AnimatePresence>
    </div>
  )
}
