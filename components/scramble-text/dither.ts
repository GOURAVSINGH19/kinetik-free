// Ordered (Bayer) dithering applied to the real letter as a CSS mask. The glyph never changes,
// so nothing reflows: only how many of its pixels show changes, from sparse dots to solid.

// 4×4 Bayer matrix: the order in which pixels switch on as coverage rises.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

/** Levels used by the effect, sparse → nearly solid (out of 16 pixels per tile). */
export const DITHER_LEVELS = ["2", "4", "6", "8", "10", "12", "14"]

/** One dither pixel. Scales with the font, but never below 1.5px so it stays visible. */
const PIXEL = "max(1.5px, 0.045em)"
export const DITHER_TILE = `calc(4 * ${PIXEL}) calc(4 * ${PIXEL})`

const cache = new Map<string, string>()

/** A mask showing `level` of every 16 pixels, as a tiny tiling SVG. */
export function ditherMask(level: string) {
    let url = cache.get(level)
    if (!url) {
        const on = Number(level)
        const rects = BAYER.map((b, i) => (b < on ? `<rect x='${i % 4}' y='${Math.floor(i / 4)}' width='1' height='1'/>` : "")).join("")
        const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 4' shape-rendering='crispEdges'>${rects}</svg>`
        url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
        cache.set(level, url)
    }
    return url
}

/** Apply (or clear, with null) a dither level on a glyph. */
export function setDither(glyph: HTMLElement, level: string | null) {
    const s = glyph.style
    if (!level) {
        for (const p of ["mask-image", "-webkit-mask-image", "mask-size", "-webkit-mask-size", "mask-position", "-webkit-mask-position"]) s.removeProperty(p)
        return
    }
    const image = ditherMask(level)
    // Shift the grid by a random pixel each time, so the dots shimmer instead of sitting still.
    const pos = `calc(${Math.floor(Math.random() * 4)} * ${PIXEL}) calc(${Math.floor(Math.random() * 4)} * ${PIXEL})`
    s.setProperty("mask-image", image)
    s.setProperty("-webkit-mask-image", image)
    s.setProperty("mask-size", DITHER_TILE)
    s.setProperty("-webkit-mask-size", DITHER_TILE)
    s.setProperty("mask-position", pos)
    s.setProperty("-webkit-mask-position", pos)
}
