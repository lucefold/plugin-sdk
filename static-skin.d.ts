type Mode = "stretch" | "mirror" | "round";
type Band = readonly [start: number, end: number, mode: Mode];
type Rect = [left: number, top: number, right: number, bottom: number];
/** Coordinates are source pixels, excluding the optional nine-patch border.
 *  Ordered half-open bands resize; the gaps between them stay fixed. */
export interface StaticSkinSpec {
    readonly size: readonly [width: number, height: number];
    readonly pixelRatio: number;
    readonly x: readonly Band[];
    readonly y: readonly Band[];
    readonly content: Readonly<Rect>;
}
interface Step {
    from: number;
    to: number;
    start: number;
    end: number;
    join: boolean;
}
interface AxisPlan {
    steps: Step[];
    guides: [start: number, end: number, mode: Mode, count: number][];
    pixels: number;
}
/** Width, height and content are CSS pixels. Step from/to are source pixels
 *  (descending for reflections); start/end and guides are device pixels. */
export interface StaticSkinPlan {
    width: number;
    height: number;
    pixelWidth: number;
    pixelHeight: number;
    dpr: number;
    flip: boolean;
    x: AxisPlan;
    y: AxisPlan;
    content: Rect;
}
interface Geometry {
    minWidth: number;
    minHeight: number;
    insets(flip?: boolean): {
        left: number;
        right: number;
        top: number;
        bottom: number;
    };
    layout(width: number, height: number, options?: {
        dpr?: number;
        flip?: boolean;
    }): StaticSkinPlan;
}
interface RepeatIssue {
    axis: "x" | "y";
    index: number;
    /** Half-open range along the perpendicular source axis. */
    range: [number, number];
}
export interface StaticSkin extends Geometry {
    inspect(): RepeatIssue[];
    /** Paint in device pixels, without a second DPR transform. */
    paint(context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, plan: StaticSkinPlan): void;
}
/** Validate a rule and compile its layout without loading an image or Canvas. */
export declare function compileStaticSkin(spec: StaticSkinSpec): Geometry;
type Pixels = {
    width: number;
    height: number;
    data: Uint8ClampedArray;
};
type RepeatSpec = Pick<StaticSkinSpec, "x" | "y" | "pixelRatio"> | StaticSkinSpec;
/** Match round bands in-place, horizontally then vertically. */
export declare function matchRepeats(image: Pixels, spec: RepeatSpec): void;
/** Find the longest continuous visible break per round band. Compare inside
 *  the seam since matching already aligns the two outermost pixels. */
export declare function checkRepeats(image: Pixels, spec: RepeatSpec): RepeatIssue[];
/** Bind a decoded, immutable source once. Each combination of joined axes
 *  shares a lazily prepared raster across inspections and all layout sizes. */
export declare function createStaticSkin(image: CanvasImageSource, spec: StaticSkinSpec): StaticSkin;
/** Read the one-pixel border. Without a content mark, span all stretch bands. */
export declare function readNinePatchGuides(imageData: Pixels, pixelRatio?: number): StaticSkinSpec;
/** Strip the marks and return a source/spec pair ready for createStaticSkin. */
export declare function importNinePatch(image: CanvasImageSource, pixelRatio?: number): {
    source: OffscreenCanvas;
    spec: StaticSkinSpec;
};
export {};
