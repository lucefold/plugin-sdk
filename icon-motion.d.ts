export declare const ICON_VERBS: readonly ["turn", "spin", "sway", "nudge", "pop", "draw", "flash"];
export type IconVerb = (typeof ICON_VERBS)[number];
/** A uniform scale, or `[x, y]`. */
export type IconScale = number | readonly [x: number, y: number];
export interface IconMotionParams {
    readonly angle?: number;
    readonly dx?: number;
    readonly dy?: number;
    readonly scale?: IconScale;
    readonly scale2?: IconScale;
    readonly rebound?: number;
    readonly opacity?: number;
    readonly from?: 1 | -1;
    /** Start, in beats. */
    readonly delay?: number;
    /** Duration, in beats; `turn` keeps the settle spring's own duration. */
    readonly length?: number;
    /** Pivot in the 24-unit view box; the part's own center by default
     *  (`turn` and `spin` default to the glyph's center, 12 12). */
    readonly origin?: readonly [x: number, y: number];
}
/** A moving part's verb and its parameters, the verb's defaults merged in. */
export interface IconMotion {
    readonly verb: IconVerb;
    readonly params: IconMotionParams;
}
/** The beat at the default timing (520 ms). */
export declare const ICON_BEAT_MS: number;
/** The beat for a slow timing token (`motionEmphasizedMs` in the scene and
 *  widget tokens, `--luce-motion-slow` in the DOM). */
export declare function iconBeatMs(slowMs: number): number;
