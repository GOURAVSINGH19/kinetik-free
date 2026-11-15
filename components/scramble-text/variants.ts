import { DITHER_LEVELS } from "./dither"
import type { ScrambleVariant } from "./types"

export type VariantConfig = {
    /** What a letter can turn into. */
    pool: string[]
    /**
     * true: the symbol shrinks to fit the letter's own box, so nothing around it moves.
     * false: the box takes the symbol's width and neighbours glide out of the way.
     */
    fit: boolean
    /** Apply the colour palette. Emoji already have colour. */
    tint: boolean
    /**
     * Keep the real letter and dither it with a mask instead of swapping characters.
     * The pool is then dither levels, sparse → solid: reveal climbs it, release finishes it.
     */
    mask?: boolean
}

export const VARIANTS: Record<ScrambleVariant, VariantConfig> = {
    symbols: {
        pool: ["#", "%", "&", "*", "+", "=", "/", "?", "!", "@", "$", "<", ">", "~"],
        fit: false,
        tint: true,
    },
    emoji: {
        // Single code points only: ZWJ sequences render as several glyphs in some fonts.
        pool: ["✨", "🔥", "⚡", "🌈", "🎯", "💫", "🍀", "🎨", "🚀", "💥", "🌀", "⭐"],
        fit: true,
        tint: false,
    },
    dither: {
        pool: DITHER_LEVELS,
        fit: true,
        tint: true,
        mask: true,
    },
}

export const DEFAULT_COLORS = ["#f97316", "#8b5cf6", "#06b6d4", "#22c55e", "#ec4899", "#eab308"]
