/**
 * SDF text pipeline (`@lucefold/plugin-sdk/text`) — crisp, resolution-independent
 * text for widget canvases.
 *
 * The desktop and widgets share glyph metrics, rasterization and distance
 * fields. The painter draws into the widget's own 2D canvas.
 *
 * Why SDF instead of plain `fillText`:
 * - Bake once per (character, family, weight) at a fixed 32px em, render at
 *   any size/DPR afterwards — resizing a widget or changing DPR never
 *   re-rasterizes glyphs, and edges keep the same analytic 1px box-filter AA
 *   (`luceCoverage` equivalent) at every scale.
 * - The distance field derives outline/glow/weight-bias for free, so
 *   decorative text needs no shadowBlur (which is slow and resolution-bound).
 * - Character-grid painters (ASCII art) draw cached per-glyph sprites, so a
 *   full frame of glyphs costs one `drawImage` per cell.
 *
 * Pipeline stages:
 *   1. bake   — canvas `fillText` at 4x of a 32px em, alpha → signed distance
 *               field (Felzenszwalb-Huttenlocher EDT), packed to bytes,
 *               box-downsampled back (sub-texel edge accuracy).
 *   2. layout — pen-advance layout using the bake-time metrics.
 *   3. render — per-pixel coverage from the field (1px exact-average ramp,
 *               plus optional weight bias / outline / glow), composited once
 *               per run into a cache canvas; redraws are a single drawImage.
 *
 * The pure stages (1's math and 3's compositor) are DOM-free and unit-tested
 * in Node; only the glyph rasterization and the final blit touch a canvas.
 */
/** Glyphs bake at a fixed em size regardless of draw size. */
export declare const SDF_TEXT_BAKE_PX = 32;
/** Distance-field reach on either side of a glyph edge, in bake px. */
export declare const SDF_TEXT_SPREAD_PX = 6;
/** Rasterize at 4x and box-downsample the field back for sub-texel edges. */
export declare const SDF_TEXT_SUPERSAMPLE = 4;
/** Cell padding beyond the measured glyph box (spread + safety), in bake px. */
export declare const SDF_TEXT_GLYPH_PADDING_PX: number;
/** Bake-time glyph cell height, in bake px: 1.65 em plus padding above and
 *  below. Every glyph cell shares it, so runs line up on the text middle. */
export declare const SDF_TEXT_GLYPH_CELL_HEIGHT_PX: number;
/**
 * Compute signed distances (positive outside, negative inside, in source
 * pixels) from a coverage bitmap. `alpha` is one byte per pixel; samples at
 * or above 50% coverage count as inside.
 */
export declare function computeSignedDistances(alpha: Uint8ClampedArray, width: number, height: number): Float32Array;
/**
 * Quantize signed distances into the single-channel encoding shared with the
 * main-line atlas: 0.5 sits on the artwork edge, 1.0 is `spreadPx` or deeper
 * inside, 0.0 is `spreadPx` or farther outside.
 */
export declare function packSdfToBytes(signedDistances: Float32Array, spreadPx: number): Uint8Array;
/** One-shot helper: coverage alpha in, packed SDF bytes out. */
export declare function computeSdfField(alpha: Uint8ClampedArray, width: number, height: number, spreadPx: number): Uint8Array;
/**
 * Box-downsample a packed SDF field by an integer factor. Averaging the
 * linear distance encoding preserves the edge position. Dimensions must
 * divide evenly.
 */
export declare function downsampleSdfBox(field: Uint8Array, width: number, height: number, factor: number): {
    data: Uint8Array;
    width: number;
    height: number;
};
/**
 * Coverage from a packed field sample. `distance01` is the bilinear field
 * sample (0.5 on the edge, 1 deep inside, 0 far outside); `devicePxPerBakePx`
 * converts bake px to output device px; `biasPx` dilates the edge outward in
 * device px (the main line's `uTextBias` — small text keeps weight). The ramp
 * is exactly 1 output device px wide: brightness equals true pixel coverage
 * of the step edge.
 */
export declare function sdfTextCoverage(distance01: number, devicePxPerBakePx: number, biasPx?: number, spreadPx?: number): number;
export interface SdfTextColor {
    r: number;
    g: number;
    b: number;
}
/** Accepts 0xRRGGBB, "#rgb"/"#rrggbb", or {r,g,b} / {red,green,blue}. */
export type SdfTextColorInput = number | string | {
    r: number;
    g: number;
    b: number;
} | {
    red: number;
    green: number;
    blue: number;
};
export declare function normalizeSdfTextColor(input: SdfTextColorInput): SdfTextColor;
/**
 * One baked glyph: the packed distance field of its cell plus metrics in em
 * units (1 em = SDF_TEXT_BAKE_PX cell px), so one bake serves every draw size.
 */
export interface SdfTextGlyphCell {
    /** Packed SDF bytes, `cellWidth * cellHeight`, 0.5 on the edge. */
    field: Uint8Array;
    cellWidth: number;
    cellHeight: number;
    /** Pen advance / em. */
    advanceEm: number;
    /** Cell left edge relative to the pen position / em (negative: padding). */
    offsetXEm: number;
    /** Cell height / em (the cell is vertically centered on the text middle). */
    cellHeightEm: number;
}
export interface SdfTextComposeOptions {
    /** Output font size in DEVICE px (CSS px x pixelRatio). */
    fontSize: number;
    fill: SdfTextColor;
    /** 0..1, multiplies every layer. */
    alpha?: number;
    /** Band outside the glyph edge, in device px. */
    outline?: {
        color: SdfTextColor;
        widthPx: number;
    };
    /** Exponential falloff outside the glyph edge; radius in device px. */
    glow?: {
        color: SdfTextColor;
        radiusPx: number;
        intensity?: number;
    };
    /** Edge dilation in device px (small-size weight compensation). */
    weightBiasPx?: number;
}
export interface SdfTextComposedRun {
    /** RGBA bytes, `width * height * 4`. */
    data: Uint8ClampedArray;
    width: number;
    height: number;
    /** Device px from the pen origin (left-aligned pen, vertical middle) to the
     *  image's top-left corner — blit at `(penX - originX, middleY - originY)`. */
    originX: number;
    originY: number;
    /** Total pen advance in device px. */
    advance: number;
}
/**
 * Compose a glyph run into an RGBA bitmap (DOM-free). Glyphs are laid out on
 * a left-aligned pen with the run vertically centered on the text middle —
 * the same convention as the main-line `updateTextGeometry`.
 */
export declare function composeSdfTextRun(glyphs: readonly SdfTextGlyphCell[], options: SdfTextComposeOptions): SdfTextComposedRun;
export interface SdfTextStyle {
    fontFamily: string;
    fontWeight?: number | string;
    fontStyle?: string;
}
export type SdfTextCanvasFactory = (width: number, height: number) => HTMLCanvasElement;
/** CSS font shorthand of a bake style at `px`. */
export declare function sdfTextFont(style: SdfTextStyle, px: number): string;
/** Measure one glyph at the bake em: its pen advance and its padded cell
 *  width, both in bake px. */
export declare function measureSdfTextGlyph(ctx: CanvasRenderingContext2D, character: string, style: SdfTextStyle): {
    advancePx: number;
    cellWidth: number;
};
/** The alpha channel of an RGBA image, one byte per pixel. */
export declare function imageAlphaPlane(image: ImageData): Uint8ClampedArray;
/**
 * Rasterize one glyph cell's coverage at `SDF_TEXT_SUPERSAMPLE`x into `ctx`,
 * which the caller has sized to `cellWidth * ss` by
 * `SDF_TEXT_GLYPH_CELL_HEIGHT_PX * ss` and cleared. The pen sits at the left
 * padding on the vertical middle. Returns the coverage alpha plane, ready
 * for `computeSdfField` with a spread of `SDF_TEXT_SPREAD_PX * ss`.
 */
export declare function rasterizeSdfTextGlyph(ctx: CanvasRenderingContext2D, character: string, style: SdfTextStyle, cellWidth: number): Uint8ClampedArray;
export interface SdfTextPainterOptions {
    /** Injectable for tests. Defaults to the host drawing canvas factory.
     *  When no drawing canvas is available the painter degrades to a no-op with
     *  `available === false` (mock hosts, Node tests). */
    createCanvas?: SdfTextCanvasFactory;
    /** Max cached glyph cells (LRU). Default 512. */
    maxGlyphCells?: number;
    /** Max cached composed runs (LRU). Default 128. */
    maxRuns?: number;
}
export interface SdfTextDrawOptions {
    /** Pen x in CSS px (align-relative). */
    x: number;
    /** Vertical middle of the text in CSS px (main-line middle-baseline convention). */
    y: number;
    /** Font size in CSS px. */
    fontSize: number;
    color: SdfTextColorInput;
    /** 0..1, default 1. */
    alpha?: number;
    align?: "left" | "center" | "right";
    /** Device-px ratio of the target surface; defaults to the ctx2d transform scale. */
    pixelRatio?: number;
    /** Edge dilation in CSS px (keeps small text weight — the main line's uTextBias). */
    weightBiasPx?: number;
    /** Band outside the glyph edge, width in CSS px. */
    outline?: {
        color: SdfTextColorInput;
        width: number;
    };
    /** Exponential falloff outside the edge, radius in CSS px. */
    glow?: {
        color: SdfTextColorInput;
        radius: number;
        intensity?: number;
    };
}
export interface SdfTextSpriteOptions {
    fontSize: number;
    color: SdfTextColorInput;
    alpha?: number;
    pixelRatio?: number;
    weightBiasPx?: number;
}
/**
 * A cached single-glyph sprite for character-grid painting (ASCII art).
 * Blit with:
 *   `ctx.drawImage(sprite.canvas, penX - sprite.originX, middleY - sprite.originY, sprite.width, sprite.height)`
 * where `penX` is the glyph's pen position (e.g. cell center minus advance/2)
 * and all returned dimensions are CSS px.
 */
export interface SdfTextSprite {
    canvas: HTMLCanvasElement;
    originX: number;
    originY: number;
    width: number;
    height: number;
    /** Pen advance in CSS px — use it to center the glyph in its grid cell. */
    advance: number;
}
export interface SdfTextPainter {
    /** False when no drawing canvas exists (mock hosts, Node); draws become no-ops
     *  and measures return monospace fallbacks. */
    readonly available: boolean;
    measure(text: string, style: SdfTextStyle, fontSize: number): {
        width: number;
        height: number;
    };
    /** Uniform character-grid cell: max advance / max height over `sample`
     *  (defaults to the ASCII-art charset plus wide latin) at `fontSize` CSS px. */
    measureGridCell(style: SdfTextStyle, fontSize: number, sample?: string): {
        width: number;
        height: number;
    };
    draw(ctx2d: CanvasRenderingContext2D, text: string, style: SdfTextStyle, options: SdfTextDrawOptions): void;
    glyphSprite(character: string, style: SdfTextStyle, options: SdfTextSpriteOptions): SdfTextSprite | null;
    /** Drop this painter's caches (widget dispose / hot-swap); glyph fields
     *  shared by the document's painters stay. */
    dispose(): void;
}
export declare function createSdfTextPainter(options?: SdfTextPainterOptions): SdfTextPainter;
