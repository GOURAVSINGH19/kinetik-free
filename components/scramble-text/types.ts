export type ScrambleVariant = "symbols" | "emoji" | "dither"

export type Zone = { x: number; y: number }

/** One letter and everything the engine knows about it. */
export type Letter = {
    /** The real character. */
    ch: string
    /** .c: the box that slides sideways. */
    box: HTMLSpanElement
    /** .g: the glyph that hops and swaps. */
    glyph: HTMLSpanElement
    /** Width of the real letter in px. */
    width: number
    /** Symbols this letter can turn into, best fit first. */
    pool: string[]
    /** What it shows now (null = the real letter). */
    shown: string | null
    color: string | null
    /** Where it is heading. Lets the pointer code ask "already scrambling?" */
    target: "plain" | "scrambled"
    /** Bumped on every new change; scheduled steps from an older one are dropped. */
    token: number
    // Glide (FLIP) state.
    lastX: number | null
    lastY: number | null
    shift: number
    // Centre relative to the root, cached for the pointer code.
    cx: number
    cy: number
}

export type EngineOptions = {
    variant: ScrambleVariant
    boot: boolean
    /** Boot reveal length in ms. */
    duration: number
    /** Read on every change, so new colours apply without a restart. */
    colors: () => string[]
}
