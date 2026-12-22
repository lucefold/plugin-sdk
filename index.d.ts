/**
 * Plugin entry-module API (`plugin.json` → `entry`, ADR-0035).
 *
 * The module's default export is an object keyed like the manifest's
 * `contributes`; each entry implements one id the manifest declares:
 *
 * ```js
 * // plugin.json: "contributes": { "scenes": [{ "id": "acme.dots", … }] }
 * import {
 *   definePlugin,
 *   defineWidget,
 *   defineLayout,
 *   defineCardSkin,
 *   defineScene,
 *   defineTransition,
 *   defineHover,
 *   defineSelectionEffect,
 *   defineIconFilter
 * } from "@lucefold/plugin-sdk";
 * export default definePlugin({
 *   scenes: [dotsScene],
 *   cardSkins: [paperSkin],
 *   widgets: [dialWidget],
 *   transitions: [pop],
 *   hovers: [bouncy],
 *   selectionEffects: [misprint],
 *   iconFilters: [duotone]
 * });
 * ```
 *
 * A plain `.mjs` exports the object directly; `definePlugin` and the
 * `define*` helpers are typed identity functions for TypeScript authors.
 * Every `define*` helper and `*Definition` interface is exported both here
 * and from its point subpath (`/gpu`, `/layout`, `/card`, `/scene`,
 * `/transition`, `/hover`, `/selection`, `/icon-filter`).
 *
 * A plugin that shares running code with other plugins (`plugin.json`
 * `services`) exports a setup function instead, which the host calls once
 * every service it uses is provided and again whenever one is replaced
 * (ADR-0051):
 *
 * ```js
 * export default definePlugin((ctx) => {
 *   const spectrum = ctx.service("acme.audio.spectrum");
 *   ctx.provide("acme.viz.palette", createPalette(spectrum));
 *   return { widgets: [barsWidget(spectrum)] };
 * });
 * ```
 *
 * Every declared id must be provided and nothing undeclared may be. Each
 * implementation owns its lifetime (a scene's `create` / `dispose`); async
 * setup is top-level `await`; package files are addressed relative to the
 * module, `new URL("./file.png", import.meta.url)`.
 *
 * Plugins run in the desktop renderer's realm: they are trusted code, not
 * sandboxed. Do not reach for Node, Electron, IPC, or other plugins' globals.
 */
import { defineCardSkin, type CardPaintContext, type CardPainterDefinition, type CardPatternColor, type CardPatternDefinition, type CardSkinDefinition, type CardSurfaceDefinition } from "./card.js";
import { defineGpuWidget, defineWidget, type GpuWidgetContext, type GpuWidgetDefinition, type WidgetContext, type WidgetDefinition } from "./gpu.js";
import { defineHover, type HoverFeelDefinition, type MotionTuning } from "./hover.js";
import { defineIconFilter, type IconFilterColor, type IconFilterDefinition } from "./icon-filter.js";
import { defineLayout, type LayoutArrangeInput, type LayoutDefinition, type LayoutScroll, type LayoutSlot, type LayoutStepMotion } from "./layout.js";
import type { Diagnostic, Label, Param, ParamLocation, ParamOption, ParamTable, ParamValue, ParamValues } from "./params.js";
import { defineScene, type DesktopSceneContext, type DesktopSceneDefinition, type DesktopSceneInstance } from "./scene.js";
import { defineSelectionEffect, type MarqueeFrameDefinition, type SelectionEffectDefinition, type SelectionRigDefinition } from "./selection.js";
import { defineTransition, type TransitionCue, type TransitionDefinition, type TransitionDurations, type TransitionFrameContext, type TransitionPhase, type TransitionPurpose, type TransitionUnit, type UnitTransitionState } from "./transition.js";
export { defineCardSkin, defineGpuWidget, defineHover, defineIconFilter, defineLayout, defineScene, defineSelectionEffect, defineTransition, defineWidget, type CardPaintContext, type CardPainterDefinition, type CardPatternColor, type CardPatternDefinition, type CardSkinDefinition, type CardSurfaceDefinition, type DesktopSceneContext, type DesktopSceneDefinition, type DesktopSceneInstance, type Diagnostic, type GpuWidgetContext, type GpuWidgetDefinition, type HoverFeelDefinition, type IconFilterColor, type IconFilterDefinition, type Label, type LayoutArrangeInput, type LayoutDefinition, type LayoutScroll, type LayoutSlot, type LayoutStepMotion, type MarqueeFrameDefinition, type MotionTuning, type Param, type ParamLocation, type ParamOption, type ParamTable, type ParamValue, type ParamValues, type SelectionEffectDefinition, type SelectionRigDefinition, type TransitionCue, type TransitionDefinition, type TransitionDurations, type TransitionFrameContext, type TransitionPhase, type TransitionPurpose, type TransitionUnit, type UnitTransitionState, type WidgetContext, type WidgetDefinition };
/** What an entry module provides, keyed like `contributes`. */
export interface LucePluginModule {
    readonly widgets?: readonly GpuWidgetDefinition[];
    readonly layouts?: readonly LayoutDefinition[];
    /** Card skins (`defineCardSkin`, `@lucefold/plugin-sdk/card`): Canvas2D painters, GLSL patterns or GLSL surfaces. */
    readonly cardSkins?: readonly CardSkinDefinition[];
    readonly scenes?: readonly DesktopSceneDefinition[];
    /** Scene transitions (`defineTransition`, `@lucefold/plugin-sdk/transition`). */
    readonly transitions?: readonly TransitionDefinition[];
    /** Hover feels (`defineHover`, `@lucefold/plugin-sdk/hover`). */
    readonly hovers?: readonly HoverFeelDefinition[];
    /** Selection effects (`defineSelectionEffect`, `@lucefold/plugin-sdk/selection`). */
    readonly selectionEffects?: readonly SelectionEffectDefinition[];
    /** Icon filters (`defineIconFilter`, `@lucefold/plugin-sdk/icon-filter`). */
    readonly iconFilters?: readonly IconFilterDefinition[];
}
/**
 * What the host hands a setup function. Everything taken through it is given
 * back when the plugin stops: when it is turned off or updated, or when a
 * service it uses goes away (it starts again once the service is back).
 */
export interface LucePluginContext {
    /** A service this plugin declares in `services.uses`; always provided while the setup runs. */
    service<T = unknown>(id: string): T;
    /** Provides a service this plugin declares in `services.provides`, until the plugin stops. */
    provide(id: string, value: unknown): void;
    /** Runs `setup` now; the function it returns runs when the plugin stops, newest first. */
    effect(setup: () => (() => void) | void): void;
    /** Aborted when the plugin stops: pass it to fetches, listeners and timers it starts. */
    readonly signal: AbortSignal;
}
/** A setup function's result: the contributions keyed like `contributes`, or a promise of them. */
export type LucePluginSetup = (ctx: LucePluginContext) => LucePluginModule | Promise<LucePluginModule>;
export declare function definePlugin<const T extends LucePluginModule | LucePluginSetup>(module: T): T;
/**
 * Stable string hash for identifiers and seeds. Returns unsigned 32-bit
 * FNV-1a over UTF-16 code units.
 */
export declare function fnv1a32(text: string): number;
