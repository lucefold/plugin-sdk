/**
 * GPU widget contract (`@lucefold/plugin-sdk/gpu`).
 *
 * A GPU widget paints a card face using Canvas2D or a host-rendered texture
 * layer. Hosts present it in the three scene (live texture on a curved card),
 * a DOM preview, or the developer playground. One definition runs unmodified in
 * all three hosts because every environment input reaches the widget through
 * `GpuWidgetContext` — never through globals.
 *
 * Widget lifecycle and drawing rules:
 * - Placement is host-owned physics; the widget owns its card-face local
 *   space (CSS px, DPR handled by the host).
 * - States and tokens are host-pushed read-only inputs; reduced-motion is
 *   enforced by the shared clock, not by widget author discipline.
 * - Idle means zero frames: painting only happens after invalidation or
 *   while declared time activity (every/tween) is running.
 * - Lifted elements ride the shared elevation law: drive the height with
 *   `createGpuWidgetLiftChannel` (motion half) and project the shadow with
 *   `ctx.elevation` (shadow half) — never hand-rolled tween curves or
 *   hand-rolled gradient shadows.
 */
import { type GpuMaterialColors } from "./color.js";
import type { ParamValue, ParamValues } from "./params.js";
import type { SceneTextureLayerOptions, SceneThreeModule } from "./scene.js";
/** Packed RGB + alpha: the paint of every token, the GPU scene's included. */
export interface GpuWidgetPaint {
    /** 0xRRGGBB. */
    color: number;
    /** 0..1. */
    alpha: number;
}
/**
 * Theme token snapshot handed to widgets. Field-for-field aligned with the
 * GPU scene theme so a widget's shader/canvas palette always matches the
 * stage; the engine has an alignment test guarding this.
 */
export interface GpuWidgetTokens {
    /** The theme's resolved mode: the one answer to "is the theme dark"
     *  (`isDarkTheme`, `@lucefold/plugin-sdk/color`). */
    mode: "light" | "dark";
    /** Surface, reflection and lettering tones of the source accent, before control adjustments. */
    readonly material: GpuMaterialColors;
    /** Desktop object surfaces (cards, containers, widgets):
     *  `--luce-color-surface-card`, `-card-sunken` and `-card-raised`, not the
     *  application window surfaces. They may be translucent (glass). Every
     *  color field is the palette role of its name (ADR-0048). */
    surfaceCard: GpuWidgetPaint;
    surfaceCardSunken: GpuWidgetPaint;
    surfaceCardRaised: GpuWidgetPaint;
    /** The opaque twins of `surfaceCard` and `surfaceCardRaised`: by default
     *  the (possibly translucent) surface composited over the ground. Draw
     *  these where a surface must be opaque instead of raising a card color's
     *  alpha to 1. */
    surfaceCardSolid: GpuWidgetPaint;
    surfaceCardRaisedSolid: GpuWidgetPaint;
    /** The stage behind everything. */
    surfaceGround: GpuWidgetPaint;
    /** An inverse chip (dark in a light theme) and its text. */
    surfaceInverse: GpuWidgetPaint;
    contentInverse: GpuWidgetPaint;
    /** Text and glyphs by emphasis. */
    contentPrimary: GpuWidgetPaint;
    contentSecondary: GpuWidgetPaint;
    contentTertiary: GpuWidgetPaint;
    /** Neutral control fills, by strength. */
    fillSubtle: GpuWidgetPaint;
    fillDefault: GpuWidgetPaint;
    fillStrong: GpuWidgetPaint;
    /** The strongest neutral fill (near-black in a light theme, near-white in
     *  a dark one) and what is drawn on it. */
    fillEmphasis: GpuWidgetPaint;
    contentOnEmphasis: GpuWidgetPaint;
    /** Edges: a resting card's or frame's (`strokeSubtle`), dividers and panel
     *  borders (`strokeDefault`), a hovered or emphasised one (`strokeStrong`),
     *  a focus ring (`strokeFocus`, the accent as foreground). */
    strokeSubtle: GpuWidgetPaint;
    strokeDefault: GpuWidgetPaint;
    strokeStrong: GpuWidgetPaint;
    strokeFocus: GpuWidgetPaint;
    /** The accent as a fill, as foreground (text, glyphs, rings, values on the
     *  base surface; contrast-safe for light accents) and what is drawn on its
     *  fill (white, or near-black on a light accent). An achromatic theme's
     *  accent is its emphasis: `fillEmphasis`, `contentPrimary` and
     *  `contentOnEmphasis`. */
    fillAccent: GpuWidgetPaint;
    contentAccent: GpuWidgetPaint;
    contentOnAccent: GpuWidgetPaint;
    /** The status tones, each the accent's three-part family. */
    fillDanger: GpuWidgetPaint;
    contentDanger: GpuWidgetPaint;
    contentOnDanger: GpuWidgetPaint;
    fillSuccess: GpuWidgetPaint;
    contentSuccess: GpuWidgetPaint;
    contentOnSuccess: GpuWidgetPaint;
    fillWarning: GpuWidgetPaint;
    contentWarning: GpuWidgetPaint;
    contentOnWarning: GpuWidgetPaint;
    /** Chrome drawn straight on the ground or a wallpaper, with no plate of
     *  its own: content by emphasis, the active and inactive marks (they
     *  differ by lightness and size, never hue), the soft halo behind them and
     *  a translucent backing. They follow the mode, not the wallpaper: dark
     *  content on a light halo in a light theme, the reverse in a dark one. */
    onMediaContent: GpuWidgetPaint;
    onMediaContentSecondary: GpuWidgetPaint;
    onMediaIndicator: GpuWidgetPaint;
    onMediaIndicatorInactive: GpuWidgetPaint;
    onMediaHalo: GpuWidgetPaint;
    onMediaFill: GpuWidgetPaint;
    /** Frosted-glass tint over a blurred backdrop: the primary surface color
     *  at the theme's frost alpha. */
    frostedTint: GpuWidgetPaint;
    /** Frosted-glass backdrop blur radius (CSS px). */
    frostBlur: number;
    fontFamily: string;
    /** Caption type size (px) and the emphasized weight: the desktop titles. */
    fontSizeCaption: number;
    fontWeightEmphasized: number;
    /** Display figures and headings, independent of compact labels. Width is a horizontal multiplier. */
    fontWeightDisplay: number;
    fontWidthDisplay: number;
    /** Offset ink behind display figures. Transparent disables the second impression. */
    displayOverprint: GpuWidgetPaint;
    /** Companion fills for a series of marks. Transparent follows the accent. */
    markSecondary: GpuWidgetPaint;
    markTertiary: GpuWidgetPaint;
    radiusExtraSmall: number;
    radiusSmall: number;
    radiusMedium: number;
    radiusLarge: number;
    /** Border width of cards and containers, and the finer grid rule (px). */
    strokeWidth: number;
    ruleWidth: number;
    /** Elevation shadow multipliers: opacity (0 = no shadows) and blur radius. */
    shadowStrength: number;
    shadowSoftness: number;
    /** The key light's share on an entity at rest (0 … 1, depth
     *  `restShadow`): hovered, carried and focused entities take the full
     *  light. */
    shadowRest: number;
    /** Whether the stage's own ground receives the scene's shadows (depth
     *  `groundShadow`: 0 no, the default; 1 yes). */
    shadowGround: number;
    /** The `elevation` aspect's heights (model px, ADR-0041): one level of the
     *  entity tree (a member above its host), a selected and a hovered entity
     *  above its base, a hovered card's icon and title above its face, a
     *  carried card. */
    elevationStep: number;
    /** A plate's child elements above its face at rest (model px). */
    elevationChild: number;
    elevationSelected: number;
    elevationHover: number;
    elevationDetail: number;
    elevationCarried: number;
    /** A popup's or a window's frame above the ground (model px). */
    elevationFloating: number;
    /** How deep absent or weakened things sink below their base: a positive
     *  depth (model px; the scale's −12). */
    elevationRecess: number;
    /** The scene's instant controls above the ground (model px): a live
     *  parameter panel anchored to what it adjusts, just above a hovered
     *  card's raised children and below a popup; it paints over a card in
     *  hand (paint order, not height). */
    elevationInstant: number;
    /** The scene's transient hints above the ground (model px): the band
     *  above every other. */
    elevationOverlay: number;
    /** The `timing` aspect's durations (ms): `fast`, `medium`, `slow`. */
    motionFastMs: number;
    motionDefaultMs: number;
    motionEmphasizedMs: number;
    /** Bounce of a lift on the way up — the hover feel's state-spring bounce
     *  the stage's own lifts rise with (`createGpuWidgetLiftChannel`). */
    motionLiftBounce: number;
}
/** The stage's default lift bounce (the default hover feel's, the
 *  renderer's state-spring lift): ζ 0.65, a lift that sails ~7% past its height
 *  and settles. */
export declare const GPU_WIDGET_DEFAULT_LIFT_BOUNCE = 0.35;
/** A paint as a CSS `rgba()` string (`colorToCss` on its color and alpha). */
export declare function gpuWidgetPaintToCss(paint: GpuWidgetPaint): string;
export declare function gpuWidgetPaintWithAlpha(paint: GpuWidgetPaint, alpha: number): GpuWidgetPaint;
/** `from` moved toward `to` by `t` (clamped to 0..1): the color per channel
 *  (`mixColors`), the alpha alongside. */
export declare function mixGpuWidgetPaints(from: GpuWidgetPaint, to: GpuWidgetPaint, t: number): GpuWidgetPaint;
/** Light fallback preset: the host's scene-token defaults (the base layer) as widget tokens; a host test pins the two equal. */
export declare const GPU_WIDGET_DEFAULT_TOKENS_LIGHT: GpuWidgetTokens;
/** Dark fallback preset, the host's dark defaults likewise: for mocks/playgrounds before a host pushes real tokens. */
export declare const GPU_WIDGET_DEFAULT_TOKENS_DARK: GpuWidgetTokens;
/**
 * Host-pushed card state. Semantics are contract, not decoration: `blocked`
 * must read as danger, `dragOver` must answer "can you accept a drop". The
 * widget receives states; it never tracks them from raw pointer events.
 */
export interface GpuWidgetStateSet {
    hovered: boolean;
    pressed: boolean;
    selected: boolean;
    focused: boolean;
    dragOver: boolean;
    blocked: boolean;
    /** The card is not shown (it sits on another page). The session paints
     *  nothing meanwhile: every paint request waits for one catch-up paint
     *  on show, which runs synchronously and still sees `hidden: true`, so
     *  values that changed off screen land settled. Time tasks keep running;
     *  a widget should drop its ambient ones. */
    hidden: boolean;
}
export declare const GPU_WIDGET_EMPTY_STATES: GpuWidgetStateSet;
export interface GpuWidgetSize {
    /** CSS px. The backing store is host-scaled by `media.dpr`. */
    width: number;
    height: number;
}
export type GpuWidgetPointerEventKind = "pointerdown" | "pointermove" | "pointerup" | "click";
/** Normalized card-face coordinates: (0,0) top-left, (1,1) bottom-right. */
export interface GpuWidgetPointerPoint {
    u: number;
    v: number;
    /** On scene pointerdown, claim this drag for a control. The host skips
     *  layout drag and click. Finish on pointerup, including cancellation. */
    capture?(): void;
    /** The pointerup ended a cancelled press. Discard any preview. */
    readonly cancelled?: boolean;
}
export interface Disposable {
    dispose(): void;
}
export type GpuWidgetMotionPreset = "fast" | "default" | "emphasized";
/**
 * How long and how springy a widget motion is: the one timing shape of
 * `ctx.time.tween`, `createGpuWidgetLiftChannel` and the widget face
 * springs (`createSpringValues`, `createTextMorphs`, `createListMotion`).
 * Each of them names its own default preset and bounce.
 */
export interface GpuWidgetMotionTiming {
    /** Duration preset, read from the motion tokens. */
    preset?: GpuWidgetMotionPreset;
    /** Explicit duration in ms; wins over `preset`. */
    duration?: number;
    /** Bounce of the spring (`springFromDuration`, `@lucefold/plugin-sdk/motion`):
     *  0 lands critically damped; above 0 the value sails past its target and
     *  swings back. */
    bounce?: number;
}
/** The duration of `timing` in ms, never negative: its `duration`, else its
 *  preset's token (`fallback` when it names no preset). */
export declare function gpuWidgetMotionDurationMs(tokens: GpuWidgetTokens, timing: GpuWidgetMotionTiming, fallback?: GpuWidgetMotionPreset): number;
/**
 * A one-shot tween. Preset default "default". Without `bounce` progress
 * follows `ease`; with it, the spring form: progress follows the spring law
 * and `ease` is ignored, and the tween completes when the spring settles on 1
 * under the shared settle rule.
 */
export interface GpuWidgetTweenOptions extends GpuWidgetMotionTiming {
    /** Progress easing; defaults to the stage standard cubic-bezier(0.23,1,0.32,1). */
    ease?: (t: number) => number;
    /** Spring form only: progress velocity at the start, per second — a spring
     *  that takes over a moving value continues from its speed. Default 0. */
    velocity?: number;
    /** Frames per second the tween may ask for (Plugin API 1.2): it steps on
     *  the shared clock's grid of the interval, as `every` does, and lands on
     *  the same curve, sampled more coarsely. Display rate when absent. Every
     *  step repaints the face and updates its live texture, so a face that
     *  moves for long or often (a pointer-driven control, a marquee) names
     *  its budget. */
    fps?: number;
    /**
     * Called each step with the progress: eased 0..1, or the spring's (past 1
     * while a bouncing spring overshoots); exactly once, with 1, when
     * reduced-motion.
     */
    onUpdate(progress: number): void;
    onComplete?(): void;
}
/**
 * Shared widget clock. Widgets never write `requestAnimationFrame` themselves:
 * declared activity is the only frame source, so an idle widget costs zero
 * frames and the host can sleep the whole scene.
 */
export interface GpuWidgetTime {
    /** Host clock, ms: the page's shared frame clock, the same time line for
     *  every widget (only differences, and phases derived from it, carry
     *  meaning). Derive an ambient phase from it, never from accumulated dt:
     *  then the phase at an instant does not depend on when the session
     *  mounted. */
    now(): number;
    /**
     * Ambient recurring task. `fps` is a budget declaration (default 60) — the
     * callback fires at most that often, with dt in seconds since ITS last run
     * on the host clock. Runs fall on the shared clock's grid of the interval
     * (multiples of 1000 / fps), so tasks of the same or harmonic rates, in any
     * widget, share frames. Dispose to stop. The host sleeps until the task is
     * due (a 2 fps caret costs two frames a second, not display rate) and calls
     * `definition.update` on the frames where a task ran.
     */
    every(cb: (dtSeconds: number) => void, options?: {
        fps?: number;
    }): Disposable;
    /**
     * One-shot tween, eased or (with `bounce`) a spring. Duration resolves from
     * `duration` ?? `preset` → tokens.
     * When `context.reducedMotion` is set the tween completes instantly (single
     * onUpdate(1) + onComplete), so pointer-following motion degrades for free.
     */
    tween(options: GpuWidgetTweenOptions): Disposable;
    /** setTimeout on the shared clock; participates in frame scheduling. */
    delay(ms: number, cb: () => void): Disposable;
}
/** Plugin API 1.4. A private card scene, rendered by the host after `paint`.
 * For full typing use `GpuWidgetTextureLayer<typeof import("three")>`; use
 * the host's THREE at runtime and register inputs with `ctx.own`. */
export interface GpuWidgetTextureLayer<Three extends SceneThreeModule = SceneThreeModule> {
    readonly THREE: Three;
    readonly scene: InstanceType<Three["Scene"]>;
    /** Orthographic -1..1 at z=1 by default. Choose the camera before first paint. */
    camera: InstanceType<Three["Camera"]>;
}
/** One retained face. Layout uses CSS px; backing dimensions include `dpr`. */
export interface GpuWidgetMedia {
    readonly canvas: HTMLCanvasElement;
    /** The default face. Its CSS-pixel transform follows backing-store resets. */
    readonly ctx2d: CanvasRenderingContext2D;
    readonly dpr: number;
    /** Live host preference for reduced off-screen image retention. */
    readonly lowMemory?: boolean;
    /** Await once in `setup` or `restore` instead of using `ctx2d`. Build the
     * scene there, then update its pose and uniforms in `paint`. The host
     * owns the target, resolution, presentation and lifetime. */
    createTextureLayer?(options?: SceneTextureLayerOptions): Promise<GpuWidgetTextureLayer>;
    /** Schedule a paint, including after an asynchronous input changes. */
    markDirty(): void;
}
/** Per-instance key/value storage: JSON values under the host's per-item and
 *  per-instance quotas. */
export interface GpuWidgetStorage {
    get<T = unknown>(key: string): Promise<T | undefined>;
    set(key: string, value: unknown): Promise<void>;
}
export interface GpuWidgetSettingsSnapshot {
    readonly values: ParamValues;
    readonly overrides: ParamValues;
}
/** Declared, validated per-instance preferences managed by the host. */
export interface GpuWidgetSettings {
    readonly ready: Promise<void>;
    readonly values: ParamValues;
    readonly overrides: ParamValues;
    get<T extends ParamValue = ParamValue>(key: string): T | undefined;
    has(key: string): boolean;
    onChanged(cb: (snapshot: GpuWidgetSettingsSnapshot) => void): Disposable;
    set(key: string, value: ParamValue): Promise<void>;
    reset(key?: string): Promise<void>;
}
/** The longest storage key the host accepts. */
export declare const GPU_WIDGET_STORAGE_MAX_KEY_LENGTH = 128;
export interface GpuWidgetHostInfo {
    /** Which host environment this instance runs in. */
    name: "scene" | "manager" | "playground" | "mock";
    /** Copy identity: every placement gets its own instanceId. */
    instanceId: string;
}
/** Screen-space rect (viewport CSS px) anchoring the IME candidate window. */
export interface GpuWidgetTextAnchor {
    left: number;
    top: number;
    width: number;
    height: number;
}
/** Resolved elevation-shadow appearance for one lift height (the stage's
 *  shared height-to-shadow calculation). */
export interface GpuWidgetElevationShadowParams {
    /** Where the key light throws the shadow (CSS px, y down). */
    offsetXPx: number;
    offsetYPx: number;
    /** The key light's penumbra as a canvas `shadowBlur` (2σ, CSS px). */
    blurPx: number;
    /** Darkness under a caster wide enough to hide the whole light (key light
     *  plus sky); narrow casters land lighter. */
    opacity: number;
    /** Always 0: the penumbra comes from the light's size, not an inset core.
     *  @deprecated Kept for source compatibility. */
    umbraInsetPx: number;
}
/** The elevation light ignores per-call tunings: one light for every caster.
 *  @deprecated Kept for source compatibility; the value has no effect. */
export type GpuWidgetElevationTuning = "contact" | "child";
/** Options shared by the elevation API's draw calls. */
export interface GpuWidgetElevationDrawOptions {
    /** @deprecated Ignored: one light for every caster. */
    tuning?: GpuWidgetElevationTuning;
    /** The colour (0xRRGGBB) of the field the shadow falls on, for a widget
     *  that paints its own fixed field; the shadow darkens toward a share of
     *  it, as the stage's do toward its ground. Default: the theme ground. */
    ground?: number;
    /** How much the lifted element is the focus, 0 … 1 (default 1): at 1 its
     *  shadow takes the full light, at 0 the theme's resting share
     *  (`tokens.shadowRest`), as the stage's entities do. An element a widget
     *  lifts is usually lifted because it is engaged (hovered, pressed), so
     *  the default is full; pass a lower value for an element raised at rest. */
    emphasis?: number;
    /** The caster's opacity, 0 … 1 (default 1): a caster hides the light by
     *  how opaque it is, so a translucent element casts in proportion. The
     *  context's `globalAlpha` (the element's fade) applies on top, as it does
     *  to every canvas shadow. */
    opacity?: number;
}
/**
 * The stage's elevation-shadow primitive, offered to widgets through the base
 * context. One shared light, never re-tuned per call site: a key light whose
 * offset and penumbra grow with height, plus a soft sky straight above; the
 * darkness is the silhouette's share of the light it hides, so a thin stroke
 * casts a faint shadow and a wide slab a full one, and a translucent caster
 * casts by its opacity. Shadows darken toward a share of the ground colour,
 * not black. The host scales the light by the theme's depth
 * (`tokens.shadowStrength`, `shadowSoftness`, `shadowRest`), as it does the
 * stage's own shadows.
 * This is the SHADOW half of the lift primitive; the motion half (how lift
 * heights animate) is `createGpuWidgetLiftChannel`.
 */
export interface GpuWidgetElevationApi {
    shadow(liftPx: number, tuning?: GpuWidgetElevationTuning, 
    /** As GpuWidgetElevationDrawOptions.emphasis (default 1). */
    emphasis?: number): GpuWidgetElevationShadowParams;
    /** Draw the resolved shadow for a rect in the caller's 2D surface
     *  (coordinates in CSS px, DPR already handled by the caller's transform);
     *  `radius` defaults to `tokens.radiusExtraSmall`. */
    drawShadow(ctx2d: CanvasRenderingContext2D, rect: GpuWidgetTextAnchor, liftPx: number, options?: GpuWidgetElevationDrawOptions & {
        radius?: number;
    }): void;
    /**
     * Draw the resolved shadow of arbitrary OPAQUE silhouettes (glyphs, icons,
     * small controls): the caller's draw routine fills or strokes the shapes
     * with the current style, and only their shadow lands (the shapes
     * themselves are drawn off the surface). Use this instead of `drawShadow`
     * whenever the lifted element is not a solid slab — shadows belong to
     * opaque bodies (text, checkboxes), never to translucent fills or empty
     * space. The routine must not change the fill, stroke or shadow style.
     */
    drawSilhouette(ctx2d: CanvasRenderingContext2D, draw: () => void, liftPx: number, options?: GpuWidgetElevationDrawOptions): void;
}
/**
 * Declarative lift driver for card-face elements — the MOTION half of the
 * elevation primitive (`ctx.elevation` is the shadow half). The channel moves
 * like the stage's own lifts: it rises on a spring over the geometry duration
 * (the "emphasized" token) with the host's lift bounce
 * (`tokens.motionLiftBounce`) and falls critically damped, so it never dips
 * below its rest. A retarget continues from the current height and speed
 * (never snapping); reduced-motion completes instantly via the shared clock,
 * for free.
 *
 * The contract that makes body and shadow agree: read `channel.px` in paint
 * and feed the SAME value to the caster's screen displacement AND to
 * `ctx.elevation.draw*` — one height reading, never two.
 */
export interface GpuWidgetLiftChannel extends Disposable {
    /** Current lift in CSS px: the activation times `options.px`, briefly past
     *  `options.px` while a bouncing rise overshoots. */
    readonly px: number;
    /** Activation clamped to 0..1 — also drives auxiliary effects (fills,
     *  sheens), which must not overshoot. */
    readonly progress: number;
    /**
     * Imperative driver for non-state targets (pointer-tracked rows, custom
     * triggers). Last writer wins: the next host states push re-evaluates
     * `options.active` and may override this.
     */
    setActive(active: boolean): void;
}
/** A lift channel. Preset default "emphasized" (the stage's geometry
 *  pacing); `bounce` is the rise's, default `tokens.motionLiftBounce` — the
 *  fall never bounces. */
export interface GpuWidgetLiftChannelOptions extends GpuWidgetMotionTiming {
    /** Lift height at full activation, CSS px (finite, >= 0). */
    px: number;
    /**
     * State-driven activation, evaluated at creation and on every host states
     * push. Default: `(states) => states.hovered`.
     */
    active?: (states: GpuWidgetStateSet) => boolean;
    /** An eased curve instead of the springs (no bounce, no speed carried
     *  across a retarget). */
    ease?: (t: number) => number;
    /** The tweens' frame budget (`GpuWidgetTweenOptions.fps`, Plugin API 1.2);
     *  display rate when absent. */
    fps?: number;
}
export declare function createGpuWidgetLiftChannel(ctx: GpuWidgetContext, options: GpuWidgetLiftChannelOptions): GpuWidgetLiftChannel;
export interface GpuWidgetTrayIcon {
    key: string;
    hwnd: string;
    uId: number;
    guid: string | null;
    tooltip: string;
    exePath: string;
    callbackMessage: number;
    version: number;
    iconRevision: number;
}
export interface GpuWidgetTrayIconsSnapshot {
    available: boolean;
    reason?: string | undefined;
    icons: GpuWidgetTrayIcon[];
}
export interface GpuWidgetTaskbarWindow {
    hwnd: string;
    title: string;
    exePath: string;
    processId: number;
    isActive: boolean;
    isMinimized: boolean;
}
export interface GpuWidgetTaskbarWindowsSnapshot {
    available: boolean;
    reason?: string | undefined;
    windows: GpuWidgetTaskbarWindow[];
}
export interface GpuWidgetRecycleBinStatus {
    available: boolean;
    numItems: number;
    sizeBytes: number;
    reason?: string | undefined;
}
export interface GpuWidgetBluetoothDevice {
    id: string;
    name: string;
    address: string;
    isPaired: boolean;
    isConnected: boolean;
    kind: string;
}
export interface GpuWidgetBluetoothStatus {
    available: boolean;
    supported: boolean;
    enabled: boolean;
    devices: GpuWidgetBluetoothDevice[];
    reason?: string | undefined;
}
export interface GpuWidgetWifiNetwork {
    ssid: string;
    bssid?: string | undefined;
    signalQuality: number;
    isConnected: boolean;
    isSecure: boolean;
    authentication: string;
}
export interface GpuWidgetWifiStatus {
    available: boolean;
    current: GpuWidgetWifiNetwork | null;
    networks: GpuWidgetWifiNetwork[];
    reason?: string | undefined;
}
/** Host-pushed system-status family on the GPU widget context; a capability
 *  key is undefined until the host pushes its first snapshot. */
export interface GpuWidgetSystemStatus {
    readonly trayIcons?: GpuWidgetTrayIconsSnapshot;
    readonly taskbarWindows?: GpuWidgetTaskbarWindowsSnapshot;
    readonly recycleBin?: GpuWidgetRecycleBinStatus;
    readonly bluetooth?: GpuWidgetBluetoothStatus;
    readonly wifi?: GpuWidgetWifiStatus;
}
export declare const GPU_WIDGET_EMPTY_SYSTEM_STATUS: GpuWidgetSystemStatus;
/**
 * A hosting widget's members (its contribution declares `host`): how many
 * there are, and the one at its layout's focus. Pushed whole on change (a
 * member added or removed, the page scrolling to another member), never per
 * frame; a widget that hosts nothing always sees `GPU_WIDGET_NO_MEMBERS`.
 */
export interface GpuWidgetMembers {
    readonly count: number;
    readonly focused: {
        readonly index: number;
        readonly title: string;
        readonly kind: string;
    } | null;
}
export declare const GPU_WIDGET_NO_MEMBERS: GpuWidgetMembers;
/** Read-only captures of the system-status family, host-injected: what a
 *  widget shows but the pushed snapshots do not carry. Nothing here acts on
 *  the system, so hosts hand it to every copy, previews included. Optional:
 *  without it a tray icon shows its letter badge. */
export interface GpuWidgetSystemStatusCapture {
    /** Live tray icon image (PNG data URL), fetched per icon revision. */
    captureTrayIconImage(key: string): Promise<{
        dataUrl: string | null;
        iconRevision: number;
    }>;
}
/** Command surface for the system-status family, host-injected: GPU widgets
 *  render in the host renderer and reach the main-process system-status
 *  capabilities through this channel. Every command acts on the system, so
 *  hosts hand it to placed copies only. Optional: hosts that do not wire it
 *  leave the widgets read-only. */
export interface GpuWidgetSystemStatusActions {
    invokeTrayIconAction(key: string, action: "left-click" | "left-double-click" | "right-click" | "middle-click" | "middle-double-click" | "wheel", position?: {
        x: number;
        y: number;
    }, delta?: number): Promise<{
        ok: boolean;
        error?: string;
    }>;
    activateTaskbarWindow(hwnd: string): Promise<{
        ok: boolean;
        error?: string;
    }>;
    closeTaskbarWindow(hwnd: string): Promise<{
        ok: boolean;
        error?: string;
    }>;
    emptyRecycleBin(confirm: boolean): Promise<{
        ok: boolean;
        error?: string;
    }>;
    openRecycleBin(): Promise<{
        ok: boolean;
        error?: string;
    }>;
    openSettingsPage(target: "bluetooth" | "network"): Promise<{
        ok: boolean;
        error?: string;
    }>;
}
export type GpuWidgetPlaybackStatus = "playing" | "paused" | "stopped" | "unknown";
export type GpuWidgetRepeatMode = "none" | "track" | "list";
/** A media session the user can show instead (`GpuWidgetMediaSession.pinSession`). */
export interface GpuWidgetMediaSessionChoice {
    readonly sessionId: string;
    readonly sourceAppName?: string | undefined;
    readonly status: GpuWidgetPlaybackStatus;
    readonly title: string;
}
/** What the system's media session is playing (Windows SMTC on the desktop). */
export interface GpuWidgetNowPlaying {
    /** The last good snapshot is retained while the media source is unavailable. */
    readonly stale?: boolean | undefined;
    /** Stable per source app; changes when another app takes over. */
    readonly sessionId: string;
    readonly sourceAppName?: string | undefined;
    readonly status: GpuWidgetPlaybackStatus;
    /** Which commands the source app accepts right now. */
    readonly controls: {
        readonly play: boolean;
        readonly pause: boolean;
        readonly next: boolean;
        readonly previous: boolean;
        readonly seek: boolean;
        readonly shuffle: boolean;
        readonly repeat: boolean;
    };
    /** Absent when the source does not report them. */
    readonly shuffle?: boolean | undefined;
    readonly repeat?: GpuWidgetRepeatMode | undefined;
    /** The player's own mixer volume (0..1); absent while it has no audio
     *  session the host can reach. */
    readonly volume?: {
        readonly level: number;
        readonly muted: boolean;
    } | undefined;
    /** Whether the user pinned this session (else it follows the system's pick). */
    readonly pinned: boolean;
    /** Every session there is, this one included. */
    readonly sessions: readonly GpuWidgetMediaSessionChoice[];
    readonly title: string;
    readonly artist: string;
    readonly albumTitle: string;
    /** Album art URL, absent when the app provides none or it is still loading. */
    readonly artworkUrl?: string | undefined;
    /** Draw the host-owned square cover without closing it. Reading tint or
     * reflection can request asynchronous 0xRRGGBB sampling. A color is null
     * while pending or unavailable. Read the new snapshot when notified. */
    readonly artwork?: {
        readonly cover: CanvasImageSource;
        readonly tint: number | null;
        readonly reflection: number | null;
    } | undefined;
    /** Present only when the source reports a duration. `positionMs` was true
     *  at `updatedAt` (`Date.now()` clock); read the position now through
     *  `gpuWidgetMediaPosition`, which extrapolates while playing — never poll. */
    readonly timeline?: {
        readonly positionMs: number;
        readonly durationMs: number;
        readonly updatedAt: number;
        /** Source timestamp before a rate, pause or seek adjustment. Defaults to updatedAt. */
        readonly reportedAt?: number | undefined;
        /** Media time per second of playback. Defaults to 1. */
        readonly playbackRate?: number | undefined;
    } | undefined;
}
/** Where `nowPlaying` is at `nowMs` (`Date.now()` clock): the reported
 *  position advanced at the playback rate while playing, within the duration.
 *  Null when the source reports no timeline. */
export declare function gpuWidgetMediaPosition(nowPlaying: Pick<GpuWidgetNowPlaying, "status" | "timeline">, nowMs: number): number | null;
type GpuWidgetMediaResult = Promise<{
    ok: boolean;
    error?: string;
}>;
export interface GpuWidgetLyricLine {
    readonly startMs: number | null;
    readonly endMs?: number | undefined;
    readonly text: string;
    readonly words?: readonly {
        readonly startMs: number;
        readonly endMs?: number | undefined;
        readonly text: string;
    }[] | undefined;
    readonly translation?: string | undefined;
}
export interface GpuWidgetLyrics {
    readonly trackKey: string;
    readonly status: "loading" | "synced" | "plain" | "instrumental" | "missing" | "error";
    readonly source: string;
    /** Add to the playback position. Positive values show lyrics earlier. */
    readonly offsetMs: number;
    readonly lines: readonly GpuWidgetLyricLine[];
    readonly alternatives: readonly {
        readonly id: string;
        readonly source: string;
        readonly title: string;
        readonly artist: string;
        readonly album: string;
        readonly durationMs?: number | undefined;
    }[];
    readonly selectedId: string;
}
/** Subscribe only while lyrics are visible. A subscription can start a lookup. */
export interface GpuWidgetLyricsService {
    readonly current: GpuWidgetLyrics | null;
    subscribe(listener: (lyrics: GpuWidgetLyrics | null) => void): Disposable;
    /** Seeks to a timed line in the current selection, accounting for its offset. */
    seekLine?(index: number): GpuWidgetMediaResult;
    setOffset(offsetMs: number): GpuWidgetMediaResult;
    select(id: string): GpuWidgetMediaResult;
    retry(): GpuWidgetMediaResult;
    importFile(): GpuWidgetMediaResult;
}
/** Host-injected media-session service: a live snapshot plus commands to the
 *  shown session. Hosts dedupe pushes, so every notification is a real
 *  change. A command a session does not accept (`controls`) fails. */
export interface GpuWidgetMediaSession {
    readonly lyrics?: GpuWidgetLyricsService | undefined;
    readonly nowPlaying: GpuWidgetNowPlaying | null;
    subscribe(listener: (nowPlaying: GpuWidgetNowPlaying | null) => void): Disposable;
    play(): GpuWidgetMediaResult;
    pause(): GpuWidgetMediaResult;
    next(): GpuWidgetMediaResult;
    previous(): GpuWidgetMediaResult;
    /** Moves playback to `positionMs` from the start of the item. */
    seek(positionMs: number): GpuWidgetMediaResult;
    setShuffle(active: boolean): GpuWidgetMediaResult;
    setRepeat(mode: GpuWidgetRepeatMode): GpuWidgetMediaResult;
    /** The player's own mixer volume, never the system's. */
    setVolume(change: {
        level?: number;
        muted?: boolean;
    }): GpuWidgetMediaResult;
    /** Shows `sessionId` from now on; null follows the system's pick again. */
    pinSession(sessionId: string | null): GpuWidgetMediaResult;
}
/** One analysed slice of what the shown player plays (about 60 a second
 *  while it sounds): the layer behind spectra, meters and beat effects. */
export interface GpuWidgetAudioFrame {
    /** RMS, 0..1 over -60..0 dBFS. */
    readonly level: number;
    readonly peak: number;
    /** 24 log-spaced bands, 32 Hz to 16 kHz, each 0..1 (smoothed: fast
     *  attack, slower release). */
    readonly bands: readonly number[];
    /** How far this frame's spectral flux stands above its last second, 0..1. */
    readonly onset: number;
    /** An onset strong enough to count as a beat (at most 4 a second). */
    readonly beat: boolean;
    /** The sound stopped; bands are zero. No frame follows until it returns. */
    readonly silent: boolean;
    /** `player`: only the shown player's sound; `system`: the whole mix. */
    readonly source: "player" | "system";
}
/**
 * Host-injected audio analysis of the shown player. The capture runs only
 * while some copy subscribes (and the player plays): subscribe while the
 * face is visible, drop the subscription when it is hidden. Frames arrive
 * at the analysis rate; a widget paints at its own frame budget from the
 * latest one, never per frame.
 */
export interface GpuWidgetAudioAnalysis {
    /** The latest frame, null before the first or after the subscription ends. */
    readonly frame: GpuWidgetAudioFrame | null;
    subscribe(listener: (frame: GpuWidgetAudioFrame) => void): Disposable;
}
/** The desktop's `luce.builtin.media` plugin service. Each feed connects
 *  on its first subscription and disconnects after its last disposal. */
export interface LuceMediaService {
    readonly mediaSession: GpuWidgetMediaSession & {
        readonly lyrics: GpuWidgetLyricsService;
    };
    readonly audioAnalysis: GpuWidgetAudioAnalysis;
}
/** Plugin API 1.7. Fit inside the given device-pixel bounds, preserving aspect
 *  ratio and never enlarging the source. Omit either dimension to fit the other. */
export interface GpuWidgetImageOptions {
    readonly width?: number;
    readonly height?: number;
    /** Longest output edge in device pixels, default 2048. */
    readonly maxEdge?: number;
    /** Center crop before scaling. */
    readonly crop?: "square";
    readonly grayscale?: boolean;
    /** Aborting cancels the wait or releases this caller's acquired image. */
    readonly signal?: AbortSignal;
}
/** One reference to shared pixels. Call dispose() when replacing the picture.
 *  Never close or transfer bitmap. The host releases any outstanding references
 *  when the session fails or ends. */
export interface GpuWidgetImage extends Disposable {
    readonly bitmap: ImageBitmap;
    readonly naturalWidth: number;
    readonly naturalHeight: number;
    /** Increasing the requested width or height cannot yield more pixels at this maxEdge. */
    readonly limited: boolean;
}
export interface GpuWidgetImages {
    /** Use an image URL, e.g. a granted file's url. Identical requests share pixels. */
    acquire(url: string, options?: GpuWidgetImageOptions): Promise<GpuWidgetImage>;
}
export type GpuWidgetFileKind = "image" | "video" | "audio";
/** One file the user granted this widget instance. Load it from `url`
 *  (CORS-approved, so it can be drawn into the widget canvas); `missing`
 *  means the file moved or changed since it was picked. */
export interface GpuWidgetFile {
    readonly resourceId: string;
    readonly displayName: string;
    readonly mediaKind: GpuWidgetFileKind;
    readonly byteLength: number;
    readonly state: "available" | "missing";
    readonly url: string;
}
/** Per-instance file library (host-injected): files enter only through the
 *  user's own picker choice, and each placed copy has its own library. */
export interface GpuWidgetFileLibrary {
    list(): Promise<GpuWidgetFile[]>;
    pick(options: {
        kinds: GpuWidgetFileKind[];
        multiple?: boolean;
    }): Promise<GpuWidgetFilesPickResult>;
    remove(resourceId: string): Promise<boolean>;
}
/** A picked file the host refused (`code`: why) or accepted with a caveat. */
export interface GpuWidgetFilePickNote {
    displayName: string;
    code: string;
}
export interface GpuWidgetFilesPickResult {
    canceled: boolean;
    files: GpuWidgetFile[];
    /** Files the widget could never show; `code` says why. */
    rejected: GpuWidgetFilePickNote[];
    /** Files accepted with a caveat (`file-ref-extension-mismatch`: used as
     *  the format their content really is). */
    warnings: GpuWidgetFilePickNote[];
}
/** A widget's translator: the text it shows by key, in the host's UI
 *  language from `plugin.json` under `i18n.<locale>.messages`. Undefined
 *  when the key has no translation; the widget then shows its own English
 *  fallback (`gpuWidgetText`). Hosts without i18n leave it absent. */
export type GpuWidgetTranslate = (key: string, values?: Readonly<Record<string, string | number>>) => string | undefined;
/** A count-dependent English fallback: one text per `Intl.PluralRules`
 *  category the count may fall in (`one`, `other`), `other` required. */
export type GpuWidgetPluralText = Readonly<Partial<Record<Intl.LDMLPluralRule, string>>> & {
    readonly other: string;
};
/** What `gpuWidgetText` shows when the host has no translation. */
export type GpuWidgetFallbackText = string | GpuWidgetPluralText;
/** Localized widget copy: the host translation when it has one, else the
 *  widget's own English fallback (a plural fallback picks by `values.count`),
 *  with `{{name}}` interpolation. */
export declare function gpuWidgetText(ctx: Pick<GpuWidgetBaseContext, "translate">, key: string, fallback: GpuWidgetFallbackText, values?: Readonly<Record<string, string | number>>): string;
/** Everything a host must provide; the session driver adds `time` and `own`. */
export interface GpuWidgetBaseContext {
    readonly tokens: GpuWidgetTokens;
    onTokensChanged(cb: (tokens: GpuWidgetTokens) => void): Disposable;
    readonly states: GpuWidgetStateSet;
    /** The user's Reduce motion preference. A change invalidates the widget
     *  (`onInvalidate`): it has no event of its own. */
    readonly reducedMotion: boolean;
    onStatesChanged(cb: (states: GpuWidgetStateSet) => void): Disposable;
    readonly size: GpuWidgetSize;
    onResize(cb: (size: GpuWidgetSize) => void): Disposable;
    /** Host-pushed system-status snapshots (tray icons, taskbar windows,
     *  recycle bin, bluetooth, wifi). On `GpuWidgetContext` this is one live
     *  view for the session's whole life: all five family keys are always
     *  present (a family's value is undefined until its first push), and the
     *  view itself never changes identity — detect a change by comparing a
     *  family's value with the one you kept, never the view with an earlier
     *  one. Reads are tracked per family: a push repaints only when it changed
     *  a family the widget has read, in paint or anywhere else. */
    readonly systemStatus: GpuWidgetSystemStatus;
    /** Called on every push with `ctx.systemStatus`, before the session decides
     *  whether to repaint, so a family read here counts for this push. */
    onSystemStatusChanged(cb: (status: GpuWidgetSystemStatus) => void): Disposable;
    /** Host-injected read-only captures (see `GpuWidgetSystemStatusCapture`).
     *  Absent on hosts that do not wire it. */
    readonly systemStatusCapture?: GpuWidgetSystemStatusCapture | undefined;
    /** Host-injected system-status command surface (see
     *  `GpuWidgetSystemStatusActions`). Absent on hosts that do not wire it
     *  and on copies that must not act on the system (previews). */
    readonly systemStatusActions?: GpuWidgetSystemStatusActions | undefined;
    /** This widget's members when it hosts units (`GpuWidgetMembers`). */
    readonly members: GpuWidgetMembers;
    onMembersChanged(cb: (members: GpuWidgetMembers) => void): Disposable;
    readonly media: GpuWidgetMedia;
    /** Host-side invalidate notification (`markDirty`, a density or language
     *  change, a Reduce motion change); the session subscribes to schedule
     *  paint. */
    onInvalidate(cb: () => void): Disposable;
    input: {
        on(kind: GpuWidgetPointerEventKind, cb: (point: GpuWidgetPointerPoint) => void): Disposable;
    };
    readonly storage: GpuWidgetStorage;
    /** Per-copy values declared in the widget's `plugin.json` contribution. */
    readonly settings: GpuWidgetSettings;
    readonly host: GpuWidgetHostInfo;
    /**
     * Host-provided screen rect of the widget's card surface (viewport CSS px),
     * used to place the IME candidate window near the editing surface. Optional:
     * scene hosts with an offscreen canvas should supply it (they know the
     * card's on-screen rect); widgets must fall back to their canvas rect or a
     * neutral position when absent.
     */
    readonly textAnchor?: (() => GpuWidgetTextAnchor | null) | undefined;
    /**
     * The stage's elevation-shadow primitive (shared height→shadow law with the
     * three renderer's contact/child shadows). Engine hosts always provide it;
     * mocks provide it too, so widgets can rely on it for lifted elements.
     */
    readonly elevation?: GpuWidgetElevationApi | undefined;
    /** System media session (now playing + transport). Absent on hosts that do
     *  not wire it; widgets show their own empty state. */
    readonly mediaSession?: GpuWidgetMediaSession | undefined;
    /** Audio analysis of the shown player (spectrum, level, beats). Absent on
     *  hosts that do not wire it; widgets show their own empty state. */
    readonly audioAnalysis?: GpuWidgetAudioAnalysis | undefined;
    /** This instance's file library. Absent on hosts without persistence
     *  (previews): widgets must not offer to add files there. */
    readonly files?: GpuWidgetFileLibrary | undefined;
    /** Host image pool. The session scopes every acquisition to its lifetime. */
    readonly images?: GpuWidgetImages | undefined;
    /** The widget's translator, bound to its plugin and the UI language; read
     *  through `gpuWidgetText`, which falls back to the widget's English. */
    readonly translate?: GpuWidgetTranslate | undefined;
}
export interface GpuWidgetContext extends GpuWidgetBaseContext {
    readonly time: GpuWidgetTime;
    readonly images: GpuWidgetImages;
    /** Resource ledger: owned disposables are released on reload/dispose even
     *  when the widget's own `dispose` is sloppy. */
    own<T extends Disposable>(resource: T): T;
}
export type WidgetContext = GpuWidgetContext;
export interface GpuWidgetDefinition<S = unknown> {
    /** Catalog metadata id, e.g. "luce.builtin.todo-list". */
    readonly id: string;
    readonly defaultSize: GpuWidgetSize;
    /** Preferred desktop span for a new copy when the caller supplies none. */
    readonly defaultGrid?: {
        readonly columnSpan: number;
        readonly rowSpan: number;
    };
    /** Plugin API 1.2. Omit for content over the theme card ("face"). Clear the
     *  frame to transparent before painting. Photos and video can cover any
     *  part of the card. Use "owns" when the artwork supplies the whole surface
     *  and transparent pixels must reveal the scene. Both keep the host clip,
     *  placement and interaction feedback when the card background is hidden. */
    readonly surface?: "face" | "owns";
    /** Create instance state. May be async (storage restore). Do not paint here. */
    setup(ctx: GpuWidgetContext): S | Promise<S>;
    /** Per-frame hook, called on the frames where a time task ran; `dtSeconds`
     *  is the host's frame step (0 on the first frame after the host idled). */
    update?(ctx: GpuWidgetContext, state: S, dtSeconds: number): void;
    /**
     * Retained paint: the ONLY place widget pixels are produced. Triggered after
     * setup, on states/resize, on relevant token changes, on a change to a system-status
     * family it has read, on `markDirty()`, and on every frame with time activity — never
     * while `states.hidden`: those wait for one catch-up paint on show.
     */
    paint(ctx: GpuWidgetContext, state: S): void;
    /** Hot-swap handoff (PlayCanvas `swap` semantics): extract transferable state. */
    serialize?(state: S): unknown;
    /** Used instead of `setup` when the session mounts with a snapshot. */
    restore?(ctx: GpuWidgetContext, snapshot: unknown): S | Promise<S>;
    dispose?(ctx: GpuWidgetContext, state: S): void;
}
export type WidgetDefinition<S = unknown> = GpuWidgetDefinition<S>;
/** Typed identity for TypeScript authors; the desktop's widget registry validates the definition. */
export declare function defineGpuWidget<S>(definition: GpuWidgetDefinition<S>): GpuWidgetDefinition<S>;
/** Alias of {@link defineGpuWidget}, named after `contributes.widgets`. */
export declare const defineWidget: typeof defineGpuWidget;
/** How a value springs: preset default "default", bounce default 0
 *  (critically damped, never overshoots). */
export interface SpringOptions extends GpuWidgetMotionTiming {
    /** Frames per second the spring may ask for (`GpuWidgetTweenOptions.fps`),
     *  for motion that repeats every second (a clock's digits) or follows the
     *  pointer; display rate when absent. */
    fps?: number;
}
/** Numbers that spring to their targets, by key. */
export interface SpringValues extends Disposable {
    /** The value of slot `key` heading for `target`: the first read starts at
     *  the target, a changed target springs from the current value (`options`
     *  over the defaults the values were made with). Call it from paint with
     *  the state's target, or from an event to start the change at once. */
    read(key: string, target: number, options?: SpringOptions): number;
    /** The current value of slot `key` (undefined before its first read). */
    get(key: string): number | undefined;
    /** Puts slot `key` at `value` with no motion (a pop that restarts from 0). */
    snap(key: string, value: number): void;
    /** Whether slot `key` rests on its target (true for an unknown key). */
    settled(key: string): boolean;
    /** Forgets the slots `keep` rejects (entries that left for good). */
    retain(keep: (key: string) => boolean): void;
}
export declare function createSpringValues(ctx: GpuWidgetContext, defaults?: SpringOptions): SpringValues;
export interface TextMorph {
    readonly text: string;
    /** The text handing over to `text`, while it does. */
    readonly previous: string | null;
    /** Hand-over progress, 0…1. */
    readonly progress: number;
}
export interface TextMorphs extends Disposable {
    /** The morph of slot `key` showing `text`; a changed text starts a hand-over. */
    read(key: string, text: string): TextMorph;
}
/** Text that hands over on a critically damped spring (`options` sets its
 *  tempo; `fps` budgets text that changes every second). */
export declare function createTextMorphs(ctx: GpuWidgetContext, options?: SpringOptions): TextMorphs;
export interface ListEntry<T> {
    readonly key: string;
    readonly item: T;
    /** Position in the list, fractional while it reflows. */
    readonly slot: number;
    /** 0…1: arriving, settled (1), or leaving. */
    readonly presence: number;
    readonly leaving: boolean;
}
export interface ListMotion<T> extends Disposable {
    /** Takes the list's new contents (the first call shows them as they are,
     *  unless `enterFirst`). */
    sync(items: readonly T[]): void;
    /** Every entry on screen (leaving ones included), in slot order. The
     *  array is the motion's own, reused across calls so a paint allocates
     *  nothing: read it in the paint that asked, never keep it. */
    entries(): readonly ListEntry<T>[];
}
export interface ListMotionOptions extends SpringOptions {
    /** The first sync's entries arrive too (a mount entrance). Default false. */
    enterFirst?: boolean;
    /** Entries arriving in one sync start this many ms apart. Default 0. */
    staggerMs?: number;
}
/** How much of a list is still on screen while it empties: an empty state
 *  fades in by the complement, never drawn over departing entries. */
export declare function lingeringPresence(entries: readonly ListEntry<unknown>[]): number;
/** List entries that arrive, leave and reflow on springs: a new entry fades
 *  and slides in, a removed one fades out where it stands, the rest close
 *  the gap; an entry that comes back while leaving turns around. */
export declare function createListMotion<T>(ctx: GpuWidgetContext, keyOf: (item: T) => string, options?: ListMotionOptions): ListMotion<T>;
export interface AmbientTaskOptions {
    /** The task's frame budget; 0 stops it. A function is re-read on every
     *  `sync`, host state change, invalidation and run (a budget that follows
     *  hover). */
    fps: number | (() => number);
    /** Keep running under reduced motion: the task is information (a progress
     *  tick), not decoration. Default false. */
    whileReducedMotion?: boolean;
}
export interface AmbientTask extends Disposable {
    /** The budget the task runs at now; 0 while it is stopped. */
    readonly fps: number;
    /** Re-reads the budget: call it when a condition `fps` reads changes. */
    sync(): void;
}
/**
 * Recurring ambient motion (`ctx.time.every`) that exists only while it can
 * show: the card is on screen and motion is allowed (or the task asked to
 * run under reduced motion). Hiding the card drops the task and showing it
 * re-arms it. A Reduce motion change reaches the widget as an invalidation
 * (`ctx.onInvalidate`), which re-checks too: turning it on drops the task at
 * once, turning it off re-arms it.
 */
export declare function createAmbientTask(ctx: GpuWidgetContext, step: (dtSeconds: number) => void, options: AmbientTaskOptions): AmbientTask;
/** A clickable rect recorded while painting, in card-local px. */
export interface HitRegion {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
}
export declare function toLocalPoint(point: GpuWidgetPointerPoint, width: number, height: number): {
    x: number;
    y: number;
};
/** Topmost-first hit test over the regions recorded by the last paint. */
export declare function hitTestRegions(regions: readonly HitRegion[], x: number, y: number): string | null;
/** What a recorded region reads back for its paint. */
export interface WidgetControl {
    /** Hover progress, 0…1 (fills, tints, reveals; never overshoots). */
    readonly hover: number;
    /** Hover activation on the lift law: it rises with the host's lift bounce
     *  (briefly past 1) and falls critically damped. Times a height, it is how
     *  far the region's plate stands up. */
    readonly lift: number;
    /** Press progress, 0…1 (fast, critically damped). */
    readonly press: number;
    readonly pressed: boolean;
}
export interface WidgetControls extends Disposable {
    /** The region under the pointer. */
    readonly hovered: string | null;
    /** The regions the last paint recorded (topmost last). */
    readonly regions: readonly HitRegion[];
    /** The topmost region under a pointer point. */
    at(point: GpuWidgetPointerPoint): string | null;
    /** Starts a paint pass: the regions recorded so far are forgotten. */
    begin(): void;
    /** Records a hit region (topmost last) and returns its live state. A
     *  region with a `parent` (a row's close button) keeps its parent hot
     *  while the pointer is on it. */
    add(id: string, rect: Omit<HitRegion, "id">, parent?: string): WidgetControl;
    /** The live state of region `id` without recording it: for a region whose
     *  rect follows its own hover (a pill that widens to show its label). */
    peek(id: string): WidgetControl;
    /** Ends the pass: releases the motion of regions this paint did not record. */
    end(): void;
}
export interface WidgetControlsOptions {
    /** Show the pointer cursor over a region where the canvas is a DOM element
     *  (default true; a scene texture has no cursor of its own). */
    cursor?: boolean;
    /** Frame budget of the hover and press springs (`GpuWidgetTweenOptions.fps`);
     *  display rate when absent. */
    fps?: number;
}
/**
 * Paint-time controls: the face records its regions while it paints
 * (`begin` / `add` / `end`); pointermove drives hover, pointerdown/up the
 * press, click calls `onClick` with the region and the point in card px.
 * Leaving the card clears hover and press.
 */
export declare function createWidgetControls(ctx: GpuWidgetContext, onClick: (id: string, point: {
    x: number;
    y: number;
}) => void, options?: WidgetControlsOptions): WidgetControls;
export interface DoubleClickOptions {
    /** The longest gap between the two clicks, ms (default 400). */
    intervalMs?: number;
    /** How far apart the two clicks may land, px (default: anywhere on the target). */
    slopPx?: number;
}
/**
 * Double-click detection over single clicks: the returned function takes
 * each click's target, its time (`ctx.time.now()`) and optionally its point,
 * and returns true when the click completes a double click.
 */
export declare function createDoubleClick(options?: DoubleClickOptions): (target: string, at: number, point?: {
    x: number;
    y: number;
}) => boolean;
export {};
