// Measuring with a canvas: it kerns like the browser does, and it never depends on what a
// glyph is showing right now, so it is safe to re-run at any time (e.g. when fonts load).

let ctx: CanvasRenderingContext2D | null | undefined

export function textMetrics(root: HTMLElement) {
    ctx ??= document.createElement("canvas").getContext("2d")
    const s = getComputedStyle(root)
    const size = parseFloat(s.fontSize) || 16
    const spacing = parseFloat(s.letterSpacing) || 0 // "normal" → 0
    if (ctx) ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
    const advance = (text: string) => (ctx ? ctx.measureText(text).width : size * 0.6 * text.length)
    return { size, spacing, advance }
}

const em = (px: number, size: number) => `${(px / size).toFixed(4)}em`

/**
 * Puts back the kerning that separate boxes lose, then locks widths in em:
 * - every word, so a symbol never pushes a word onto another line (text-wrap: balance stays put)
 * - every box too when `lockBoxes`, so a fitted symbol never moves its neighbours
 */
export function measure(root: HTMLElement, lockBoxes: boolean) {
    const { size, spacing, advance } = textMetrics(root)
    for (const word of root.querySelectorAll<HTMLSpanElement>("[data-scr-w]")) {
        const boxes = Array.from(word.querySelectorAll<HTMLSpanElement>("[data-scr-c]"))
        let total = 0
        boxes.forEach((box, i) => {
            const ch = box.dataset.ch ?? ""
            const own = advance(ch) + spacing
            const next = boxes[i + 1]?.dataset.ch
            const kern = next ? advance(ch + next) - advance(ch) - advance(next) : 0
            box.style.marginRight = kern ? em(kern, size) : ""
            box.style.width = lockBoxes ? em(own, size) : ""
            total += own + kern
        })
        word.style.width = em(total, size)
    }
}
