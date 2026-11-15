import type { Letter } from "./types"

const DRIFT = 0.25 // share of the remaining gap closed each frame

/**
 * FLIP glide. When a box's real position changes, push it straight back to where it was, then
 * close the gap a little every frame. offsetLeft ignores transforms, so no undo is needed before
 * measuring. The loop sleeps after a few still frames, so idle text costs nothing.
 */
export function createGlide(letters: Letter[]) {
    let raf = 0
    let quiet = 0

    const sync = () => {
        for (const L of letters) {
            L.lastX = L.box.offsetLeft
            L.lastY = L.box.offsetTop
        }
    }

    const frame = () => {
        for (const L of letters) {
            // All reads first…
            const x = L.box.offsetLeft
            const y = L.box.offsetTop
            if (y !== L.lastY) L.shift = 0 // moved to another line: don't slide across the page
            else if (L.lastX !== null && x !== L.lastX) L.shift -= x - L.lastX
            L.lastX = x
            L.lastY = y
        }
        let moving = false
        for (const L of letters) {
            // …then all writes, so layout is computed once per frame.
            L.shift *= 1 - DRIFT
            if (Math.abs(L.shift) < 0.05) L.shift = 0
            else moving = true
            L.box.style.transform = L.shift ? `translateX(${L.shift.toFixed(2)}px)` : ""
        }
        quiet = moving ? 0 : quiet + 1
        raf = quiet < 6 ? requestAnimationFrame(frame) : 0
    }

    sync()
    return {
        kick() {
            quiet = 0
            if (!raf) raf = requestAnimationFrame(frame)
        },
        stop() {
            if (raf) cancelAnimationFrame(raf)
            raf = 0
        },
    }
}
