import type { Label, ParamTable, ParamValues } from "./params.js";
/** The motion law table. Lengths are model px, durations ms, ratios fractions. */
export interface MotionTuning {
    /** Contact-pool opacity fade-in window (model px of card lift). */
    contactShadowFadeInPx: number;
    /** Pointer-follow tilt amplitude at the card's edges (degrees); a user's
     *  own tilt setting overrides it. */
    hoverTiltMaxDeg: number;
    /** Press-down feedback duration (ms) and release ripple strength ratio. */
    pressDurationMs: number;
    pressReleaseRippleRatio: number;
    /** Marching-ants speed of the marquee dash pattern (model px per second). */
    marqueeDashSpeedPxPerSecond: number;
    /** Hover sheen sweep duration (ms) and band width as a ratio of the
     *  content's short edge. */
    sheenDurationMs: number;
    sheenBandRatio: number;
    /** Hover cascade: the title/badge group's trail delay behind the icon (ms). */
    childHoverCascadeDelayMs: number;
    /** Container chrome overlay quads' lift above the curved chrome surface. */
    chromeOverlayLiftPx: number;
    /** The body/landing spring's natural frequency (Hz) and damping ratio:
     *  the feel's character (1 lands critically damped, lower bounces). */
    feelSpringFrequencyHz: number;
    feelSpringDampingRatio: number;
    /** Carried lean amplitude (deg) and stack spacing (model px). */
    carryLeanMaxDeg: number;
    carryStackGapPx: number;
    /** Pickup pop and landing squash (fractions), and the squash hold (ms). */
    pickupPopScale: number;
    landingSquash: number;
    landingHoldMs: number;
    /** Landing shockwave shove (model px) and reach (model px). */
    impactShovePx: number;
    impactRadiusPx: number;
    /** Refusal shake amplitude (model px). */
    blockedShakePx: number;
    /** Semantic-target pull on the carried card (fraction of the way). */
    carryMagnetPull: number;
    /** Strength of the page flip's give at the first/last page, in proportion
     *  to the standard feel's 28: the transition's own `pageGive` at 28, at
     *  most twice it from 56 up, none at 0. Named for the stage nudge it
     *  replaced. */
    stageNudgePx: number;
    /** Parallax sway: how long (ms) the stage's parallax motion takes to
     *  travel through the cards, front to back — the cards at the front of
     *  the motion move at once, the back of the stage this much later (0
     *  turns it off). */
    stageSwayDelayMs: number;
    /** State-spring bounce (0 = critically damped, below 1) of layout reflow,
     *  of a lift on its way up, and of a press release. */
    reflowBounce: number;
    liftBounce: number;
    pressReleaseBounce: number;
}
/**
 * A hover feel: an asset of the `hover` aspect. `resolve` maps the feel's
 * resolved params (every key of its table present and in range) to the
 * motion law; keys it leaves out keep the standard feel's values. It runs
 * when the appearance changes, never per frame, and must be pure. Every
 * returned value must lie in the key's range (Settings → Appearance shows
 * the ranges under the standard feel's fine-tuning); one that does not keeps
 * the standard value and is reported. A feel whose `resolve` throws or
 * returns an out-of-range or unknown key for its own param defaults is
 * refused when it registers.
 */
export interface HoverFeelDefinition {
    readonly id: string;
    readonly params: ParamTable;
    resolve(values: ParamValues): Partial<MotionTuning>;
}
export declare function defineHover<const T extends HoverFeelDefinition>(definition: T): T;
/** Each motion law key's range, step and display label; the range is the
 *  bounds the host holds every resolved value to: wide enough for any feel, tight enough that a value
 *  cannot break the scene (a zero spring frequency or damping ratio has no
 *  solution, a bounce of 1 never settles, a pull beyond 1 throws the card
 *  past its target, an unbounded hit-stop reads as lag). Key order is the
 *  order Settings lists a whole-table feel's params in. */
export declare const MOTION_TUNING_RANGES: Readonly<Record<keyof MotionTuning, readonly [min: number, max: number, step: number, label: Label]>>;
/**
 * The hover feel of a whole motion law table: every key a param defaulting
 * to `tuning`'s value, with its `MOTION_TUNING_RANGES` range, step and label, all
 * fine tuning (`advanced`); `resolve` returns the retuned table.
 */
export declare function tuningHoverFeel(id: string, tuning: MotionTuning): HoverFeelDefinition;
