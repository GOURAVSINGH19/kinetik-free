"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { measure } from "./measure"
import type { ScrambleVariant } from "./types"
import { DEFAULT_COLORS, VARIANTS } from "./variants"

/*
 * ScrambleText
 * Every letter is its own box. Near the pointer, letters turn into symbols, emoji or dither
 * blocks, then settle back. This file only renders the markup and measures it; the animation
 * engine (engine.ts) is loaded lazily, so it stays out of the page's main bundle.
 *
 * One job per level:
 *   word  [data-scr-w]  never breaks across lines; width locked so lines never reflow
 *   box   [data-scr-c]  slides sideways and carries the kerning fix
 *   glyph (child)       hops, swaps and fades in
 */

export type { ScrambleVariant }

export type ScrambleTextProps = {
    /** The text. A newline is a fixed line break. */
    children: string
    /** Element to render, e.g. "h1" or "p". */
    as?: React.ElementType
    className?: string
    /** What letters turn into. */
    variant?: ScrambleVariant
    /** Reveal the text with a scramble when it mounts. */
    boot?: boolean
    /** Length of the boot reveal in ms, however long the text is. */
    duration?: number
    /** Colours for the symbols. Defaults to a palette for symbols, the text colour for dither. */
    colors?: string[]
}

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

const whenIdle = (fn: () => void) => {
    if ("requestIdleCallback" in window) {
        const id = window.requestIdleCallback(fn, { timeout: 1500 })
        return () => window.cancelIdleCallback(id)
    }
    const id = setTimeout(fn, 200)
    return () => clearTimeout(id)
}

export function ScrambleText({
    children: text,
    as: Tag = "span",
    className,
    variant = "symbols",
    boot = false,
    duration = 1000,
    colors,
}: ScrambleTextProps) {
    const rootRef = React.useRef<HTMLSpanElement>(null)
    const parts = React.useMemo(() => text.split(/(\s+)/), [text])
    const fit = VARIANTS[variant].fit

    const colorsRef = React.useRef(colors)
    colorsRef.current = colors ?? (variant === "symbols" ? DEFAULT_COLORS : [])

    // Kerning and width locks, before paint so the text never visibly shifts. Again once fonts load.
    useIsoLayoutEffect(() => {
        const root = rootRef.current
        if (!root) return
        measure(root, fit)
        let live = true
        document.fonts?.ready.then(() => live && measure(root, fit)).catch(() => {})
        return () => {
            live = false
        }
    }, [text, fit])

    React.useEffect(() => {
        const root = rootRef.current
        if (!root) return
        const reveal = () => root.querySelectorAll<HTMLElement>("[data-scr-c] > span").forEach((g) => (g.style.opacity = "1"))
        // Reduced motion: show the text and never download the engine.
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return reveal()

        let stop: (() => void) | undefined
        let dead = false
        const load = () =>
            import("./engine")
                .then(({ startScramble }) => {
                    if (!dead) stop = startScramble(root, { variant, boot, duration, colors: () => colorsRef.current! })
                })
                .catch(reveal) // if the chunk fails to load, the text must still show
        const cancel = boot ? (load(), undefined) : whenIdle(load)
        return () => {
            dead = true
            cancel?.()
            stop?.()
        }
    }, [text, variant, boot, duration])

    // Typed as a span to keep TS from expanding every intrinsic element; any tag renders the same.
    const Root = Tag as "span"
    let key = 0
    return (
        <Root ref={rootRef} className={cn("scramble-text", className)}>
            <span className="sr-only select-none">{text}</span>
            {parts.map((part, i) =>
                !part ? null : !part.trim() ? (
                    part.includes("\n") ? (
                        // A newline in the text is a fixed line break, like a <br>.
                        <React.Fragment key={i}>
                            {part.split("\n").slice(1).map((_, j) => (
                                <br key={j} />
                            ))}
                        </React.Fragment>
                    ) : (
                        part // a space stays a real space, so lines still wrap between words
                    )
                ) : (
                    <span key={i} data-scr-w="" aria-hidden="true" className="inline-block whitespace-nowrap">
                        {[...part].map((ch) => (
                            <span key={key++} data-scr-c="" data-ch={ch} className="inline-flex items-baseline justify-center">
                                <span className="inline-block" style={boot ? { opacity: 0 } : undefined}>
                                    {ch}
                                </span>
                            </span>
                        ))}
                    </span>
                )
            )}
        </Root>
    )
}
