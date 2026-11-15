"use client"

import { Loader2 } from "lucide-react"
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/lib/utils"

export type GlitterSeries = {
  key: string
  label?: string
  color: string
}

export type GlitterAnimation = "none" | "left-to-right" | "right-to-left" | "center-out" | "edges-in"

export type GlitterBarChartProps<T extends Record<string, unknown>> = {
  data: T[]
  xKey: keyof T & string
  series: GlitterSeries[]
  /** Height of the plot area in px. */
  height?: number
  /** Size of one dot in px. */
  dotSize?: number
  /** Space between dots in px. */
  gap?: number
  /** Order the bars grow in. */
  animationType?: GlitterAnimation
  /** Total time for every bar to finish, in ms. */
  duration?: number
  glow?: boolean
  glitter?: boolean
  /** Faint empty dots above each bar, up to the top of the chart. */
  track?: boolean
  /** Shows a shimmering skeleton instead of the data. The bars grow in when it turns false. */
  isLoading?: boolean
  /** Number of bars in the loading skeleton. */
  loadingBars?: number
  grid?: boolean
  yAxis?: boolean
  /** Number of steps on the value axis. The grid lines and y-axis labels both follow it. */
  yTicks?: number
  legend?: boolean
  /** Shorten the x-axis labels, e.g. (m) => m.slice(0, 3). */
  xFormatter?: (value: string) => string
  format?: (value: number) => string
  /** Series selected at the start. Clicking the legend changes it. */
  defaultSelected?: string | null
  onSelectionChange?: (key: string | null) => void
  className?: string
}

type Dot = { base: number; phase: number; speed: number }
type BarBox = { x: number; cols: number; rows: number; cat: number; s: number; delay: number }

let probe: CanvasRenderingContext2D | null = null
const lightCache = new Map<string, boolean>()

function isLight(color: string) {
  const hit = lightCache.get(color)
  if (hit !== undefined) return hit
  probe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  if (!probe) return false
  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = color
  probe.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b > 140
  lightCache.set(color, light)
  return light
}

const PAD = 10
/** Stable pseudo-random number in [0, 1) for a seed. */
const hash = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

function niceMax(v: number) {
  if (v <= 0) return 1
  const exp = Math.pow(10, Math.floor(Math.log10(v)))
  const n = v / exp
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10
  return step * exp
}

function orderOf(i: number, n: number, type: GlitterAnimation) {
  if (n <= 1) return 0
  const mid = (n - 1) / 2
  switch (type) {
    case "right-to-left":
      return (n - 1 - i) / (n - 1)
    case "center-out":
      return Math.abs(i - mid) / mid
    case "edges-in":
      return 1 - Math.abs(i - mid) / mid
    case "none":
      return 0
    default:
      return i / (n - 1)
  }
}

export function GlitterBarChart<T extends Record<string, unknown>>({
  data,
  xKey,
  series,
  height = 260,
  dotSize = 3,
  gap = 1.5,
  animationType = "left-to-right",
  duration = 1800,
  glow = true,
  glitter = true,
  track = true,
  isLoading = false,
  loadingBars = 12,
  grid = true,
  yAxis = false,
  yTicks = 5,
  legend = true,
  xFormatter,
  format = (v) => v.toLocaleString(),
  defaultSelected = null,
  onSelectionChange,
  className,
}: GlitterBarChartProps<T>) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const plotRef = useRef<HTMLDivElement>(null)

  const [hover, setHover] = useState<number | null>(null)
  const [selected, setSelected] = useState<string | null>(defaultSelected)
  const [slot, setSlot] = useState(0)
  const ticks = Math.max(1, Math.round(yTicks))

  // The tooltip glides after the pointer instead of snapping to it.
  const tipRef = useRef<HTMLDivElement>(null)
  const pointer = useRef({ tx: 0, ty: 0, x: 0, y: 0, placed: false })
  const showTip = !isLoading && hover !== null

  const live = useRef({ hover: null as number | null, selected: null as number | null })
  live.current.hover = hover
  live.current.selected = selected === null ? null : series.findIndex((s) => s.key === selected)

  const max = useMemo(
    () => niceMax(Math.max(0, ...data.flatMap((row) => series.map((s) => Number(row[s.key]) || 0)))),
    [data, series]
  )

  useEffect(() => {
    const canvas = canvasRef.current
    const plot = plotRef.current
    if (!canvas || !plot) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const type: GlitterAnimation = reduced ? "none" : animationType
    const cell = dotSize + gap
    let width = 0
    let bars: BarBox[] = []
    let dots: Dot[][] = []
    let totalRows = 0
    let empty = "rgba(127,127,127,0.3)"
    let lastRead = 0
    let raf = 0
    let visible = true
    let start = -1

    // Each bar grows for 55% of the total time; the rest is the stagger.
    const grow = type === "none" ? 0 : duration * 0.55
    const stagger = type === "none" ? 0 : duration - grow

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = plot.clientWidth
      canvas.width = Math.round((width + PAD * 2) * dpr)
      canvas.height = Math.round((height + PAD * 2) * dpr)
      canvas.style.width = `${width + PAD * 2}px`
      canvas.style.height = `${height + PAD * 2}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      totalRows = Math.max(1, Math.floor((height + gap) / cell))
      const n = Math.max(1, data.length)
      const slotW = width / n
      setSlot(slotW)
      const inner = slotW * 0.72
      const barGap = series.length > 1 ? Math.max(2, cell) : 0
      const cols = Math.max(1, Math.floor((inner - barGap * (series.length - 1) + gap) / series.length / cell))
      const barW = cols * cell - gap
      const groupW = barW * series.length + barGap * (series.length - 1)

      bars = []
      data.forEach((row, cat) => {
        const x0 = cat * slotW + (slotW - groupW) / 2
        series.forEach((s, si) => {
          const v = Math.max(0, Number(row[s.key]) || 0)
          bars.push({
            x: Math.round(x0 + si * (barW + barGap)),
            cols,
            rows: Math.round((v / max) * totalRows),
            cat,
            s: si,
            delay: orderOf(cat, n, type) * stagger,
          })
        })
      })
      dots = bars.map((b) =>
        Array.from({ length: b.cols * totalRows }, () => ({
          base: 0.4 + Math.random() * 0.6,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 2.4,
        }))
      )
      empty = getComputedStyle(canvas).color || empty
    }

    // Placeholder bars with a soft light sweeping across them.
    const drawSkeleton = (t: number, bottom: number) => {
      const n = Math.max(1, loadingBars)
      const slotW = width / n
      const cols = Math.max(2, Math.floor((slotW * 0.55 + gap) / cell))
      const barW = cols * cell - gap
      const light = isLight(empty)
      const sweep = ((t * 0.45) % 1.5) * (width + 200) - 100 // px, runs past both ends
      const spread = Math.max(60, width * 0.14)
      for (let i = 0; i < n; i++) {
        const rows = Math.round(totalRows * (0.25 + 0.6 * hash(i * 7.13)))
        const x0 = Math.round(i * slotW + (slotW - barW) / 2)
        for (let c = 0; c < cols; c++) {
          const x = PAD + x0 + c * cell
          const k = Math.exp(-Math.pow((x - PAD - sweep) / spread, 2))
          for (let r = 0; r < rows; r++) {
            const y = bottom - (r + 1) * cell + gap
            const jitter = 0.75 + 0.25 * hash(i * 131 + c * 17 + r * 3.7)
            ctx.globalAlpha = (light ? 0.9 : 0.7) * jitter
            ctx.fillStyle = empty
            ctx.fillRect(x, y, dotSize, dotSize)
            if (k > 0.02) {
              ctx.globalAlpha = k * jitter * (light ? 0.14 : 0.32)
              ctx.fillStyle = light ? "#000" : "#fff"
              ctx.fillRect(x, y, dotSize, dotSize)
            }
          }
        }
      }
      ctx.globalAlpha = 1
    }

    const draw = (now: number) => {
      if (start < 0) start = now
      const elapsed = now - start
      const t = now / 1000
      const { hover: hoverCat, selected: selSeries } = live.current

      if (now - lastRead > 500) {
        empty = getComputedStyle(canvas).color || empty
        lastRead = now
      }

      ctx.clearRect(0, 0, width + PAD * 2, height + PAD * 2)
      const bottom = PAD + totalRows * cell - gap // y of the bottom edge

      if (grid) {
        ctx.save()
        ctx.strokeStyle = empty
        ctx.globalAlpha = 0.9
        ctx.setLineDash([3, 4])
        ctx.lineWidth = 1
        for (let i = 0; i <= ticks; i++) {
          const y = Math.round(bottom - (i / ticks) * (totalRows * cell - gap)) + 0.5
          ctx.beginPath()
          ctx.moveTo(PAD, y)
          ctx.lineTo(PAD + width, y)
          ctx.stroke()
        }
        ctx.restore()
      }

      if (isLoading) {
        drawSkeleton(t, bottom)
        if (visible) raf = requestAnimationFrame(draw)
        return
      }

      bars.forEach((b, bi) => {
        const s = series[b.s]!
        const p = grow === 0 ? 1 : Math.min(1, Math.max(0, (elapsed - b.delay) / grow))
        const shown = easeOut(p) * b.rows // rows lit, fractional
        const full = Math.floor(shown)
        const edge = grow === 0 ? 0 : Math.max(0, 1 - Math.max(0, elapsed - b.delay - grow) / 500)
        let dim = 1
        if (hoverCat !== null && hoverCat !== b.cat) dim *= 0.3
        if (selSeries !== null && selSeries !== b.s) dim *= 0.2
        const d = dots[bi]!

        for (let r = 0; r < totalRows; r++) {
          const y = bottom - (r + 1) * cell + gap
          const lit = r < full ? 1 : r === full ? shown - full : 0
          for (let c = 0; c < b.cols; c++) {
            const x = PAD + b.x + c * cell
            if (lit <= 0) {
              if (!track) continue
              ctx.globalAlpha = 0.35 * dim
              ctx.fillStyle = empty
              ctx.fillRect(x, y, dotSize, dotSize)
              continue
            }
            const dot = d[r * b.cols + c]!
            let alpha = dot.base
            let sparkle = false
            if (glitter && !reduced) {
              alpha *= 0.7 + 0.3 * Math.sin(t * dot.speed * 2 + dot.phase)
              sparkle = Math.sin(t * dot.speed * 0.9 + dot.phase * 7) > 0.993
            }
            ctx.globalAlpha = Math.min(1, alpha * lit * dim)
            ctx.fillStyle = s.color
            ctx.fillRect(x, y, dotSize, dotSize)
            // White-hot growing tip.
            const heat = edge * Math.max(0, 1 - (shown - r - 1) / 3)
            const white = Math.max(heat * lit, sparkle ? 0.85 : 0)
            if (white > 0.01) {
              ctx.globalAlpha = white * dim
              ctx.fillStyle = "#fff"
              ctx.fillRect(x, y, dotSize, dotSize)
            }
          }
        }
      })

      if (glow) {
        ctx.save()
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        // Additive bloom washes out on light themes, so blend normally there.
        const light = isLight(empty)
        ctx.globalCompositeOperation = light ? "source-over" : "lighter"
        ctx.globalAlpha = light ? 0.35 : 0.5
        ctx.filter = "blur(4px)"
        ctx.drawImage(canvas, 0, 0)
        ctx.restore()
      }
      ctx.globalAlpha = 1

      if (visible) raf = requestAnimationFrame(draw)
    }

    resize()
    raf = requestAnimationFrame(draw)

    const ro = new ResizeObserver(() => resize())
    ro.observe(plot)
    const io = new IntersectionObserver(([entry]) => {
      const was = visible
      visible = !!entry?.isIntersecting
      if (visible && !was) {
        cancelAnimationFrame(raf)
        raf = requestAnimationFrame(draw)
      }
    })
    io.observe(canvas)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [data, series, max, height, dotSize, gap, animationType, duration, glow, glitter, track, grid, ticks, isLoading, loadingBars])

  useLayoutEffect(() => {
    const el = tipRef.current
    const plot = plotRef.current
    if (!showTip || !el || !plot) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const OFFSET = 16
    const p = pointer.current
    let raf = 0

    const place = (snap: boolean, dt = 16) => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      const maxX = plot.clientWidth - w
      const maxY = plot.clientHeight - h
      // Sit to the right of the pointer; flip to the left near the edge.
      let gx = p.tx + OFFSET
      if (gx > maxX) gx = p.tx - OFFSET - w
      const gy = Math.min(Math.max(p.ty - h / 2, 0), Math.max(0, maxY))
      const tx = Math.min(Math.max(gx, 0), Math.max(0, maxX))
      if (snap || !p.placed) {
        p.x = tx
        p.y = gy
        p.placed = true
      } else {
        // Time-based easing, so the glide feels the same at any frame rate.
        const k = 1 - Math.exp(-Math.min(dt, 250) / 90)
        p.x += (tx - p.x) * k
        p.y += (gy - p.y) * k
      }
      el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`
    }

    place(true)
    let last = performance.now()
    const tick = (now: number) => {
      place(reduced, now - last)
      last = now
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [showTip])

  const toggle = (key: string) => {
    const next = selected === key ? null : key
    setSelected(next)
    onSelectionChange?.(next)
  }

  const hoverRow = hover !== null ? data[hover] : null
  const label = (row: T) => String(row[xKey])

  return (
    <div className={cn("w-full text-xs text-ui-body", className)} aria-busy={isLoading || undefined}>
      {legend && (
        <div className={cn("mb-3 flex flex-wrap justify-end gap-1", isLoading && "pointer-events-none opacity-40")}>
          {series.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={selected === s.key}
              onClick={() => toggle(s.key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition-opacity hover:bg-ui-muted focus-visible:outline-2 focus-visible:outline-ui-accent",
                selected !== null && selected !== s.key && "opacity-40"
              )}
            >
              <span
                aria-hidden
                className="size-2 rounded-[3px]"
                style={{ background: s.color }}
              />
              <span className="text-ui-heading">{s.label ?? s.key}</span>
            </button>
          ))}
        </div>
      )}

      <div className="flex">
        {yAxis && (
          <div className="relative border-r border-black/10 border-dashed shrink-0 tabular-nums text-ui-caption" style={{ height }} aria-hidden>
            <div className="invisible h-0">{format(max)}</div>
            {Array.from({ length: ticks + 1 }, (_, n) => ticks - n).map((i) => (
              <div key={i} className="absolute right-0 -translate-y-1/2 leading-none mr-1" style={{ top: `${((ticks - i) / ticks) * 100}%` }}>
                {format((max * i) / ticks)}
              </div>
            ))}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div ref={plotRef} className="relative" style={{ height }}>
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={`Bar chart of ${series.map((s) => s.label ?? s.key).join(" and ")} by ${xKey}`}
              onPointerMove={(e) => {
                if (isLoading) return
                const rect = e.currentTarget.getBoundingClientRect()
                const i = Math.floor((e.clientX - rect.left - PAD) / (slot || 1))
                setHover(i >= 0 && i < data.length ? i : null)
                pointer.current.tx = e.clientX - rect.left - PAD
                pointer.current.ty = e.clientY - rect.top - PAD
              }}
              onPointerLeave={() => {
                setHover(null)
                pointer.current.placed = false
              }}
              className="-m-[10px] block max-w-none text-ui-border"
            />

            {isLoading && (
              <div
                role="status"
                className="absolute inset-0 flex items-center justify-center gap-2 text-ui-caption"
              >
                <span className="inline-flex items-center gap-2 rounded-md bg-ui-bg/80 px-2.5 py-1 backdrop-blur-sm">
                  <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden />
                  Loading
                </span>
              </div>
            )}

            {showTip && hoverRow && (
              <div
                ref={tipRef}
                role="tooltip"
                className="pointer-events-none absolute left-0 top-0 z-10 min-w-32 rounded-lg border border-ui-border bg-ui-bg/95 px-3 py-2 shadow-lg backdrop-blur-sm will-change-transform"
                style={{ transform: "translate3d(-9999px,0,0)" }}
              >
                <div className="mb-1.5 font-medium text-ui-heading">{label(hoverRow)}</div>
                {series.map((s) => (
                  <div key={s.key} className="flex items-center gap-2 py-0.5">
                    <span aria-hidden className="size-2 rounded-[2px]" style={{ background: s.color }} />
                    <span className="text-ui-caption">{s.label ?? s.key}</span>
                    <span className="ml-auto pl-3 font-medium tabular-nums text-ui-heading">
                      {format(Number(hoverRow[s.key]) || 0)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={cn("mt-3 flex text-ui-caption transition-opacity", isLoading && "opacity-0")}>
            {data.map((row, i) => (
              <div
                key={i}
                className={cn("flex-1 select-none truncate text-center transition-colors", hover === i && "text-ui-heading")}
              >
                {xFormatter ? xFormatter(label(row)) : label(row)}
              </div>
            ))}
          </div>
        </div>
      </div>

      <table className="sr-only">
        <thead>
          <tr>
            <th>{xKey}</th>
            {series.map((s) => (
              <th key={s.key}>{s.label ?? s.key}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={i}>
              <td>{label(row)}</td>
              {series.map((s) => (
                <td key={s.key}>{format(Number(row[s.key]) || 0)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
