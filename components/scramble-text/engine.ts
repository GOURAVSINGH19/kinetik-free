// The animation engine. index.tsx loads this file lazily, so pages only download it once the
// text actually needs to move (on mount for a boot reveal, otherwise when the browser is idle).

import { setDither } from "./dither"
import { createGlide } from "./glide"
import { textMetrics } from "./measure"
import type { EngineOptions, Letter, Zone } from "./types"
import { VARIANTS } from "./variants"

// Tuned values. They are what make the effect feel right, so they are not props.
const NEAREST = 5 // pick among the N symbols closest in width…
const WILD = 0.2 // …except 1 time in 5, where any symbol will do
const WAKE: Zone = { x: 0.6, y: 0.55 } // em: you have to be really on a letter to wake the text…
const REACH: Zone = { x: 1.7, y: 1.3 } // em: …but once awake, a wider area scrambles
const REDRAW = 16 // px of pointer travel before symbols change again
const IN_MS = 70 // random wait before a letter scrambles…
const OUT_MS = 150 // …and before it settles back (going dark takes longer than lighting up)
const STEP_MS = 50 // gap between frames of a flicker or a dither ramp
const MIN_FIT = 0.5 // a fitted symbol never shrinks below half size

const PICK = Symbol("pick") // "choose a symbol when this frame runs"
type Frame = string | null | typeof PICK

const rand = (max: number) => Math.random() * max
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]!

export function startScramble(root: HTMLElement, opts: EngineOptions) {
    const cfg = VARIANTS[opts.variant]
    const timers = new Set<ReturnType<typeof setTimeout>>()
    const later = (fn: () => void, ms: number) => {
        const t = setTimeout(() => {
            timers.delete(t)
            fn()
        }, ms)
        timers.add(t)
    }

    // ---- Letters, and the symbols each one prefers ----
    const { spacing, advance } = textMetrics(root)
    const symbolWidth = new Map(cfg.pool.map((s) => [s, advance(s)]))
    const letters: Letter[] = Array.from(root.querySelectorAll<HTMLSpanElement>("[data-scr-c]"), (box) => {
        const ch = box.dataset.ch ?? ""
        const width = advance(ch) + spacing
        // Fitted symbols all end up the same width, so only gliding variants sort by width.
        const pool = cfg.fit ? cfg.pool : [...cfg.pool].sort((a, b) => Math.abs(symbolWidth.get(a)! - width) - Math.abs(symbolWidth.get(b)! - width))
        return {
            ch, box, glyph: box.firstElementChild as HTMLSpanElement, width, pool,
            shown: null, color: null, target: "plain", token: 0,
            lastX: null, lastY: null, shift: 0, cx: 0, cy: 0,
        }
    })
    const glide = cfg.fit ? null : createGlide(letters)

    // ---- Showing a frame ----
    const hop = (L: Letter) => {
        const lift = 0.03 + rand(0.05) // under a tenth of a letter, and never the same twice
        L.glyph.animate?.([{ transform: `translateY(${lift}em)` }, { transform: "none" }], {
            duration: 160 + rand(80),
            easing: "cubic-bezier(.22,.61,.36,1)",
        })
    }
    const show = (L: Letter, ch: string | null, color: string | null) => {
        if (ch === L.shown) return
        L.shown = ch
        L.color = color
        L.glyph.style.color = color ?? ""
        if (cfg.mask) {
            // Dither: the letter stays, only its pixel coverage changes. No hop, no reflow.
            setDither(L.glyph, ch)
            return
        }
        L.glyph.textContent = ch ?? L.ch
        if (cfg.fit) {
            const scale = ch ? Math.max(MIN_FIT, Math.min(1, L.width / (symbolWidth.get(ch) || L.width))) : 1
            L.glyph.style.fontSize = scale < 0.999 ? `${scale.toFixed(3)}em` : ""
        }
        hop(L)
        glide?.kick()
    }

    // ---- Choosing: close in width, never what this letter or its neighbours just showed ----
    const near = (i: number) => [letters[i - 1], letters[i + 1]].filter(Boolean) as Letter[]
    const chooseSymbol = (i: number) => {
        const L = letters[i]!
        // Dither picks a sparse level, so hovered letters break up into dots.
        const from = cfg.mask ? L.pool.slice(0, 4) : Math.random() < WILD ? L.pool : L.pool.slice(0, NEAREST)
        const avoid = [L.shown, ...near(i).map((n) => n.shown)]
        const ok = from.filter((s) => !avoid.includes(s))
        return pick(ok.length ? ok : from)
    }
    const chooseColor = (i: number) => {
        const colors = opts.colors()
        if (!cfg.tint || !colors.length) return null
        const avoid = [letters[i]!.color, ...near(i).map((n) => n.color)]
        const ok = colors.filter((c) => !avoid.includes(c))
        return pick(ok.length ? ok : colors)
    }

    // ---- Playing a sequence of frames; a newer sequence cancels an older one ----
    const play = (i: number, frames: Frame[], wait: number) => {
        const L = letters[i]!
        const token = ++L.token
        frames.forEach((f, k) =>
            later(() => {
                if (L.token !== token) return
                const ch = f === PICK ? chooseSymbol(i) : f
                show(L, ch, ch ? chooseColor(i) : null)
            }, wait + k * STEP_MS)
        )
    }
    const scramble = (i: number) => {
        letters[i]!.target = "scrambled"
        play(i, [PICK], rand(IN_MS))
    }
    const release = (i: number) => {
        const L = letters[i]!
        if (L.target === "plain" && L.shown === null) return
        L.target = "plain"
        // Dither fills back in through the denser levels; other variants just snap back.
        const at = cfg.mask && L.shown ? cfg.pool.indexOf(L.shown) : -1
        const steps: Frame[] = at >= 0 ? cfg.pool.slice(at + 1) : []
        play(i, [...steps, null], rand(OUT_MS))
    }

    // ---- Boot: letters arrive in reading order and settle on the real text ----
    let booting = opts.boot && letters.length > 0
    if (booting) {
        const n = letters.length
        // Dither fills in sparse → solid; the others flicker through 2–3 symbols. Then the real letter.
        const flickers: Frame[] = Math.random() < 0.5 ? [PICK, PICK] : [PICK, PICK, PICK]
        const frames: Frame[] = [...(cfg.mask ? cfg.pool : flickers), null]
        letters.forEach((L, i) => {
            // Curve of 1.5: arrivals start close together and spread out, so it lands gently.
            const at = opts.duration * Math.pow(n > 1 ? i / (n - 1) : 0, 1.5)
            later(() => {
                if (cfg.mask) setDither(L.glyph, cfg.pool[0]!) // dots first, so the solid letter never flashes
                L.glyph.style.opacity = "1"
                L.glyph.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" })
            }, at)
            play(i, frames, at)
        })
        later(() => (booting = false), opts.duration + frames.length * STEP_MS + 100)
    }

    // ---- Pointer: a small zone wakes the text, a wider one decides what scrambles ----
    let awake = false
    let last: { x: number; y: number } | null = null
    let pending: PointerEvent | null = null
    let raf = 0
    let size = 16

    // Letter centres relative to the root, read once per hover instead of on every move.
    const cache = () => {
        size = parseFloat(getComputedStyle(root).fontSize) || 16
        const r = root.getBoundingClientRect()
        for (const L of letters) {
            const b = L.box.getBoundingClientRect()
            L.cx = b.left - L.shift + b.width / 2 - r.left
            L.cy = b.top + b.height / 2 - r.top
        }
    }
    const inside = (L: Letter, x: number, y: number, z: Zone) => Math.abs(x - L.cx) / size < z.x && Math.abs(y - L.cy) / size < z.y
    const releaseAll = () => {
        awake = false
        last = null
        letters.forEach((_, i) => release(i))
    }
    const update = () => {
        raf = 0
        const e = pending
        if (!e || booting) return
        const r = root.getBoundingClientRect()
        const x = e.clientX - r.left
        const y = e.clientY - r.top
        if (!awake) {
            if (!letters.some((L) => inside(L, x, y, WAKE))) return
            awake = true
        } else if (!letters.some((L) => inside(L, x, y, REACH))) {
            return releaseAll()
        }
        // Symbols only redraw every few pixels of travel, so they calm down when you slow down.
        const redraw = !last || Math.hypot(e.clientX - last.x, e.clientY - last.y) >= REDRAW
        if (redraw) last = { x: e.clientX, y: e.clientY }
        letters.forEach((L, i) => {
            if (!inside(L, x, y, REACH)) release(i)
            else if (L.target === "plain" || redraw) scramble(i)
        })
    }
    // Many pointer events can arrive per frame; handle only the latest one.
    const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return
        pending = e
        if (!raf) raf = requestAnimationFrame(update)
    }
    const onEnter = () => cache()
    const onLeave = () => {
        pending = null
        releaseAll()
    }
    cache()
    root.addEventListener("pointerenter", onEnter)
    root.addEventListener("pointermove", onMove)
    root.addEventListener("pointerleave", onLeave)

    return () => {
        root.removeEventListener("pointerenter", onEnter)
        root.removeEventListener("pointermove", onMove)
        root.removeEventListener("pointerleave", onLeave)
        timers.forEach(clearTimeout)
        if (raf) cancelAnimationFrame(raf)
        glide?.stop()
        for (const L of letters) {
            L.glyph.textContent = L.ch
            L.glyph.style.color = ""
            L.glyph.style.fontSize = ""
            L.glyph.style.opacity = "1"
            setDither(L.glyph, null)
            L.box.style.transform = ""
        }
    }
}
