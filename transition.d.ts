import type { ParamTable, ParamValues } from "./params.js";
/**
 * Which journey the unit is on: `enter` units arrive (from presence 0),
 * `exit` units leave (from presence 1). The host latches it when the unit
 * leaves an end and keeps it until the unit reaches one, so a mid-flight
 * reversal moves presence back along the same phase: the curve rewinds.
 */
export type TransitionPhase = "enter" | "exit";
/** A 2D point or vector. Points are in NORMALIZED window coordinates
 *  (0..1 across the visible window, y down; units may lie outside). */
export interface TransitionVector {
    readonly x: number;
    readonly y: number;
}
/**
 * Which way a transition with an order between its two sets crosses depth
 * ({@link TransitionCue.depth}): `in`, the view moves into the scene — what
 * leaves passes toward the viewer, what arrives comes from deeper; `out`, the
 * view pulls back — what leaves recedes into the stage, what arrives comes
 * from in front. Navigating into a host goes in; stepping to the next page
 * goes out, since a lower page lies further in.
 */
export type NavigateDepth = "in" | "out";
/** The host card a navigation goes through, where it rests in the outer
 *  scene: center and size in normalized window coordinates. */
export interface TransitionAnchor {
    readonly center: TransitionVector;
    readonly width: number;
    readonly height: number;
}
/**
 * Where a transition is anchored and which way it travels.
 * - `origin`: normalized window point the motion radiates from (the
 *   double-click that hid the desktop; the window center when no pointer
 *   gesture triggered it; the Recycle Bin a removed item travels into).
 * - `direction`: unit vector content TRAVELS along, in window space (y down).
 *   A forward page flip moves content up, `(0, -1)`; a backward flip
 *   `(0, 1)`; hide/show `(0, 1)`. Navigating in travels like a forward
 *   flip, out like a backward one. The leaving set moves along it; on a
 *   page flip or a navigation the arriving set comes from the other way.
 * - `depth` (page flips and navigations, the transitions with an order
 *   between their two sets): which way the motion crosses depth
 *   ({@link NavigateDepth}). Pages lie in one space — a lower page is higher
 *   up and further in — so a forward flip goes `out` and a backward one
 *   `in`; a navigation goes `in` into its host. For a navigation it also
 *   names the outer scene: going in, the leaving set; going out, the
 *   arriving set. Absent (hide/show, lifecycle), the effect picks its own
 *   depth: the two sets have no order.
 * - `anchor` (navigation only): the host card in the outer scene; absent
 *   when that scene does not show it (`origin` is then the window center).
 */
export interface TransitionCue {
    readonly origin: TransitionVector;
    readonly direction: TransitionVector;
    readonly depth?: NavigateDepth;
    readonly anchor?: TransitionAnchor;
}
/** One animated unit (a content card or a container chrome). */
export interface TransitionUnit {
    /** Resting center in normalized window coordinates. */
    readonly center: TransitionVector;
    /** Resting size in model px. */
    readonly width: number;
    readonly height: number;
    /** Stable per-unit random in [0, 1) (hash of the unit id). */
    readonly seed: number;
    /**
     * When the cue's wavefront reaches this unit, in ms on the transition's
     * clock ({@link TransitionFrameContext.elapsedMs}; negative when it reached
     * the unit before the transition started). Present only when the host
     * times the transition by a wavefront of its own — the prism splash's
     * light sweeping the desktop open at the startup entrance. Absent, the
     * effect staggers by its own rule.
     */
    readonly arrivalMs?: number;
}
export interface TransitionFrameContext {
    readonly phase: TransitionPhase;
    readonly cue: TransitionCue;
    /** Visible window size in model px. */
    readonly viewport: {
        readonly width: number;
        readonly height: number;
    };
    /** Camera distance to the stage in model px (depth-travel scale). */
    readonly cameraDistancePx: number;
    /** The effect's own params, every key of its table present and in range. */
    readonly params: ParamValues;
    /**
     * Milliseconds since this transition's current leg started (its latest
     * retarget), on the engine's frame clock: the group's leg time, also for a
     * unit the effect staggers ({@link TransitionDefinition.unitInward}),
     * whose own timeline takes the leg later. A time-driven effect reads it
     * together with {@link TransitionUnit.arrivalMs}; it stays a pure function
     * of its arguments, and must still meet the presence contract (identity
     * at presence 1, gone at 0): a fast-forwarded transition reaches presence
     * 1 early. Absent where the host has no clock for the transition.
     */
    readonly elapsedMs?: number;
    /**
     * How many units the transition animates together, where the host knows
     * a small batch: a content lifecycle group (one new file, three deleted
     * ones). A stagger should give a lone unit the whole timeline and a few
     * units a gentle cascade ({@link staggerShare}). Absent for whole-desktop
     * transitions (visibility, entrance, page flips, navigations): stagger in
     * full.
     */
    readonly unitCount?: number | undefined;
}
/**
 * What a transition animates. Every effect serves every purpose — the cue
 * makes it purpose-aware; the purpose picks the default effect and the
 * duration an effect declares for it ({@link TransitionDurations}).
 * `entrance` is the startup entrance of the whole desktop.
 */
export type TransitionPurpose = "visibility" | "page" | "navigate" | "appear" | "remove" | "entrance";
/**
 * How long an effect's motion takes, in ms — the presence spring's
 * perceptual duration (98.6 % of the way there; at rest ≈ 1.5 × it): `default` for every
 * purpose it does not name. A page flip is frequent and usually wants less
 * time than a whole-desktop hide; a lone new file (`appear`) less than a
 * batch. The user's and the theme's `durationScale` multiply it.
 */
export type TransitionDurations = {
    readonly default: number;
} & {
    readonly [Purpose in TransitionPurpose]?: number;
};
/**
 * The share of the timeline a stagger may take for `count` units: all of
 * `span` for an unknown or large batch, none for a lone unit (it gets the
 * whole timeline), `span · (count − 1) / count` between — two units cascade
 * by half the span, ten by nine tenths.
 */
export declare function staggerShare(span: number, count: number | undefined): number;
/**
 * A unit's {@link TransitionDefinition.unitInward} from its place in the
 * effect's stagger: `order` ∈ [0, 1] is how LATE the unit moves in the
 * phase it plays (0 moves first), `span` the share of the timeline the
 * stagger takes for a whole desktop, shortened for a small batch by
 * {@link staggerShare} with `context.unitCount` (a lone unit gets 0, the
 * whole timeline). The same order in both phases is first-out-first-in;
 * {@link rewindOrder} makes the arrival the departure's rewind. Half the
 * span, because the runtime cuts the share from the start of the unit's
 * timeline and half of it again from the end; the runtime caps the result at
 * 0.5, so it is not capped here.
 */
export declare function staggerInward(order: number, span: number, context: TransitionFrameContext): number;
/** The order of an exact rewind: on enter the unit that left first lands
 *  last. */
export declare function rewindOrder(order: number, phase: TransitionPhase): number;
/**
 * An order by distance from `origin`: 0 at the origin, 1 at the window
 * corner farthest from it. Measured in model px, so a wide window is not
 * squashed into a square.
 */
export declare function radialDelay(center: TransitionVector, origin: TransitionVector, viewport: {
    readonly width: number;
    readonly height: number;
}): number;
/**
 * An order along a travel direction: the unit farthest AHEAD (the leading
 * edge the content travels toward) gets 0 and leaves first; the trailing
 * edge 1.
 */
export declare function directionalDelay(center: TransitionVector, direction: TransitionVector): number;
/** Reading order (rows top to bottom, then left to right) as an order. */
export declare function readingOrderDelay(center: TransitionVector): number;
/**
 * The depth side a unit's set leaves to or arrives from when the transition
 * orders its two sets — a page flip or a navigation ({@link
 * TransitionCue.depth}): 1 toward the viewer, -1 into the stage. Undefined
 * without an order (hide/show, lifecycle): the effect keeps its own depth.
 * Going `in` what leaves passes toward the viewer and what arrives comes
 * from deeper; going `out` the other way round — so a lower page is always
 * the deeper one.
 */
export declare function orderedDepthSide(cue: TransitionCue, phase: TransitionPhase): -1 | 1 | undefined;
/**
 * A unit's presentation delta for one frame. Identity
 * (`createUnitTransitionState`) is the resting unit; every field composes
 * onto the unit's own animation: offsets add, scales and opacities multiply,
 * rotations add.
 *
 * - `offsetX/offsetY`: tangential slide along the stage surface (model px);
 *   the unit bends with the curve wherever it travels.
 * - `approachPx`: travel along the camera's view ray (model px; positive
 *   toward the viewer, negative into the stage).
 * - `lift`: height above the unit's base, along the stage's normal (model
 *   px; negative sinks it below its base). Height is the scene's one
 *   spatial axis (ADR-0041): the unit's shadow, light, perspective and
 *   parallax follow it, and its members ride its plane. Prefer it to
 *   `approachPx` for a unit that falls onto or sinks into the stage.
 * - `spread`: dimensionless scale of the unit's cylindrical (angle, height)
 *   coordinates around the window center (0 = none): the explosion term.
 * - `scaleX/scaleY`: unit scale around its center.
 * - `rotateX/rotateY/rotateZ`: rigid rotation around the unit center
 *   (radians; X pitches the bottom edge toward the viewer, Y turns the right
 *   edge toward the viewer, Z rolls clockwise on screen).
 * - `opacity`: unit opacity. A unit at opacity 0 is not drawn or picked.
 * - `faceOpacity`: opacity of the unit's face — icon, cover, title and
 *   marks, or a chrome's title — on top of `opacity`; the body (fill,
 *   border) keeps `opacity`. A frame drops its face while its body opens.
 * - `shadowOpacity`: contact/child shadow opacity (shadows belong to the
 *   surface a unit leaves, so they usually die before the unit does); never
 *   above `opacity`.
 * - `dissolve`: material dissolve, 0 = solid, 1 = fully dissolved. The card
 *   surface, icon, and title fall away through one noise field in card
 *   space, with a thin emissive edge in the theme accent.
 * - `dissolveDirX/dissolveDirY`: the dissolve front, in window space (y
 *   down). As `dissolve` rises the front travels along this vector; its
 *   length (0..1) weights the front against the noise (0 = pure noise).
 *   Ignored while `dissolve` is 0.
 * - `glow`: additive emissive/rim boost of the card in the theme accent,
 *   0..1.
 */
export interface UnitTransitionState {
    offsetX: number;
    offsetY: number;
    approachPx: number;
    lift: number;
    spread: number;
    scaleX: number;
    scaleY: number;
    rotateX: number;
    rotateY: number;
    rotateZ: number;
    opacity: number;
    faceOpacity: number;
    shadowOpacity: number;
    dissolve: number;
    dissolveDirX: number;
    dissolveDirY: number;
    glow: number;
}
/**
 * A scene transition effect: an asset of the transition aspects.
 *
 * `resolveUnit` runs per unit per frame while a transition plays. It
 * receives the GLOBAL presence of the transition (1 = every unit at rest,
 * 0 = every unit gone); staggering, easing, and per-phase asymmetry are the
 * effect's own business. It must:
 * - be pure: no clock, no DOM, no state between calls — everything it needs
 *   is in its arguments;
 * - write every field of `out` (start from `resetUnitTransitionState`) and
 *   return `out`, allocating nothing;
 * - return identity at presence 1 and a fully transparent unit (opacity and
 *   shadow 0) at presence 0, for both phases;
 * - be continuous in presence within each phase: an interruption only moves
 *   presence along the phase the unit is on, so it never jumps.
 *
 * Define the look on presence as a plain linear parameter: the host plays
 * it on the app's one spring solver (a critically damped spring of the
 * transition's duration), which gives every effect the same tempo and feel.
 *
 * `params` may not use `durationScale` or `durationMs`: the transition
 * aspects own them.
 */
export interface TransitionDefinition {
    readonly id: string;
    readonly params: ParamTable;
    /**
     * The effect's own tempo per purpose ({@link TransitionDurations}): its
     * choreography's natural length, which the aspects' `durationScale`
     * multiplies. Absent, the effect plays at each purpose's standard
     * duration.
     */
    readonly durations?: TransitionDurations;
    /**
     * Page flips and navigations (the presence groups with both a leaving and
     * an arriving set): share of the timeline during which the two sets move
     * together, in [0, 1]. Lifecycle groups have one set and always run over
     * the whole timeline. 1 (shared-axis motion: slide, crossfade) runs both
     * over the whole timeline; lower values hand off — the leaving set clears
     * before the arriving one settles — so effects whose units return to their
     * own resting spots never stack two sets there.
     */
    readonly pageHandoff: number;
    /**
     * How far the page flip's give reaches: a page step at the first or last
     * page starts this share of the way toward the page that is not there and
     * springs back, so the page shown plays the opening of this effect's own
     * flip and rewinds it. In slots of the page track, [0, 0.5]; 0 gives
     * nothing. Pick the share at which the effect reads as a gentle give — an
     * effect that changes a lot early in its curve (a quick fade, a shrink)
     * wants less than an eased slide. The hover feel scales it. Absent: 0.1.
     */
    readonly pageGive?: number;
    /**
     * The effect's own stagger, per unit: how much later this unit takes each
     * of the transition's moves, as a share of the move's settle time in
     * [0, 0.5]; the runtime caps it at 0.5. A value that is not finite, or
     * negative, is a fault: registration rejects the effect, and at run time
     * it falls back like any faulting effect. The runtime gives the unit its
     * own spring on the app's law that receives every move that much later, on
     * a spring `1 − 1.5 × share` as long, so it sets off later and is still
     * done no later than the group: the choreography keeps its total length,
     * every unit eases in and settles like any other, and an interruption
     * bends every unit's motion without a jump. 0 (or absent) plays the
     * transition's own spring. Asked once per move and unit (a reversal may
     * reorder). Compute it with {@link staggerInward} from the unit's order in
     * the phase it plays (0 moves first) and the span the effect staggers
     * over, the order from geometry ({@link radialDelay},
     * {@link directionalDelay}, {@link readingOrderDelay}, `unit.seed`) so it
     * reads the same at every window size. The same order in both phases is
     * first-out-first-in; mirrored on enter ({@link rewindOrder}) it is an
     * exact rewind. It composes with the phase shares and the page track's
     * position; it never replaces them. A navigation never asks it: the
     * runtime lays its units out in the frame it opens, so they play the
     * group's spring.
     */
    readonly unitInward?: (unit: TransitionUnit, context: TransitionFrameContext) => number;
    resolveUnit(out: UnitTransitionState, unit: TransitionUnit, presence: number, context: TransitionFrameContext): UnitTransitionState;
    /**
     * The host frame of a framed navigation: the host's card, or the chrome of
     * a host shown in place, that the entered scene fills (going in) or comes
     * back into (going out). `unit` is the frame at rest in the outer scene;
     * its counterpart is the window. Absent, {@link openFrame}.
     *
     * The frame is a box, not a picture, and its geometry is the runtime's:
     * it opens from the card to the window on the navigation's travel spring
     * (the feel's reflow bounce), a card's body reflowing to the new size and
     * its face contained, never stretched, and the host's scene laid out
     * inside it every frame. The hook gives the frame's APPEARANCE: presence 1
     * is the frame at rest, presence 0 at the window, transparent there (the
     * runtime keeps the entered host's faint face); it runs over the whole
     * timeline, no handoff. Opacities, `faceOpacity` and the material channels
     * are read; offsets, scales, `approachPx`, `lift`, `spread` and rotations
     * are ignored.
     */
    resolveFrame?(out: UnitTransitionState, unit: TransitionUnit, presence: number, context: TransitionFrameContext): UnitTransitionState;
}
/**
 * The default {@link TransitionDefinition.resolveFrame}: the frame's
 * appearance as it opens (`1 − presence` of the way to the window, both
 * ways). The face fades over {@link FRAME_FACE_FADE} of the opening — it
 * gives way to the scene growing inside — the body over
 * {@link FRAME_BODY_FADE}, and the shadow goes first.
 */
export declare function openFrame(out: UnitTransitionState, presence: number): UnitTransitionState;
export declare function createUnitTransitionState(): UnitTransitionState;
/** Writes identity (the resting unit) into `out` and returns it. */
export declare function resetUnitTransitionState(out: UnitTransitionState): UnitTransitionState;
export declare function defineTransition<const T extends TransitionDefinition>(definition: T): T;
