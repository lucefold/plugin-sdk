/**
 * Icon filter author contract: an icon filter is what the `iconFilter` aspect
 * picks (`{ "use": "<id>", "params": { … } }`) to restyle every desktop icon
 * image — Windows file icons, icon-pack art, custom image icons. A filter is
 * a GLSL function the desktop runs ONCE per icon on the GPU and keeps the
 * result (a bake): nothing runs per frame, so a filter may be as rich as an
 * oil painting and still cost nothing while the desktop is idle.
 *
 * ```js
 * // plugin.json: "contributes": { "iconFilters": [{ "id": "acme.duotone", "name": "Duotone" }] }
 * const duotone = defineIconFilter({
 *   id: "acme.duotone",
 *   params: { contrast: { type: "number", default: 1.2, min: 0.5, max: 2 } },
 *   palette: {
 *     shadow: { role: "content-primary", default: "#1f1f1f" },
 *     light: { role: "fill-accent", default: "#1064b3" }
 *   },
 *   glsl: `
 *     vec4 iconFilter(Icon icon, Params params, Palette palette) {
 *       vec4 source = iconTexel(icon.uv);
 *       float luma = dot(source.rgb, vec3(0.2126, 0.7152, 0.0722));
 *       float t = clamp((luma - 0.5) * params.contrast + 0.5, 0.0, 1.0);
 *       return vec4(mix(palette.shadow.rgb, palette.light.rgb, t), source.a);
 *     }`
 * });
 * export default { iconFilters: [duotone] };
 * ```
 *
 * - `glsl` defines `vec4 iconFilter(Icon icon, Params params, Palette palette)`
 *   and any helpers it needs. It returns one texel of the restyled icon as
 *   **straight (not premultiplied) sRGB** with alpha, each channel 0..1
 *   (clamped). The host premultiplies it, blends it with the original by the
 *   aspect's `amount`, and the desktop shows the result wherever it showed
 *   the icon (shadows follow the new silhouette).
 * - The source icon is read through two host functions:
 *   `vec4 iconTexel(vec2 uv)` — the original icon at `uv` (0..1 across the
 *   icon, y up), straight sRGB with alpha, transparent outside 0..1 — and
 *   `vec4 iconTexelLod(vec2 uv, float lod)`, the same from the icon's mip
 *   chain (`lod` 0 is full detail, each step halves it: a cheap blur).
 * - `Icon` carries `uv` (where this texel lies, in the icon's 0..1 space: it
 *   runs past 0..1 into the margin), `size` (the icon's px, `vec2`: one
 *   texel is `1.0 / icon.size` in uv), `seed` (0..1, stable per icon — a
 *   hand-made look can vary per icon) and `dark` (1 in dark mode, else 0).
 * - `margin` (0..0.5, default 0) adds room around the icon on every side, as
 *   a share of its size, for looks that grow past the silhouette (outlines,
 *   glows, drop shadows, stickers): the bake covers `-margin .. 1 + margin`,
 *   and the icon art shrinks by `1 / (1 + 2 × margin)` inside its box.
 * - `Params` is built from `params` as a card surface's (`number` → `float`,
 *   `boolean` → `float` 0/1, `color` → `vec4`, `enum` → `int` option index).
 *   A param change re-bakes every icon; nothing recompiles. The aspect's own
 *   `amount` param (0..1, the blend with the original) is not yours to
 *   declare.
 * - `Palette` is a card pattern's (`@lucefold/plugin-sdk/card`, "Pattern
 *   contract"): theme palette roles with author defaults. A theme or light /
 *   dark change re-bakes every icon.
 * - The GLSL rules of a card surface apply (no storage qualifiers, no `main`,
 *   no output writes, no directives, no names starting with `u` + a capital
 *   or `luce`). `iconTexel` and `iconTexelLod` are the host's: do not
 *   define them.
 * - Cost: one draw per icon per bake (the icon's own size, at most 512 px on
 *   its long edge), spread over frames. A filter is compiled when it is
 *   selected, inside the desktop's preparation barrier; a compile error or a
 *   GPU stall takes it out with the reason, and the aspect falls back to
 *   `none` with a warning.
 *
 * What a filter does not touch: the built-in vector kind glyphs (they follow
 * the theme's ink), video and animated icons, photo covers that fill a whole
 * card, and icons a desktop scene draws itself (`createEntity`).
 */
import type { CardPatternColor } from "./card.js";
import type { ParamTable } from "./params.js";
/** A theme palette color an icon filter reads (the card pattern palette entry). */
export type IconFilterColor = CardPatternColor;
/** A GLSL icon filter: `vec4 iconFilter(Icon icon, Params params, Palette palette)` (see the module comment). */
export interface IconFilterDefinition {
    readonly id: string;
    readonly params?: ParamTable | undefined;
    readonly palette?: Readonly<Record<string, IconFilterColor>> | undefined;
    /** Room around the icon on every side, as a share of its size (0..0.5). */
    readonly margin?: number | undefined;
    readonly glsl: string;
}
export declare function defineIconFilter<const T extends IconFilterDefinition>(definition: T): T;
