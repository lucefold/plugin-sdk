/**
 * Color math on packed `0xRRGGBB` ints (`@luce/plugin-sdk/gpu` paints
 * carry them): HSL conversion, mixing, lightness, luma and CSS strings, and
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
