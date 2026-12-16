/**
 * The one parameter table format (ADR-0035): every asset an aspect can choose
 * (a transition, a hover, a card skin, …), every aspect's own knobs and a
 * theme's `params` declare their parameters this way. The same table
 * validates values (`resolveParams`), renders the Settings and playground
 * controls, and documents the asset. Zero dependencies, so every layer and
 * plugin author shares it.
 */
/** A parameter value as it is written in a theme, the settings or a plugin. */
export type ParamValue = string | number | boolean;
/** Plain text, or text per locale (`{ "en": "Speed", "zh-CN": "速度" }`). */
export type Label = string | Readonly<Record<string, string>>;
/** An enum option: its value, optionally with a label. */
export type ParamOption = string | {
    readonly value: string;
    readonly label?: Label | undefined;
};
/** What every parameter may carry: a display label, and `advanced` for fine
 *  tuning a settings UI keeps behind a disclosure. */
interface ParamCommon {
    readonly label?: Label | undefined;
    readonly advanced?: boolean | undefined;
}
export type Param = ({
    readonly type: "number";
    readonly default: number;
    readonly min: number;
    readonly max: number;
    readonly step?: number | undefined;
    /** The unit a control shows beside the value (`px`, `ms`, `%`); display only. */
    readonly unit?: string | undefined;
} & ParamCommon) | ({
    readonly type: "boolean";
    readonly default: boolean;
} & ParamCommon) | ({
    readonly type: "enum";
    readonly default: string;
    readonly options: readonly ParamOption[];
} & ParamCommon) | ({
    readonly type: "color";
    readonly default: string;
} & ParamCommon);
/** Parameter name → parameter. */
export type ParamTable = Readonly<Record<string, Param>>;
/** Resolved parameter values: every table key present, each within its parameter. */
export type ParamValues = Readonly<Record<string, ParamValue>>;
/**
 * One problem, reported through the one diagnostic channel (ADR-0035):
 * `source` is where it comes from (`<plugin id>/<file>`, or a built-in id),
 * `path` the key inside it (`aspects.card.params.rimBoost`), `message` the
 * real reason. A `warning` fell back visibly; an `error` refused something.
 */
export interface Diagnostic {
    readonly source: string;
    readonly path: string;
    readonly message: string;
    readonly severity: "error" | "warning";
}
/** Where a set of values was written, for the diagnostics about it. */
export interface ParamLocation {
    readonly source: string;
    /** Path of the params object (`aspects.hover.params`); each key is appended. */
    readonly path: string;
}
/** Whether `value` is a color a `color` parameter accepts (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`). */
export declare function isParamColor(value: unknown): value is string;
/** A color parameter decoded: packed 0xRRGGBB and its alpha (0..1, 1 when
 *  the hex carries none). Undefined for anything `isParamColor` refuses. */
export declare function decodeParamColor(value: string): {
    color: number;
    alpha: number;
} | undefined;
export declare function paramOptionValue(option: ParamOption): string;
/** The text of a label in `language` (exact locale, then its base language, then English), else `fallback`. */
export declare function labelText(label: Label | undefined, language: string, fallback: string): string;
/** Every parameter's default. */
export declare function paramDefaults(table: ParamTable): Record<string, ParamValue>;
/** Why `value` does not fit `param`, or undefined when it does. */
export declare function paramValueProblem(param: Param, value: unknown): string | undefined;
/** Problems of a table itself (a default that its own parameter refuses, an empty range). */
export declare function paramTableProblems(table: ParamTable): {
    name: string;
    message: string;
}[];
/**
 * Resolves written values against a table: every table key is present in
 * `values`, each within its parameter. A missing key takes its default
 * silently (that is what a default is for); an unknown key, a wrong type or
 * an out-of-range value takes the default and is reported. Never throws.
 */
export declare function resolveParams(table: ParamTable, raw: unknown, at: ParamLocation): {
    values: Record<string, ParamValue>;
    diagnostics: Diagnostic[];
};
export {};
