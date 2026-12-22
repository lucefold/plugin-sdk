/**
 * Card skin author contract (ADR-0035): a card skin is what the `card` aspect
 * picks (`{ "use": "<id>", "params": { … } }`) to draw the host card body.
 * Widgets with the default surface paint over it. A widget that declares
 * `surface: "owns"` supplies its own artwork. Filled icons retain their own
 * crop and alpha above the card. Choose one of three implementations.
 *
 * - a **painter** (`paint`): Canvas2D, painted once per theme into a texture
 *   every card shows — a static look, cheap at any card count;
 * - a **pattern** (`pattern`): a GLSL function rendered into ONE shared
 *   texture of `size`² px, re-rendered `fps` times a second while a card
 *   showing it is visible, colored from the theme's palette — a live texture
 *   whose cost does not grow with the card count (see "Pattern contract");
 * - a **surface** (`glsl`): a GLSL function the content card shader runs per
 *   pixel of each card, with the card's own state (hover, press, pointer,
 *   selection, time) and the skin's params — a live look per card.
 *
 * ```js
 * // plugin.json: "contributes": { "cardSkins": [{ "id": "acme.glass", "name": "Glass" }] }
 * const glass = {
 *   id: "acme.glass",
 *   params: { glow: { type: "number", default: 0.6, min: 0, max: 1 }, tint: { type: "color", default: "#5ad8ff" } },
 *   animated: true,
 *   pointer: true,
 *   glsl: `
 *     vec4 surface(Card card, Params params) {
 *       float wave = 0.5 + 0.5 * sin(card.uv.x * 9.0 + card.time);
 *       float spot = 1.0 - smoothstep(0.0, 0.6, distance(card.uv, card.pointer));
 *       vec3 color = mix(card.fill.rgb, params.tint.rgb, wave * params.glow * 0.3 + spot * card.hover * 0.4);
 *       return vec4(color, card.fill.a);
 *     }`
 * };
 * export default { cardSkins: [glass] };
 * ```
 *
 * Surface contract
 *
 * - `glsl` defines `vec4 surface(Card card, Params params)` and any helpers it
 *   needs. Return the body color as **straight sRGB** with alpha, each channel
 *   clamped to 0..1. The host premultiplies once, applies classic selection
 *   above the body and composites widget content on the rounded card. The host
 *   handles borders, interaction effects, stage bend and transitions.
 * - `Card` carries `uv` (0..1, y up), `size` (px), `hover`, `press`,
 *   `pointer` (card-local 0..1), `time` (seconds), `selected`, the card's
 *   `fill` (its resting paint: the host draws the classic selection over
 *   your result), `border` and `accent` paints (straight sRGB), and where it
 *   sits in the elevation language (ADR-0041): `level`, its depth in the
 *   entity tree (0 on the page the desktop presents, one more for each host
 *   it is presented on or in: an in-place host, a popup, a window), and
 *   `height`, its presented height above the ground in model px (its
 *   structure step, its state lifts, a landing's descent: the height its
 *   shadow and light are drawn for; negative when it sinks below the
 *   ground), and `emphasis`, how much it is the entity of interest (0 … 1:
 *   hovered, in hand, a drop target, a raised selection, a layout's focus;
 *   its shadows take the full light at 1 and the theme's resting share at
 *   0). `elevationLightAlpha` (`@lucefold/plugin-sdk/color`) is the
 *   light law the host applies to `height` after your surface.
 * - `Params` has one field per param, in table order: `number` → `float`,
 *   `boolean` → `float` (0 or 1), `color` → `vec4` (straight sRGB, alpha
 *   from `#rrggbbaa` / `#rgba`, else 1), `enum` → `int` (the option's
 *   index). Names are ASCII letters and digits starting with a letter, no
 *   GLSL keyword or reserved word, and not starting with `u` + a capital or
 *   `luce`.
 * - The code may not declare `uniform`, `varying`, `attribute` or `layout`
 *   storage, define `main`, write `gl_FragColor` / `gl_FragData` or
 *   `discard`, use `#version` / `#extension` / `#pragma` / `#line` /
 *   `#include` or a backslash line continuation, or use
 *   identifiers starting with `u` + a capital letter or `luce` (the
 *   host's names). The host's helper functions are not part of the contract:
 *   give your helpers your own prefix. Params and GLSL have no size limit of
 *   their own: a surface whose uniforms or code the GPU cannot take fails to
 *   link and is taken out like any compile error.
 * - `animated: true` when the result changes with `card.time` on its own (the
 *   desktop keeps rendering while such a card is visible and motion is not
 *   reduced); `pointer: true` when it reads `card.pointer` (a pointer move
 *   over a hovered card renders a frame). Without them the surface only
 *   changes on frames the card's own state produces.
 *
 * A surface is compiled when it is first selected, inside the desktop's
 * preparation barrier — never in the middle of a gesture. A compile error
 * takes the skin out: the `card` aspect falls back to its default with a
 * warning, and the plugin shows the compiler's message at
 * `default.cardSkins.<index>`. A surface that stalls the GPU (the device
 * resets, or the desktop dies while drawing it) is taken out the same way
 * and stays out until its GLSL changes: keep it cheap per pixel.
 *
 * Pattern contract
 *
 * ```js
 * const weave = defineCardSkin({
 *   id: "acme.weave",
 *   size: 128,          // the shared texture is 128×128 px, stretched to cover each card
 *   fps: 30,            // re-rendered at most 30 times a second; omit for a still pattern
 *   repeat: true,       // it tiles seamlessly: edge texels filter against the opposite edge
 *   params: { speed: { type: "number", default: 1, min: 0, max: 4 } },
 *   palette: {
 *     base: { role: "skin-fluid-base", default: "#f8f9fd" },
 *     tones: { role: "skin-fluid", default: ["#ff6b4a", "#6c5ce7", "#0e9f9f"] }
 *   },
 *   pattern: `
 *     vec4 pattern(Texel texel, Params params, Palette palette) {
 *       float band = 0.5 + 0.5 * sin((texel.uv.x + texel.time * 0.1 * params.speed) * 6.2831853);
 *       return vec4(mix(palette.base.rgb, palette.tones[1].rgb, band * 0.4), 1.0);
 *     }`
 * });
 * ```
 *
 * - `pattern` defines `vec4 pattern(Texel texel, Params params, Palette palette)`
 *   and any helpers it needs. It returns one texel's color as **straight sRGB**
 *   with alpha, each channel 0..1 (clamped); alpha below 1 lets the card's
 *   resting fill show through. The host scales the square to the card's long
 *   edge, crops it centrally and composites the classic selection tint over
 *   it. Widget content and icons keep independent texture coordinates.
 * - `Texel` carries `uv` (0..1 across the texture, y up, as `card.uv`),
 *   `size` (the texture edge in px) and `time` (seconds; 0 for a still
 *   pattern). There is no per-card input: every card shows the same texture.
 * - `Params` is built from `params` as for a surface (same types and
 *   names). A param change re-renders the texture; nothing recompiles.
 * - `Palette` has one field per `palette` entry, in table order (names follow
 *   the param name rules). `role` names a color of the theme's palette — the
 *   `<role>` of `--luce-color-<role>`, one of the colors the desktop scene
 *   reads, such as `fill-accent`, `surface-card` or `skin-fluid`.
 *   A single-color role takes a
 *   `default` color and reads as `vec4`; a color-list role (`skin-fluid`,
 *   `skin-paper-tones`, `skin-mesh-gradient`) takes a list of N colors and
 *   reads as `vec4[N]`. Colors are straight sRGB with alpha. Where the theme
 *   gives no usable value — or a shorter list — the `default` entries stand
 *   in. A theme change rewrites the palette and re-renders the texture;
 *   nothing recompiles.
 * - The GLSL rules of a surface apply (no storage qualifiers, no `main`, no
 *   output writes, no directives, no host names). `size` is a whole number
 *   of px above 0, at most the GPU's maximum texture size (a larger one takes
 *   the skin out with that reason); `fps` a number above 0 (the texture
 *   re-renders at most once per desktop frame); a palette list holds at least
 *   one color.
 * - Cost: one `size`² draw per frame the gate opens (`fps`), only while a
 *   card showing the skin is on screen and motion is not reduced; the desktop
 *   does not render faster for it. Compile errors and GPU stalls take the
 *   skin out as they do a surface's.
 */
import type { GpuWidgetTokens } from "./gpu.js";
import type { ParamTable } from "./params.js";
export interface CardPaintContext {
    readonly context: CanvasRenderingContext2D;
    /** Backing-store size in px. Do not resize the canvas. */
    readonly size: {
        readonly width: number;
        readonly height: number;
    };
    /** The live scene theme (same token snapshot GPU widgets receive). */
    readonly tokens: GpuWidgetTokens;
}
/** A Canvas2D card skin. `paint` is pure: it runs when the appearance changes, never per frame. */
export interface CardPainterDefinition {
    readonly id: string;
    paint(context: CardPaintContext): void;
}
/** A GLSL card skin: `vec4 surface(Card card, Params params)` (see the module comment). */
export interface CardSurfaceDefinition {
    readonly id: string;
    readonly params?: ParamTable | undefined;
    readonly glsl: string;
    readonly animated?: boolean | undefined;
    readonly pointer?: boolean | undefined;
}
/**
 * A palette color a pattern reads: `role` is the `<role>` of
 * `--luce-color-<role>`; `default` is one color (`#rrggbb`, `#rrggbbaa`,
 * `#rgb`, `#rgba`) for a single-color role, read as `vec4`, or a list of N
 * colors for a color-list role, read as `vec4[N]`.
 */
export interface CardPatternColor {
    readonly role: string;
    readonly default: string | readonly string[];
}
/** A shared-texture card skin: `vec4 pattern(Texel texel, Params params, Palette palette)` (see "Pattern contract"). */
export interface CardPatternDefinition {
    readonly id: string;
    /** Edge of the square shared texture in px. */
    readonly size: number;
    /** Re-renders per second while a card showing it is visible; omitted: a still pattern. */
    readonly fps?: number | undefined;
    /** The pattern tiles seamlessly: sampling wraps around its edges. */
    readonly repeat?: boolean | undefined;
    readonly params?: ParamTable | undefined;
    readonly palette?: Readonly<Record<string, CardPatternColor>> | undefined;
    readonly pattern: string;
}
export type CardSkinDefinition = CardPainterDefinition | CardPatternDefinition | CardSurfaceDefinition;
export declare function defineCardSkin<const T extends CardSkinDefinition>(definition: T): T;
