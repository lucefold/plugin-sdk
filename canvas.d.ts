/**
 * Canvas2D helpers for GPU widget faces (`@lucefold/plugin-sdk/gpu`): the
 * token font stack, text measuring, fitting, wrapping and morphing,
 * rounded-rect paths, the media scrim, offscreen layer surfaces and cached
 * stable layers, static skins, the card radius, paint-time hit regions and the transient
 * notice chip. The official widgets and the host's unavailable face draw
 * with them; any widget may. A face paints its content only: the host draws
 * the card under it, with every host state (hover, selection, drop target).
 */
import { hitTestRegions, toLocalPoint, type Disposable, type GpuWidgetContext, type GpuWidgetPaint, type GpuWidgetTokens, type HitRegion, type TextMorph } from "./gpu.js";
import { canCreateDrawingCanvas, createDrawingCanvas } from "./drawingCanvas.js";
export { canCreateDrawingCanvas, createDrawingCanvas };
export { hitTestRegions, toLocalPoint, type HitRegion };
export { compileStaticSkin, createStaticSkin, readNinePatchGuides, importNinePatch, matchRepeats, checkRepeats, type StaticSkinSpec, type StaticSkin, type StaticSkinPlan } from "./static-skin.js";
/** The faces after a theme's first family, shared by every text surface:
 *  the DOM's `--luce-font-sans`, widget faces and the scene's SDF text.
 *  A missing first family falls back to the same face everywhere. Chromium
 *  resolves Windows 11's variable UI face only by its optical-size names
 *  ("Segoe UI Variable Text" / "Display"), never as "Segoe UI Variable". */
export declare const FONT_FALLBACK_STACK = "\"Segoe UI Variable Text\", \"Segoe UI\", system-ui, sans-serif";
/** A CSS font-family list: `family`, then the shared fallback stack. */
export declare function fontFamilyStack(family: string): string;
export declare function widgetFont(tokens: GpuWidgetTokens, sizePx: number, weight: number): string;
/** Text width in the current font; headless contexts (no or zero metrics)
 *  fall back to an average glyph width so layouts stay meaningful in tests. */
export declare function measureCanvasText(c: CanvasRenderingContext2D, value: string): number;
/** `value` cut to fit `maxWidth` with a trailing ellipsis (at least one
 *  character kept). Binary search on the kept prefix: O(log n) measurements,
 *  which matters for text repainted at display rate. */
export declare function ellipsizeCanvasText(c: CanvasRenderingContext2D, value: string, maxWidth: number): string;
/** `text` ellipsized to `maxWidth` in the current font; null when not even
 *  one character and the ellipsis fit. */
export declare function fitText(c: CanvasRenderingContext2D, text: string, maxWidth: number): string | null;
/** Greedy wrap in the current font into at most `maxLines` lines (words when
 *  the text has spaces, characters otherwise, as in CJK); the last allowed
 *  line is ellipsized. */
export declare function wrapLines(c: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[];
/** The largest whole-px font size from `size` down to `minSize` at which
 *  `text` fits `maxWidth` in `font(size)`, the text ellipsized when even the
 *  smallest is too wide. Leaves the context on the chosen font. */
export declare function fitFontSize(c: CanvasRenderingContext2D, text: string, maxWidth: number, size: number, minSize: number, font: (size: number) => string): {
    text: string;
    size: number;
    font: string;
};
/** Fills a morph (`createTextMorphs`, `/widget-motion`) in the current font,
 *  fill and alignment: the old text slides up by `travel` and fades while
 *  the new one arrives from below; with `maxWidth` each is ellipsized to it. */
export declare function fillMorphText(c: CanvasRenderingContext2D, morph: TextMorph, x: number, y: number, maxWidth?: number, travel?: number): void;
export interface RollingTextOptions {
    /** Alignment of the whole string at `x` (default "left"). */
    align?: "left" | "center" | "right";
    /** The font size, px: the height of each character's window. */
    size: number;
    /** How far a character rolls, px (default 0.72 of `size`). */
    travel?: number;
    /** +1: the new character arrives from below (counting up); -1: from above. */
    direction?: 1 | -1;
    /** Cross-fade in place, no travel and no window: the silhouette pass of an
     *  elevation shadow (a clip would also clip the cast shadow away). */
    flat?: boolean;
}
/**
 * Fills `morph` character by character in the current font and fill, the
 * way a mechanical counter turns: a character that changed rolls through
 * its own window (the old one leaves, the new one arrives), the rest stand
 * still. Characters are always set one by one, so nothing shifts when a
 * roll starts or ends. A hand-over between strings of different lengths
 * cross-slides as a whole. Returns the string's width.
 */
export declare function fillRollingText(c: CanvasRenderingContext2D, morph: TextMorph, x: number, y: number, options: RollingTextOptions): number;
/** Begins a new path holding one rounded rect, its radius clamped to half the
 *  shorter side (and to zero for an empty rect). */
export declare function roundedRectPath(c: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void;
/** Media-legibility scrim (content overlay, not theme chrome): the black that
 *  darkens photos and video frames under text and controls. */
export declare const MEDIA_SCRIM: GpuWidgetPaint;
/** Media ink (content overlay, not theme chrome): the white of text,
 *  glyphs and highlights drawn straight on photos, video frames and the
 *  scrim, whatever the theme. */
export declare const MEDIA_INK: GpuWidgetPaint;
export type LayerSurface = OffscreenCanvas | HTMLCanvasElement;
export type LayerContext2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/**
 * A part of the face redrawn every frame that rarely changes (shadowed text,
 * glass buttons): drawn straight while it changes, and from a cached raster
 * once the same key comes back on the next paint. The cache covers `rect`
 * snapped out to device pixels, so the blit lands pixel for pixel.
 */
export interface StableLayer {
    key: string | null;
    surface: LayerSurface | null;
    x: number;
    y: number;
    width: number;
    height: number;
}
export declare function createStableLayer(): StableLayer;
export declare function releaseStableLayer(layer: StableLayer): void;
/** An offscreen drawing surface of `width` × `height` device px (rounded up,
 *  at least 1): an `OffscreenCanvas` where there is one, else a detached
 *  canvas element; null where neither exists (headless hosts). */
export declare function createLayerSurface(width: number, height: number): LayerSurface | null;
/**
 * Paint a layer through its cache. `key` must capture everything `paint`
 * draws (null: the layer is changing, always draw straight). `paint` draws
 * in card px into whichever context it is given; the target's transform is
 * the card's dpr transform.
 */
export declare function drawStableLayer(target: CanvasRenderingContext2D, layer: StableLayer, key: string | null, rect: {
    x: number;
    y: number;
    width: number;
    height: number;
}, dpr: number, paint: (g: LayerContext2D) => void): void;
/** A card's corner radius: the theme radius, capped at a quarter of the
 *  shorter side so a small card keeps straight edges between its corners.
 *  The scene's cards (and the clip it lays over a widget face) round by it. */
export declare function cardCornerRadius(radius: number, width: number, height: number): number;
/** The corner radius of a scene card: the small theme radius under the
 *  `cardCornerRadius` law. The host draws every content card itself — its
 *  surface, border, light and shadow — rounds it by this and clips a widget
/**
 * The corner radius a widget face draws at, in px (`tokens.radiusSmall`,
 * clamped to half the card's shorter side). The host already clips the
 * face to it, so a face paints only its content; an outline that follows
 * the card's edge rounds by this. */
export declare function widgetCardRadius(tokens: GpuWidgetTokens, width: number, height: number): number;
/** A short message in a scrim pill that fades in, holds, then fades out. */
export interface WidgetNotice extends Disposable {
    /** The message on screen (also while it fades out), or null. */
    readonly text: string | null;
    show(text: string): void;
    /** Paints the chip centred on `centerX`, its top edge at `top`. */
    paint(c: CanvasRenderingContext2D, place: {
        centerX: number;
        top: number;
        maxWidth: number;
    }): void;
}
/** The chip fades in and out on a critically damped spring; the hold is a
 *  single delay, so a shown-but-steady notice costs zero frames. Reduced
 *  motion and a hidden card snap. Owned by the context (`ctx.own`). */
export declare function createWidgetNotice(ctx: GpuWidgetContext): WidgetNotice;
