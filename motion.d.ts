/**
 * The one home of scalar motion math (ADR-0038): clamping, interpolation,
 * the easing family, the cubic-bezier solver, and the law kernels — the
 * tween's progress, the closed-form spring, first-order follow — with the one
 * settle rule every kernel-stepped value obeys. Pure and allocation-free,
 * with zero dependencies, so the engine, the built-in widgets, plugin authors
 * and the main process all share the same curves.
 *
 * Every kernel here takes time in milliseconds and velocity in value units
 * per SECOND. The widget clock (`./gpu.ts`) hands authors seconds (`every`
 * and `update` dt), so widget code converts at that boundary. No kernel
 * clamps its step: the frame clock already caps dt.
 */
/** `value` clamped into [min, max]; when `min > max`, `max` wins. */
export declare function clamp(value: number, min: number, max: number): number;
export declare function clamp01(value: number): number;
export declare function lerp(from: number, to: number, amount: number): number;
/** Hermite smoothstep of `value` across [edge0, edge1] (descending edges
 *  invert it, as in GLSL); equal edges step to 1 once `value` passes them. */
export declare function smoothstep(edge0: number, edge1: number, value: number): number;
export declare function easeInQuad(t: number): number;
export declare function easeInCubic(t: number): number;
export declare function easeOutCubic(t: number): number;
export declare function easeInOutCubic(t: number): number;
export declare function easeOutQuint(t: number): number;
export declare function easeInOutSine(t: number): number;
/** Ease-out with an overshoot past 1 before settling (`overshoot` ≈ 1.70158
 *  is the classic back curve; 0 degenerates to an ease-out cubic). */
export declare function easeOutBack(t: number, overshoot?: number): number;
/**
 * A CSS `cubic-bezier(p1x, p1y, p2x, p2y)` timing function: Newton steps on
 * the x polynomial with a bisection fallback where the slope vanishes.
 * Progress outside (0, 1) pins to the end points.
 */
export declare function createCubicBezierEase(p1x: number, p1y: number, p2x: number, p2y: number): (x: number) => number;
/** The stage's standard curve, `cubic-bezier(0.23, 1, 0.32, 1)`: the default
 *  of every engine tween and widget `time.tween`. The DOM's
 *  `--luce-ease-out` (and the splash's `--luce-splash-ease`) write
 *  the same curve in CSS. */
export declare const easeStandardControlPoints: readonly [0.23, 1, 0.32, 1];
export declare const easeStandard: (x: number) => number;
/** The DOM's `--luce-ease-in-out`, `cubic-bezier(0.77, 0, 0.175, 1)`: a
 *  strong ease in and out, the curve of every turning point of the animated
 *  icons (`@lucefold/plugin-sdk/icons`). */
export declare const easeInOutControlPoints: readonly [0.77, 0, 0.175, 1];
export declare const easeInOut: (x: number) => number;
/** The motion duration tokens' defaults (ms): the one table the `timing`
 *  aspect's defaults (`TIMING_PARAMS`, which the stylesheet, the scene token
 *  registry and the CSS spring easings derive from) and the widget token
 *  presets read. `fast` drives opacity, `medium` paint, `slow` geometry. */
export declare const MOTION_DURATION_DEFAULTS_MS: {
    readonly fast: 120;
    readonly medium: 180;
    readonly slow: 260;
};
export type MotionDurationToken = keyof typeof MOTION_DURATION_DEFAULTS_MS;
/** The theme's duration tokens (ms) as the scene theme and the widget tokens
 *  carry them: `motionFastMs` is `fast`, `motionDefaultMs` `medium`,
 *  `motionEmphasizedMs` `slow`. */
export interface MotionDurationTokens {
    readonly motionFastMs: number;
    readonly motionDefaultMs: number;
    readonly motionEmphasizedMs: number;
}
/** A duration token's value (ms) in a theme's tokens: the one mapping the
 *  engine's motion purposes and the widget presets both read. */
export declare function motionTokenDurationMs(tokens: MotionDurationTokens, token: MotionDurationToken): number;
/** A value stepped by a law kernel, with its velocity in value units per
 *  second. Callers own one per animated scalar and step it in place. */
export interface MotionState {
    value: number;
    velocity: number;
}
export declare function createMotionState(value?: number, velocity?: number): MotionState;
/** Tween law: the linear progress 0..1 of a segment `elapsedMs` into its
 *  `durationMs` (an ease maps it to the curve). A segment with no length is
 *  complete; one that has not started yet holds at 0. */
export declare function tweenProgress(elapsedMs: number, durationMs: number): number;
/**
 * The one settle rule: a value is at rest when it sits within `epsilon` of
 * its target (`gap` = value − target) and moves less than `epsilon` per
 * 60 Hz frame. Callers then snap onto the target with zero velocity and stop
 * scheduling frames. `epsilon` is the value's visible tolerance.
 */
export declare function motionSettled(gap: number, velocity: number, epsilon: number): boolean;
/** Snap a kernel state exactly onto `target`, at rest. */
export declare function settleMotionState(state: MotionState, target: number): void;
/**
 * A spring described the way its motion reads: `frequencyHz` is the undamped
 * natural frequency (how urgently the value heads for its target), the
 * damping ratio ζ how it arrives — 1 lands without overshoot (critically
 * damped), below 1 it sails past by {@link springOvershootRatio} of the
 * travel and swings back, above 1 it creeps in. Stiffness and damping follow
 * exactly (unit mass): k = (2πf)², c = 2ζ√k.
 */
export interface SpringParams {
    /** Undamped natural frequency in hertz. Must be > 0. */
    frequencyHz: number;
    /** Damping ratio ζ: 1 = critical, < 1 overshoots, > 1 overdamped. Must be > 0. */
    dampingRatio: number;
}
/**
 * The closed-form spring over one step, as the linear map it is: the offset
 * from the target `x` and the velocity `v` become `x' = xx·x + xv·v` and
 * `v' = vx·x + vv·v`, with coefficients that depend only on the spring and
 * the step. Computed once ({@link springStepMapInto}), it steps any number of
 * components — a colour's four, a rect's four — with four multiply-adds
 * each ({@link applySpringStep}), so a vector costs one `exp` (and one
 * `cos`/`sin` below critical damping), not one per component.
 */
export interface SpringStepMap {
    xx: number;
    xv: number;
    vx: number;
    vv: number;
}
export declare function createSpringStepMap(): SpringStepMap;
/**
 * The step map of `params` over `dtMs`, written into `out`: the closed-form
 * damped oscillator for every ζ, exact at any frame rate and any step size
 * (nothing is integrated). A non-positive step is the identity.
 */
export declare function springStepMapInto(out: SpringStepMap, dtMs: number, params: SpringParams): SpringStepMap;
/** Advance one component through a {@link SpringStepMap}, in place. */
export declare function applySpringStep(state: MotionState, target: number, step: SpringStepMap): MotionState;
/**
 * Spring law: advance `state` toward `target` by `dtMs`, in place, and
 * return it ({@link springStepMapInto} applied once). Position and velocity
 * carry across retargets: a target that changes mid-flight bends the path
 * instead of restarting it. A non-positive step leaves the state untouched.
 */
export declare function stepSpringInto(state: MotionState, target: number, dtMs: number, params: SpringParams): MotionState;
/**
 * One spring frame under the settle rule: step, then snap onto the target
 * once {@link motionSettled}. Returns true while the spring still moves; a
 * spring already at rest on its target costs nothing.
 */
export declare function stepSpringSettling(state: MotionState, target: number, dtMs: number, params: SpringParams, epsilon: number): boolean;
/** The largest bounce a spring takes: ζ 0.1 already rings for seconds (a
 *  100 px reflow at 260 ms needs ~3 s of frames to settle); bounce 1 would be
 *  an undamped oscillator that never settles. */
export declare const SPRING_MAX_BOUNCE = 0.9;
/**
 * A spring described by how long it reads and how much it bounces — the
 * designer-facing parameterization (SwiftUI's `Spring(duration:bounce:)`):
 * `durationMs` is one undamped period (f = 1/duration), `bounce` in [0, 1)
 * maps to ζ = 1 − bounce. Bounce 0 lands critically damped in roughly the
 * same time a duration-long ease-out tween does, so a theme's duration tokens
 * keep their tempo when a channel moves to the spring law. Bounce clamps to
 * [0, {@link SPRING_MAX_BOUNCE}].
 */
export declare function springFromDuration(durationMs: number, bounce?: number): SpringParams;
/** Fraction of the travel an underdamped spring released from rest sails
 *  past its target (0 for ζ ≥ 1): e^(−πζ/√(1−ζ²)). */
export declare function springOvershootRatio(dampingRatio: number): number;
/**
 * The initial velocity (units per second) that makes a spring resting on its
 * target swing out to exactly `peak` before it returns — the impulse form of
 * a spring: a kick sized by how far the kick should read, not by its speed.
 * Sign follows `peak`.
 */
export declare function springImpulseVelocity(peak: number, params: SpringParams): number;
/**
 * Time (ms) a spring released from rest takes to settle on a unit travel
 * under the settle rule at the CSS tolerance. The CSS transition duration
 * that pairs with {@link springCssLinearEasing}.
 */
export declare function springSettleDurationMs(params: SpringParams): number;
/**
 * The spring as a CSS `linear()` easing: a unit spring released from rest,
 * sampled at `points` equal steps over its settle duration (the last point
 * is the exact target). The DOM twin of the GPU state springs — a transition
 * of {@link springSettleDurationMs} with this easing reads the same motion,
 * at zero JS cost.
 */
export declare function springCssLinearEasing(params: SpringParams, points?: number): string;
/**
 * Follow law (first-order tracking with time constant τ = `responseMs`): the
 * fraction of the gap to a target that `dtMs` leaves, e^(−dt/τ). Each τ
 * closes ~63% of the gap, 3τ ~95%. The law for continuously moving targets:
 * it never restarts, so a target that changes every frame is tracked
 * smoothly at any frame rate. A non-positive τ closes the whole gap at once.
 */
export declare function followDecay(dtMs: number, responseMs: number): number;
/**
 * Follow law step in place: the value closes `1 − e^(−dt/τ)` of its gap to
 * `target`, and the velocity is the law's own at the end of the step
 * (gap / τ), so a spring or a tween taking over mid-motion continues from
 * it. Returns `state`.
 */
export declare function stepFollowInto(state: MotionState, target: number, dtMs: number, responseMs: number): MotionState;
/** Advance one component by a {@link followDecay} factor computed once for
 *  the step, in place: the follow's vector form, like {@link applySpringStep}. */
export declare function applyFollowStep(state: MotionState, target: number, decay: number, responseMs: number): MotionState;
/** One follow frame under the settle rule: step, then snap onto the target
 *  once {@link motionSettled}. Returns true while the value still moves. */
export declare function stepFollowSettling(state: MotionState, target: number, dtMs: number, responseMs: number, epsilon: number): boolean;
/** Follow-law step of a bare scalar that keeps no velocity: the next value,
 *  snapped exactly onto `target` once it settles under the settle rule. A
 *  value already on its target costs nothing; a non-positive step leaves it
 *  where it is (a non-positive τ still closes the gap at once). */
export declare function followValue(value: number, target: number, dtMs: number, responseMs: number, epsilon: number): number;
