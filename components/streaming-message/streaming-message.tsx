"use client"

import { useCallback, useEffect, useState } from "react"
import { cn } from "@/lib/utils"

export type StreamAnimation = "fade" | "blur" | "none"

const KEYFRAMES: Record<Exclude<StreamAnimation, "none">, Keyframe[]> = {
  fade: [
    { opacity: 0, transform: "translateY(3px)", filter: "blur(2px)" },
    { opacity: 1, transform: "none", filter: "blur(0)" },
  ],
  blur: [
    { opacity: 0, filter: "blur(8px)" },
    { opacity: 1, filter: "blur(0)" },
  ],
}

const DURATION = { fade: 600, blur: 750 }
const EASING = "cubic-bezier(0.22, 1, 0.36, 1)"
const STAGGER = 40
const MAX_STAGGER = 700

const reducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

let batch = 0
let batchScheduled = false
const nextDelay = () => {
  if (!batchScheduled) {
    batchScheduled = true
    requestAnimationFrame(() => {
      batch = 0
      batchScheduled = false
    })
  }
  return Math.min(batch++ * STAGGER, MAX_STAGGER)
}

const animators = Object.fromEntries(
  (Object.keys(KEYFRAMES) as (keyof typeof KEYFRAMES)[]).map((name) => [
    name,
    (el: HTMLSpanElement | null) => {
      if (!el || el.dataset.shown || typeof el.animate !== "function" || reducedMotion()) return
      el.dataset.shown = "1"
      el.animate(KEYFRAMES[name], { duration: DURATION[name], delay: nextDelay(), easing: EASING, fill: "backwards" })
    },
  ]),
) as Record<keyof typeof KEYFRAMES, (el: HTMLSpanElement | null) => void>

type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "code"; text: string; lang: string }

function parseBlocks(source: string): Block[] {
  const blocks: Block[] = []
  const lines = source.split("\n")
  let para: string[] = []
  let list: { type: "ul" | "ol"; items: string[] } | null = null

  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join(" ") })
    if (list) blocks.push(list)
    para = []
    list = null
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    const fence = line.match(/^\s*```\s*([\w+#.-]*)/)
    if (fence) {
      flush()
      const body: string[] = []
      i++
      while (i < lines.length && !/^\s*```/.test(lines[i]!)) body.push(lines[i++]!)
      blocks.push({ type: "code", text: body.join("\n"), lang: fence[1] ?? "" })
      continue
    }
    const bullet = line.match(/^\s*[-*]\s+(.*)/)
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)/)
    const heading = line.match(/^#{1,4}\s+(.*)/)
    if (bullet || numbered) {
      const type = bullet ? "ul" : "ol"
      if (para.length || (list && list.type !== type)) flush()
      list ??= { type, items: [] }
      list.items.push((bullet ?? numbered)![1]!)
    } else if (heading) {
      flush()
      blocks.push({ type: "h", text: heading[1]! })
    } else if (!line.trim()) {
      flush()
    } else if (list && /^\s+/.test(line)) {
      list.items[list.items.length - 1] += ` ${line.trim()}`
    } else {
      if (list) flush()
      para.push(line.trim())
    }
  }
  flush()
  return blocks
}

type Run = { text: string; bold: boolean; code: boolean }

function parseInline(text: string): Run[] {
  const runs: Run[] = []
  let bold = false
  let code = false
  let buf = ""
  const push = () => {
    if (buf) runs.push({ text: buf, bold, code })
    buf = ""
  }
  for (let i = 0; i < text.length; i++) {
    if (!code && text.startsWith("**", i)) {
      push()
      bold = !bold
      i++
    } else if (text[i] === "`") {
      push()
      code = !code
    } else {
      buf += text[i]
    }
  }
  push()
  return runs
}

function Caret() {
  return (
    <span
      aria-hidden
      className="ml-0.5 inline-block h-[1.05em] w-[7px] translate-y-[0.15em] animate-pulse rounded-[2px] bg-ui-heading/70 motion-reduce:animate-none"
    />
  )
}

function Words({ text, animation, caret }: { text: string; animation: StreamAnimation; caret?: boolean }) {
  const runs = parseInline(text)
  const animate = animation === "none" ? undefined : animators[animation]
  let n = 0

  return (
    <>
      {runs.map((run, r) => {
        const words = run.text.split(/(\s+)/).map((part) => {
          if (!part) return null
          if (/^\s+$/.test(part)) return " "
          return (
            <span key={n++} ref={animate} className="inline-block whitespace-pre">
              {part}
            </span>
          )
        })
        if (run.code)
          return (
            <code key={`r${r}`} className="rounded-md bg-ui-muted px-1 py-0.5 font-mono text-[0.88em] text-ui-heading">
              {words}
            </code>
          )
        if (run.bold)
          return (
            <strong key={`r${r}`} className="font-semibold text-ui-heading">
              {words}
            </strong>
          )
        return <span key={`r${r}`}>{words}</span>
      })}
      {caret && <Caret />}
    </>
  )
}

function BlockView({ block, animation, caret }: { block: Block; animation: StreamAnimation; caret: boolean }) {
  switch (block.type) {
    case "h":
      return (
        <h3 className="text-[15px] font-semibold text-ui-heading">
          <Words text={block.text} animation={animation} caret={caret} />
        </h3>
      )
    case "ul":
    case "ol": {
      const List = block.type
      return (
        <List className={cn("flex flex-col gap-1 pl-5", block.type === "ul" ? "list-disc" : "list-decimal")}>
          {block.items.map((item, i) => (
            <li key={i} className="pl-1 marker:text-ui-caption">
              <Words text={item} animation={animation} caret={caret && i === block.items.length - 1} />
            </li>
          ))}
        </List>
      )
    }
    case "code":
      return (
        <pre className="overflow-x-auto rounded-xl border border-ui-border bg-ui-subtle p-3 font-mono text-[12.5px] leading-5 text-ui-heading">
          {block.lang && <span className="mb-1 block text-[11px] text-ui-caption">{block.lang}</span>}
          <code>{block.text}</code>
          {caret && <Caret />}
        </pre>
      )
    default:
      return (
        <p>
          <Words text={block.text} animation={animation} caret={caret} />
        </p>
      )
  }
}

export function StreamingMessage({
  content,
  streaming = false,
  animation = "fade",
  className,
}: {
  content: string
  streaming?: boolean
  animation?: StreamAnimation
  className?: string
}) {
  const blocks = parseBlocks(content)

  return (
    <div
      aria-live="polite"
      aria-busy={streaming}
      className={cn("flex flex-col gap-3 text-[14px] leading-6 text-ui-body", className)}
    >
      {blocks.map((block, i) => (
        <BlockView key={i} block={block} animation={animation} caret={streaming && i === blocks.length - 1} />
      ))}
      {streaming && blocks.length === 0 && (
        <p>
          <Caret />
        </p>
      )}
    </div>
  )
}

export function useTextStream(text: string, { speed = 15, autoStart = true }: { speed?: number; autoStart?: boolean } = {}) {
  const [source, setSource] = useState(text)
  const [length, setLength] = useState(autoStart ? 0 : text.length)
  const [running, setRunning] = useState(autoStart)

  if (source !== text) {
    setSource(text)
    setLength(autoStart ? 0 : text.length)
    setRunning(autoStart)
  }

  const done = length >= text.length
  const wordsPerSecond = Math.max(0.5, speed)

  useEffect(() => {
    if (!running || done) return
    const match = /\s*\S+/.exec(text.slice(length))
    const next = length + (match ? match[0].length : text.length - length)
    const delay = (1000 / wordsPerSecond) * (0.85 + Math.random() * 0.3)
    const id = setTimeout(() => setLength(next), delay)
    return () => clearTimeout(id)
  }, [done, length, running, text, wordsPerSecond])

  const restart = useCallback(() => {
    setLength(0)
    setRunning(true)
  }, [])
  const stop = useCallback(() => setRunning(false), [])

  return { content: text.slice(0, length), streaming: running && !done, restart, stop }
}
