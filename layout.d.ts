import type { ParamTable, ParamValues } from "./params.js";
/** What a layout knows when it arranges a page. */
export interface LayoutArrangeInput {
    /** The page region the members are laid out in, in px (origin top-left; at least 1 px each way). */
    readonly region: {
        readonly width: number;
        readonly height: number;
    };
    /** Members on the page, in their order. */
    readonly count: number;
    /**
     * The scroll position in members: `0` puts the first member at the layout's
     * focus, `1` the second, fractional values while the page moves. A cyclic
     * layout receives any value (wrap it); a linear one receives
     * `0 … range(input)`.
     */
    readonly phase: number;
    /** The page's params, resolved against `params` (every key present, each in range). */
    readonly params: ParamValues;
}
/**
 * Where one member is drawn: its center in region px, its size (a real size:
 * the member lays out at it, and hover growth applies on top), its depth
 * (higher draws above lower; members of equal depth keep their order), and
 * its lift — how far it rises above the page, in the theme's elevation steps
 * (one step is one level of the entity tree). Height is the desktop's one
 * spatial axis: lift is how a layout emphasizes a member (a carousel's
 * focus), and the member's shadow follows it. `emphasis` (0 … 1) says how
 * much the member is the page's focus: its shadows take the full light at 1
 * and the theme's resting share at 0, as a hovered card's do. The host sets
 * `depth`, `lift` and `emphasis` to 0 before each call; while a snapping
 * page steps, `arrange` runs at the presented phase, so a lift or an
 * emphasis that follows the phase hands over along the step.
 */
export interface LayoutSlot {
    centerX: number;
    centerY: number;
    width: number;
    height: number;
    depth: number;
    lift: number;
    /** Optional: a layout that never sets it leaves every member at rest. */
    emphasis?: number;
}
/**
 * How a snapping page moves from one member to the next: one eased segment
 * per member. Notches that arrive while it moves queue up and play as
 * shorter segments, so a burst still reads as distinct steps.
 */
export interface LayoutStepMotion {
    /** One step's length, in ms (0 … 2000). */
    readonly durationMs: number;
    /** The step's easing, as CSS `cubic-bezier(x1, y1, x2, y2)` control points (x in 0 … 1). */
    readonly ease: readonly [x1: number, y1: number, x2: number, y2: number];
}
export interface LayoutScroll {
    /** `none`: the page never scrolls; `linear`: from 0 to `range`; `cyclic`: wraps around `count`. */
    readonly mode: "none" | "linear" | "cyclic";
    /** Whether the page comes to rest on a whole member: each wheel notch steps one member. */
    readonly snap: boolean;
    /** A snapping page's step motion (default: the desktop's standard geometry motion). */
    readonly step?: LayoutStepMotion;
}
export interface LayoutDefinition {
    /** Declared in `plugin.json` `contributes.layouts`. */
    readonly id: string;
    /** The params a page may set (`@lucefold/plugin-sdk/params`). */
    readonly params?: ParamTable;
    readonly scroll: LayoutScroll;
    /** Whether its members are compact by default: only the icon at rest, the
     *  title unfolding on hover. A page may choose otherwise
     *  (`LayoutPage.memberTitles`). Default: titled. */
    readonly compactMembers?: boolean;
    /** Writes member `index`'s slot into `out`. */
    arrange(input: LayoutArrangeInput, index: number, out: LayoutSlot): void;
    /** Linear layouts: the largest phase, in members (default `count - 1`). */
    range?(input: LayoutArrangeInput): number;
}
export declare function defineLayout<const T extends LayoutDefinition>(definition: T): T;
/**
 * The presented phase of snapping custom pages (a layout's `scroll.step`).
 * A page's committed phase moves a whole member at a time; what it presents
 * travels there one member at a time, each member one eased segment, so its
 * members move along the layout's own path (a ring turns; it never cuts
 * across). Steps committed mid-step queue up and play as shorter segments; a
 * segment always finishes, so a burst still reads as distinct steps. Time is
 * passed in, so the timeline is testable; the renderer advances it once per
 * frame and lays the page's members out at {@link PageStepper.phase}. A
 * hosting widget whose face follows its members runs the same timeline from
 * the same steps, so the face turns with them, burst for burst.
 */
export interface PageStepper {
    /** The page committed `target`; it presents `from` now. */
    step(pageId: string, from: number, target: number, motion: LayoutStepMotion, now: number): void;
    /** The phase a stepping page presents, else undefined (it presents its committed phase). */
    phase(pageId: string): number | undefined;
    /** Advances every stepping page to `now`, visiting each (a page visited
     *  for the last time presents its committed phase); returns whether any
     *  page still steps. */
    advance(now: number, visit?: (pageId: string) => void): boolean;
    /** Stops a page at its committed phase (every page without an id). */
    stop(pageId?: string): void;
}
export declare function createPageStepper(): PageStepper;
/** One step of the ring: a decisive ease-in-out turn, still at both ends. */
export declare const RING_STEP: LayoutStepMotion;
/** The ring layout's params. */
export declare const RING_PARAMS: {
    /** Orbit radius, as a fraction of half the region's width (across) and height (up and down).
     *  The default leaves the focused member about 4% of the region from the
     *  edge (0.72·½ + 0.2·½ of a square), the face padding of a widget card. */
    readonly radius: {
        readonly type: "number";
        readonly default: 0.72;
        readonly min: 0.2;
        readonly max: 1;
        readonly step: 0.01;
    };
    /** The focused member's side, as a fraction of the region's shorter side
     *  (smaller when the members would not fit the orbit). */
    readonly size: {
        readonly type: "number";
        readonly default: 0.2;
        readonly min: 0.05;
        readonly max: 0.6;
        readonly step: 0.01;
    };
    /** The smallest member, opposite the focus, relative to the focused one. */
    readonly minScale: {
        readonly type: "number";
        readonly default: 1;
        readonly min: 0.02;
        readonly max: 1;
        readonly step: 0.01;
    };
    /** The gap between neighbouring members, relative to the focused member's side. */
    readonly gap: {
        readonly type: "number";
        readonly default: 0.2;
        readonly min: 0;
        readonly max: 2;
        readonly step: 0.05;
    };
    /** Where the focus sits, in degrees: 0 is 3 o'clock, 90 is 6 o'clock. */
    readonly focus: {
        readonly type: "number";
        readonly default: 0;
        readonly min: -180;
        readonly max: 180;
        readonly step: 1;
    };
    /** How high the focused member stands above the face, in elevation steps. */
    readonly lift: {
        readonly type: "number";
        readonly default: 1;
        readonly min: 0;
        readonly max: 4;
        readonly step: 0.25;
    };
    /** Whether the ring turns clockwise as it advances (the next member waits counterclockwise of the focus). */
    readonly clockwise: {
        readonly type: "boolean";
        readonly default: true;
    };
};
/** The orbit's horizontal radius in px: the `radius` param of the region's width. */
export declare function ringRadiusX(width: number, params: ParamValues): number;
/** The orbit's vertical radius in px: the `radius` param of the region's height. */
export declare function ringRadiusY(height: number, params: ParamValues): number;
/** The perimeter of an ellipse with radii `a` and `b` (Ramanujan's second approximation). */
export declare function ellipsePerimeter(a: number, b: number): number;
/**
 * The focused member's side in px: the `size` param of the region's shorter
 * side, capped so `count` members and their gaps fit the orbit's length.
 */
export declare function ringFocusSide(width: number, height: number, count: number, params: ParamValues): number;
/**
 * Where member `index` sits on the ring at `phase` — the `luce.host.ring`
 * layout's arrangement, shared so a hosting widget's face draws on the very
 * slots its members take (allocation-free: writes `out`).
 */
export declare function ringSlotInto({ region, count, phase, params }: LayoutArrangeInput, index: number, out: LayoutSlot): void;
