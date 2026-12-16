/**
 * The LuceDesk glyph table, its motion grammar, and a Canvas2D painter that
 * draws a named icon at rest or at any moment of its play.
 *
 * Playback on a canvas: a host plays an icon once when the pointer enters
 * the control the icon sits on or keyboard focus reaches it, passes the
 * milliseconds since that start as `time`, redraws only while
 * `isIconPlaying` says so, and draws it at rest (no `time`) otherwise.
 * Nothing plays under the motion preference.
 */
import { type IconName, type IconPartId } from "./icon-glyphs.js";
export { ICON_GLYPHS, ICON_NAMES, STATIC_ICONS, type IconCircleNode, type IconGlyph, type IconGroupNode, type IconName, type IconNode, type IconNodeBase, type IconPartId, type IconPathNode, type IconRectNode } from "./icon-glyphs.js";
export { ICON_BEAT_MS, iconBeatMs, type IconMotion } from "./icon-motion.js";
/** The view box every glyph is drawn on. */
export declare const ICON_GRID = 24;
/** The stroke width on the grid (the DOM `Icon` default). */
export declare const ICON_STROKE_WIDTH = 1.8;
/** The thinnest a stroke gets on screen, in device pixels: a small icon
 *  (an atlas cell, a dense widget row) keeps a readable line. */
export declare const ICON_MIN_STROKE_PX = 1.2;
export type IconContext2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type IconPaintStyle = string | CanvasGradient | CanvasPattern;
/** What a host changes on one addressable part (an `id` in the table) while
 *  painting it: driven from the host's own data, applied after the part's
 *  motion, around the part's pivot. */
export interface IconPartOverride {
    /** Leaves the part (and its children) out. */
    hidden?: boolean;
    /** Multiplies the part's opacity. */
    opacity?: number;
    /** Strokes (and fills) the part and its children in this style. */
    style?: IconPaintStyle;
    /** Fills the part's own shape (closed) in its style at this alpha, under
     *  its stroke: 0 or absent fills nothing. Not for groups. */
    fill?: number;
    /** Moves the part, in grid units and degrees. */
    dx?: number;
    dy?: number;
    angle?: number;
    scale?: number;
}
/**
 * How to paint an icon besides its `time`. Mutable and reusable on purpose:
 * a host builds one object for a control and writes its fields as its state
 * changes, so painting a frame allocates nothing. `parts` is read by id and
 * never copied, so per-frame part state (a WiFi level, a bin's fill) is
 * written into the same nested objects.
 */
export interface IconPaintOptions<Name extends IconName = IconName> {
    /** Stroke style, and the fill of dots. */
    style: IconPaintStyle;
    /** One beat (`iconBeatMs(slow)`); the default timing's 520 ms if absent. */
    beatMs?: number;
    /** Device pixels per canvas unit, for the minimum stroke (1 if absent). */
    pixelRatio?: number;
    /** Stroke width on the grid (`ICON_STROKE_WIDTH` if absent). */
    strokeWidth?: number;
    /** Minimum stroke in device pixels (`ICON_MIN_STROKE_PX` if absent). */
    minStrokePx?: number;
    /** Overrides by part id; the ids an icon has are its `IconPartId`. */
    parts?: Partial<Record<IconPartId<Name>, IconPartOverride | undefined>>;
}
/** The ids of the parts a host can address in this icon, in paint order. */
export declare function iconPartIds<Name extends IconName>(name: Name): readonly IconPartId<Name>[];
/** A part's shape as a cached `Path2D` on the grid (the icon drawn at
 *  `size` centered on `(x, y)` maps it through
 *  `translate(x - size / 2, y - size / 2)` and `scale(size / ICON_GRID)`),
 *  at rest; a group's is its children's shapes together. For a host that
 *  clips or fills inside a part. `null` for an id the icon does not have. */
export declare function iconPartPath<Name extends IconName>(name: Name, id: IconPartId<Name>): Path2D | null;
/** How long the icon plays, in ms (0 for a static icon). */
export declare function iconDurationMs(name: IconName, beatMs?: number): number;
/** Whether the icon still moves `timeMs` after it started playing: a
 *  canvas host redraws while this holds and stops when it turns false. */
export declare function isIconPlaying(name: IconName, timeMs: number, beatMs?: number): boolean;
/** Whether the icon has any moving part (`STATIC_ICONS` lists those without). */
export declare function isIconAnimated(name: IconName): boolean;
/**
 * Paints a shared icon `size` canvas units across, centered on
 * `(centerX, centerY)`: round caps and joins, `ICON_STROKE_WIDTH` on the
 * grid but never thinner than `ICON_MIN_STROKE_PX` device pixels. `timeMs`
 * is the milliseconds since the icon started playing: at it the icon shows
 * exactly the pose the DOM's keyframes show then, and absent (or outside
 * the play) it rests. The context's state is restored afterwards. Pass the
 * same `options` object every frame and write its fields (and `parts`) as
 * the state changes: Path2D objects, dash arrays and the pose are reused,
 * so painting allocates nothing.
 */
export declare function paintIcon<Name extends IconName>(ctx: IconContext2D, name: Name, centerX: number, centerY: number, size: number, options: IconPaintOptions<Name>, timeMs?: number): void;
