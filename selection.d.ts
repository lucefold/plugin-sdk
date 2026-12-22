/**
 * Selection effect author contract (ADR-0035 iteration 4): a selection effect
 * is what the `selection` and `marquee` aspects pick
 * (`{ "use": "<id>", "params": { … } }`) to draw selected cards and the
 * marquee rectangle. It is GLSL the desktop's card and marquee shaders run,
 * with the selection's own state and the effect's params.
 *
 * ```js
 * // plugin.json: "contributes": { "selectionEffects": [{ "id": "acme.misprint", "name": "Misprint" }] }
 * const misprint = {
 *   id: "acme.misprint",
 *   params: { ink: { type: "color", default: "#ff4f7b" }, offset: { type: "number", default: 2, min: 0, max: 6 } },
 *   card: `
 *     vec4 overlay(Card card, Selection selection, vec4 base, Params params) {
 *       float edge = 1.0 - smoothstep(0.0, 2.0, abs(selection.distance + params.offset));
 *       vec3 ink = params.ink.rgb * params.ink.a;
 *       return vec4(mix(base.rgb, ink * base.a, edge * selection.strength * 0.8), base.a);
 *     }`,
 *   marquee: `
 *     vec4 wireframe(Marquee marquee, Params params) {
 *       float ring = 1.0 - smoothstep(0.0, 1.5, abs(marquee.distance));
 *       return vec4(params.ink.rgb, 1.0) * ring;
 *     }`
 * };
 * export default { selectionEffects: [misprint] };
 * ```
 *
 * - `card` defines `vec4 overlay(Card card, Selection selection, vec4 base,
 *   Params params)`, run on every card that is selected, focused or (with
 *   a `rig.recede`) dimmed. `base` is the card's color after its fill,
 *   skin, media and border, **premultiplied**; return premultiplied. The
 *   host lays the drop zone, resize handles, rim light and hover sheen on
 *   top. Without `card`, selected and focused cards show the host's classic
 *   look (accent fill and border). Whatever the overlay draws, the host lays
 *   its keyboard-focus ring over a focused card that is not selected (a
 *   selected card is marked by the overlay itself).
 * - `Card` is the card surface struct (`@lucefold/plugin-sdk/card`), its
 *   `level`, `height` and `emphasis` (ADR-0041) included. `Selection`
 *   carries `strength` (committed 1, live-marquee preview 0.55, blooming),
 *   `pending`, `focused`, `dim`, `confirm` (the one-shot commit envelope),
 *   `confirmProgress`, `confirmAge` (seconds, −1 when none), `confirmPhase`,
 *   `time` (seconds; 0 while the effect is off and under reduced motion),
 *   `seed` (stable per card), `distance` (px to the card edge, negative
 *   inside), `radius`, `facing`, `viewOffset`, `dark`, and the accent
 *   family `accent` / `glow` / `deep` / `ink`.
 * - `marquee` defines `vec4 wireframe(Marquee marquee, Params params)` (the
 *   marquee's premultiplied color; alpha ≤ 0.0004 is discarded) and may
 *   define `vec4 burst(Marquee marquee, float progress, Params params)`, the
 *   one-shot burst played over the final rectangle for 1.15 s when a marquee
 *   settles. `Marquee` carries `point` (px from the center, y up), `size`,
 *   `distance`, `radius`, `borderWidth`, `margin`, `outer` / `inner`
 *   coverage, the frame's `fill` / `border` paints (straight), `time`,
 *   `glow`, `deep`, `ink`. `marqueeMargin` (px, 0 or more) grows the quad so
 *   the wireframe can draw past the rectangle. Without `marquee`, the
 *   marquee keeps the classic dashed ring.
 * - `marqueeFrame` (needs `marquee`) sets the frame the wireframe draws over —
 *   what `marquee.fill` / `.border` / `.borderWidth` / `.radius` /
 *   `.outer` / `.inner` carry. A paint is a theme color (`token`: `fillAccent`,
 *   `contentSecondary`, `surfaceCard`, `surfaceGround`) at an optional
 *   `alpha` (0 … 1, default the color's own); `fill: null` paints none.
 *   Every field it omits keeps the default frame: fill `fillAccent` at 0.08,
 *   border `fillAccent`, `borderWidth` 1, `radius` 10 (px, 0 or more). This is how a
 *   wireframe reads theme colors beyond the accent family.
 * - `rig` (needs `card`) switches on host motion of the selected cards,
 *   which the host runs (the overlay only paints): `confirmMs` (how long the
 *   confirm clock behind `selection.confirmPhase` runs after a commit, ms
 *   above 0, default 700); `lift: { liftPx, bobPx }` (the selection lift while the
 *   aspect's `lift` is `classic`, with an idle bob); `float: { pendingLiftPx,
 *   pulseLiftPx }` (every card idles on the bob, selected cards lean into it,
 *   pending and commit-pulse rises lift them further); `recede: { liftPx? }`
 *   (while a selection exists, unselected cards dim — the overlay then also
 *   runs on them, `selection.dim` — and sink by `liftPx`, 0 only dimming;
 *   omitted, by the host's recess depth); `squash` (a
 *   squash-stretch spring over the confirm clock); `grow: { scale, liftPx }`
 *   (selected cards grow by `scale` and lift by `liftPx`); `turn` (one Y-turn
 *   over the confirm clock); `fanTilt` (selected cards tilt a few degrees,
 *   damped, by their seed). Distances (model px) and `scale` are 0 or more.
 * - `Params` and the code rules are the card surface's: one field
 *   per param (`number` / `boolean` → `float`, `color` → `vec4`, `enum` →
 *   `int`); no `uniform` / `varying` / `attribute` / `layout`, no `main`, no
 *   `gl_FragColor` / `discard`, no `#version` / `#extension` / `#pragma` /
 *   `#line` / `#include`, no backslash line continuation, no names starting
 *   with `u` + a capital or `luce`. No size limit of its own: what the
 *   GPU cannot take fails to compile or link.
 * - `animated: true` when the overlay changes with `selection.time` on its
 *   own (a selected visible card then redraws every frame while motion is
 *   not reduced); without it the overlay must not read `selection.time`.
 *   `pointer: true` when it reads `card.pointer`.
 *
 * - Settings offers the effect to the aspects of what it draws: `selection`
 *   if it has `card`, `marquee` if it has `marquee`. An effect's colors are
 *   its own params (`color` params, the host passes no palette of its own
 *   beyond the accent family, the muted ink and the frame paints).
 * - Each chunk's macros end with it (`#undef`); an `#if` must be closed.
 *
 * Only the chosen effect compiles, inside the desktop's preparation barrier.
 * A compile error, or a GPU stall while drawing it, takes the effect out: the
 * aspect falls back to `classic` with a warning and the plugin shows the
 * reason at `default.selectionEffects.<index>`.
 */
import type { ParamTable } from "./params.js";
/** A theme color a marquee frame paints with. */
export type MarqueeFrameToken = "fillAccent" | "contentSecondary" | "surfaceCard" | "surfaceGround";
/** A marquee frame paint: a theme color at `alpha` (0 … 1; default the color's own). */
export interface MarqueeFramePaint {
    readonly token: MarqueeFrameToken;
    readonly alpha?: number | undefined;
}
/** The frame a wireframe draws over; each omitted field keeps the default frame (see the module comment). */
export interface MarqueeFrameDefinition {
    readonly fill?: MarqueeFramePaint | null | undefined;
    readonly border?: MarqueeFramePaint | undefined;
    readonly borderWidth?: number | undefined;
    readonly radius?: number | undefined;
}
/** The host motion an effect switches on for its cards (see the module comment); each omitted field is off. */
export interface SelectionRigDefinition {
    readonly confirmMs?: number | undefined;
    readonly lift?: {
        readonly liftPx: number;
        readonly bobPx: number;
    } | undefined;
    readonly float?: {
        readonly pendingLiftPx: number;
        readonly pulseLiftPx: number;
    } | undefined;
    readonly recede?: {
        readonly liftPx?: number | undefined;
    } | undefined;
    readonly squash?: boolean | undefined;
    readonly grow?: {
        readonly scale: number;
        readonly liftPx: number;
    } | undefined;
    readonly turn?: boolean | undefined;
    readonly fanTilt?: boolean | undefined;
}
/** A GLSL selection effect (see the module comment). */
export interface SelectionEffectDefinition {
    readonly id: string;
    readonly params?: ParamTable | undefined;
    /** `vec4 overlay(Card card, Selection selection, vec4 base, Params params)`. */
    readonly card?: string | undefined;
    /** `vec4 wireframe(Marquee marquee, Params params)`, optionally `burst(...)`. */
    readonly marquee?: string | undefined;
    /** Model px the marquee quad grows by on every side (0 or more, default 0). */
    readonly marqueeMargin?: number | undefined;
    /** The frame the wireframe draws over (needs `marquee`). */
    readonly marqueeFrame?: MarqueeFrameDefinition | undefined;
    /** Host motion of the selected cards (needs `card`). */
    readonly rig?: SelectionRigDefinition | undefined;
    readonly animated?: boolean | undefined;
    readonly pointer?: boolean | undefined;
}
export declare function defineSelectionEffect<const T extends SelectionEffectDefinition>(definition: T): T;
