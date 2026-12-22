/**
 * Color math on packed `0xRRGGBB` ints (`@lucefold/plugin-sdk/gpu` paints
 * carry them): OKLab and HSL conversion, mixing, lightness, luma and CSS strings, and
 * whether the theme is dark. This module owns the channel math; the
 * paint-level helpers in `/gpu` (`gpuWidgetPaintToCss`,
 * `mixGpuWidgetPaints`) apply it to a paint's color and alpha.
 */
import type { GpuWidgetTokens } from "./gpu.js";
export interface HslColor {
    /** Degrees 0..360. */
    h: number;
    s: number;
    l: number;
}
/** OKLab perceptual lightness (0..1) and opponent axes a/b. */
export interface Oklab {
    L: number;
    a: number;
    b: number;
}
export declare function srgbChannelToLinear(channel: number): number;
/** Linear relative luminance for an opaque sRGB color. */
export declare function relativeLuminance(color: number): number;
/** WCAG 2 contrast ratio of two opaque packed colors (1..21). */
export declare function contrastRatio(first: number, second: number): number;
/** Björn Ottosson's reference conversion, from a packed sRGB color. */
export declare function colorToOklab(color: number): Oklab;
/** Converts OKLab back to a packed 0xRRGGBB int (channels clamp to 0..255). */
export declare function oklabToColorInt(lab: Oklab): number;
/** The largest factor in [0, 1] of the tint (a, b) that keeps lightness `L` inside sRGB. */
export declare function gamutChromaFactor(L: number, a: number, b: number): number;
/** Move to an OKLab lightness, retaining hue and fitting chroma to sRGB. */
export declare function toneAt({ a, b }: Oklab, lightness: number, maxChroma?: number): number;
/** Packed sRGB tones for opaque materials. Use ink and muted over base or
 * mid, and print over paper. Interactive marks use the theme's accent roles. */
export interface GpuMaterialColors {
    readonly base: number;
    readonly mid: number;
    readonly tint: number;
    readonly reflection: number;
    readonly flare: number;
    readonly ink: number;
    readonly muted: number;
    readonly paper: number;
    readonly print: number;
}
/** Project the source color into material roles independently of control contrast. */
export declare function materialColors(color: number, mode: GpuWidgetTokens["mode"]): GpuMaterialColors;
export declare function rgbToHsl(color: number): HslColor;
export declare function hslToRgb({ h, s, l }: HslColor): number;
/** `color` with its hue turned by `hueShift` degrees and its saturation
 *  and lightness set (each 0..1) where given. */
export declare function adjustColor(color: number, options: {
    hueShift?: number;
    lightness?: number;
    saturation?: number;
}): number;
/** HSL lightness, 0..1 (the `l` of `rgbToHsl`, without the hue math). */
export declare function colorLightness(color: number): number;
/** Perceived brightness, 0..1: Rec. 709 weights on the sRGB channels. */
export declare function colorLuma(color: number): number;
/** `from` moved toward `to` by `t` (clamped to 0..1), per channel. */
export declare function mixColors(from: number, to: number, t: number): number;
/** A packed color as a CSS `rgba()` string, alpha clamped to 0..1. */
export declare function colorToCss(color: number, alpha?: number): string;
/** Whether the theme is dark: its resolved `mode`, the one test for every
 *  face and the stage (elevation light, frost, selection effects, icon
 *  filters) and the same answer the host's own styles follow. */
export declare function isDarkTheme(tokens: Pick<GpuWidgetTokens, "mode">): boolean;
/** The elevation light's share on a light theme ({@link elevationLightAlpha}). */
export declare const LIGHT_GROUND_LIGHT_GAIN = 0.2;
/**
 * Elevation light (ADR-0041): a raised surface lightens toward white, the way
 * the dark-theme elevation overlay reads height — a higher surface sits closer
 * to the light. On a dark ground a shadow has nothing left to darken, so this,
 * not the shadow, is what makes a step readable there. Overlay alpha
 * (4.5·ln(h/2 + 1) + 2)/100 for a height h > 0 (the overlay curve with one
 * elevation unit per 2 px: 8 px ≈ 9 %, 20 px ≈ 13 %, 80 px ≈ 19 %,
 * 120 px ≈ 20 %), 0 flush. On a light theme (`dark` false: {@link isDarkTheme})
 * the surfaces are near white already and the shadow carries the step, so the
 * same curve runs at {@link LIGHT_GROUND_LIGHT_GAIN}: a trace that keeps a
 * tinted surface from reading flat, never a wash. Apply it as
 * `color + (1 − color)·alpha` on straight sRGB, alpha kept.
 */
export declare function elevationLightAlpha(heightPx: number, dark?: boolean): number;
