/**
 * Desktop scene contract (`@lucefold/plugin-sdk/scene`).
 *
 * A desktop scene is ordinary three.js code (the desktop's `WebGLRenderer`)
 * that decides WHERE the desktop's icons are presented in a 3D world and HOW
 * they look. The host hands it its own `three` module (`THREE`); built-in
 * materials, GLSL `ShaderMaterial`, and `onBeforeCompile` work as in any
 * three.js app. Every part is optional:
 *
 * - `layout(u, v, out)` — where the desktop layout lies in the world. The
 *   user's layout stays 2D; the scene maps it onto any surface (a curved
 *   wall, a tabletop, a planet, a terrain). Omitted: the built-in stage.
 * - `folder(folder, out)` — where an opened folder appears. Omitted: on the
 *   layout surface like everything else.
 * - `camera` — `"stage"` keeps the desktop's pan/zoom camera; `"scene"` hands
 *   `context.camera` to the scene (move it in `update`).
 * - `createEntity(entity)` — how each icon looks. Omitted: built-in cards.
 * - `context.world` — the environment (meshes, lights, particles).
 *   `context.place(object, { u, v, z })` pins scenery to a spot of the view
 *   at a depth, so the stage parallax slides layers apart by depth; `update`
 *   reads the desktop's pointer, parallax, and pan/zoom from `SceneFrame`.
 *
 * What the host keeps — a scene never re-implements these: the 2D layout
 * data, picking (hover, click, marquee, drag and drop resolve through
 * `layout`/`folder` back to the layout), hover lift/tilt/press and layout
 * tweens, titles/badges/drag feedback, and the frame loop. There is no
 * `requestAnimationFrame`, `renderer.render`, or `EffectComposer` in a scene.
 *
 * World frame (`context.world`, `layout`, `folder`, `context.camera`):
 * origin = the center of the desktop's view, units = CSS px, +x right,
 * +y up, +z toward the default camera, which looks at the origin from
 * `(0, 0, viewingDistance)` (≈ 2000–2500 px). At the origin, 1 unit of a
 * surface facing the camera is about 1 screen px.
 *
 * Card frame (`EntityObject.object`): origin = the card center on the layout
 * surface, units = px, +x along the layout's right, +y along its up, +z out
 * of the surface; the card is `frame.width × frame.height`.
 *
 * Params: a definition may declare a `params` table (`@lucefold/plugin-sdk/params`);
 * the `scene` aspect's `{ "use": "<id>", "params": { … } }` sets them, Settings
 * and the theme playground render their controls, and the scene reads the
 * resolved values (every key present, each in range) from `context.params`.
 * Declare `groundShadow: { type: "boolean", default: true }` to let the
 * background receive desktop shadows. Omit it to keep the background clear.
 * The host applies this parameter itself. Other params require an
 * `onParamsChange` callback to update the world in place.
 *
 * Color: write colors and textures as in any sRGB three.js app (the host
 * encodes built-in materials to sRGB). No tone mapping: keep lights
 * moderate. Lights belong in `context.world`. Theme colors come from
 * `context.tokens` (the shared roles) and `context.color(name)` (any palette
 * color, including the ones a theme adds for its own scene); read them in
 * `create` and `onThemeChange`, never per frame.
 *
 * Depth: the world and each entity depth-test inside themselves; the
 * desktop's own cards, chrome, and popups paint over the world, and entities
 * stack in paint order, so icons are never hidden behind scenery.
 *
 * Performance (the desktop must hold the display's refresh rate):
 * - Build geometries, shaders, and lights once in `create`; share them across
 *   entities. `update` callbacks run every rendered frame: no allocation, no
 *   new materials or geometries there.
 * - `layout` runs several times per card per drawn frame: keep it pure
 *   arithmetic. It must be smooth and keep the layout facing the camera.
 * - Idle means zero frames: only `requestAnimation(true)` while something
 *   moves.
 *
 * Scenes are trusted code (explicit user consent, no sandbox). They run in
 * the desktop renderer: do not reach for Node, Electron, IPC, or globals.
 */
import type { GpuWidgetPaint, GpuWidgetTokens } from "./gpu.js";
import type { ParamTable, ParamValues } from "./params.js";
/** What kind of desktop entity this is. */
export type SceneEntityKind = "file" | "folder" | "container" | "widget" | "shell" | "drop-zone" | "unknown";
/**
 * How the desktop places the entity. `createEntity` claims `"icon"` entities
 * by default; `"media"` (an image shown as a full cover card), `"container"`
 * (a folder shown open in place), `"widget"`, and `"drop-zone"` keep their
 * built-in look unless `claims` opts in.
 */
export type SceneEntityRole = "icon" | "media" | "container" | "widget" | "drop-zone";
/** The entity's icon source. `symbol` names a built-in glyph of the kind. */
export type SceneEntityIcon = {
    readonly kind: "image";
    readonly src: string;
} | {
    readonly kind: "video";
    readonly src: string;
} | {
    readonly kind: "symbol";
    readonly symbol: SceneEntityKind;
} | {
    readonly kind: "none";
};
/** Discrete interaction state. Prefer `EntityFrame`'s smoothed weights for
 *  visuals; read these for on/off decisions. */
export interface SceneEntityState {
    readonly hovered: boolean;
    readonly selected: boolean;
    readonly focused: boolean;
    readonly pressed: boolean;
    readonly dragging: boolean;
    readonly locked: boolean;
}
/** One desktop entity as a scene sees it. A new object arrives whenever any
 *  field changes; compare by `id`, never by identity. */
export interface SceneEntity {
    /** Stable id for the entity's lifetime on this desktop. */
    readonly id: string;
    readonly kind: SceneEntityKind;
    readonly role: SceneEntityRole;
    /** Stable 0..1 value derived from `id`. Use it instead of `Math.random()`
     *  so an entity looks the same every time it is created. */
    readonly seed: number;
    readonly title: string;
    readonly icon: SceneEntityIcon;
    readonly state: SceneEntityState;
}
/** Per-frame inputs of one entity. */
export interface EntityFrame {
    /** Current card size in px (grows while hovered). */
    readonly width: number;
    readonly height: number;
    /** Where the built-in look puts the icon: the slot's center in the card
     *  frame and its edge length (px). Build the entity's main object around
     *  it so it clears the host-drawn title below. */
    readonly icon: {
        readonly x: number;
        readonly y: number;
        readonly size: number;
    };
    /** Host-smoothed 0..1 weights: hovered, selected (focused counts), and
     *  primary-button pressed. They snap under reduced motion. */
    readonly hover: number;
    readonly select: number;
    readonly press: number;
    /** The pointer over the hovered card in card half-extents ((0, 0) = center,
     *  ±1 = the edges; +x right, +y up), or null while it is not tracked. */
    readonly pointer: {
        readonly x: number;
        readonly y: number;
    } | null;
    /** Multiply into your materials' opacity: drag ghosting and the
     *  show/hide-desktop animation fade the card through it. */
    readonly opacity: number;
    /** The entity's presented height above the ground, model px (ADR-0041):
     *  its structure step, state lifts and a landing's descent — what the
     *  host's shadow and light are drawn for, and how far the entity's anchor
     *  already sits above the stage (its object needs no lift of its own).
     *  Named `elevation`, not `height`: `height` is the card's size. */
    readonly elevation: number;
    /** The entity's depth in the entity tree: 0 on the page the desktop
     *  presents, one more for each host it is presented on or in. */
    readonly level: number;
    /** Seconds since the scene was created; frozen under reduced motion. */
    readonly time: number;
    /** Seconds since the previous rendered frame (0 on the first). */
    readonly delta: number;
}
/** Shared per-frame inputs, once per rendered frame. The object is reused
 *  across frames: read it in `update`, never keep it. */
export interface SceneFrame {
    readonly time: number;
    readonly delta: number;
    /** Seconds to advance the requested animation. With `fps`, positive only
     *  on animation ticks; zero between ticks, while off or under reduced
     *  motion. The first tick may be zero. Long pauses are not replayed. */
    readonly animationDelta?: number;
    /**
     * The desktop pointer in view fractions, the `layout` convention (u 0 → 1
     * left → right, v 0 → 1 top → bottom), or null while it is away. On a
     * multi-display desk it keeps following the pointer onto the other
     * displays (u or v beyond 0..1). Frames are drawn for pointer moves only
     * when the instance sets `tracksPointer`.
     */
    readonly pointer: {
        readonly u: number;
        readonly v: number;
    } | null;
    /**
     * The stage parallax as presented, in degrees: `tiltX` around the
     * horizontal axis (pointer below center → negative), `tiltY` around the
     * vertical axis (pointer right of center → positive). Zero at rest, while
     * the user has parallax off, and under reduced motion. A `camera: "stage"`
     * scene already sees it through `context.camera` — scenery in the world
     * moves by its depth on its own; read this to drive a scene-owned camera
     * or anything the camera does not carry.
     */
    readonly parallax: {
        readonly tiltX: number;
        readonly tiltY: number;
    };
    /**
     * The stage view: `zoom` is 1 at the default distance and grows as the
     * user zooms in; `panX` / `panY` are how far the view has travelled from
     * home, in px (+x right, +y down).
     */
    readonly view: {
        readonly zoom: number;
        readonly panX: number;
        readonly panY: number;
    };
}
/**
 * Where `context.place` pins an object: a spot of the view at a depth. At rest
 * the object shows at view fraction (`u`, `v`) at its px size whatever its
 * depth, so a layout table reads like a flat poster while the stage parallax
 * slides each layer by its depth.
 */
export interface ScenePlacement {
    /** View fractions of the object's center (default 0.5, 0.5). */
    readonly u?: number;
    readonly v?: number;
    /** Depth in px: negative = behind the desktop. */
    readonly z: number;
    /** A px nudge at rest (+x right, +y down), e.g. a drop shadow's offset. */
    readonly offsetX?: number;
    readonly offsetY?: number;
    /**
     * Size at rest, for an object built at unit size: `size` scales it
     * uniformly (a unit sphere, a 1-wide circle), `width` / `height` scale a
     * 1 × 1 plane, and `cover: true` sizes a 1 × 1 plane to fill the view
     * with room for the strongest parallax. With none of them the object is
     * taken as built in px.
     */
    readonly size?: number;
    readonly width?: number;
    readonly height?: number;
    readonly cover?: boolean;
}
/** A 3-vector the host passes for the scene to write (a `THREE.Vector3`). */
export interface SceneVector3 {
    x: number;
    y: number;
    z: number;
    set(x: number, y: number, z: number): unknown;
}
/** A rotation the host passes for the scene to write (a `THREE.Quaternion`). */
export interface SceneQuaternion {
    x: number;
    y: number;
    z: number;
    w: number;
    set(x: number, y: number, z: number, w: number): unknown;
    setFromAxisAngle(axis: {
        x: number;
        y: number;
        z: number;
    }, angle: number): unknown;
}
/** An opened folder (a container shown as a popup or a window). */
export interface SceneFolder {
    /** Stable id while the folder stays open. */
    readonly id: string;
    readonly title: string;
    /** Panel size in px. */
    readonly width: number;
    readonly height: number;
    /** Where the folder's own icon sits on the layout (world frame), or where
     *  the panel would sit on the layout when it has no icon there. */
    readonly anchor: {
        readonly x: number;
        readonly y: number;
        readonly z: number;
    };
}
/** Where an opened folder's panel goes: its center and its rotation (the
 *  panel faces +z of `quaternion`, +y is its up). */
export interface SceneFolderPose {
    readonly position: SceneVector3;
    readonly quaternion: SceneQuaternion;
}
/** The parts of `three` the contract names as types. */
export interface SceneThreeModule {
    readonly Scene: abstract new (...args: never[]) => unknown;
    readonly Camera: abstract new (...args: never[]) => unknown;
    readonly Object3D: abstract new (...args: never[]) => unknown;
    readonly Group: abstract new (...args: never[]) => unknown;
    readonly PerspectiveCamera: abstract new (...args: never[]) => unknown;
    readonly Texture: abstract new (...args: never[]) => unknown;
    readonly Color: abstract new (...args: never[]) => unknown;
}
export interface SceneTextureLayerOptions {
    /** Use multisample edge coverage. Default: false. */
    readonly antialias?: boolean;
    /** Allocate a depth buffer for 3D content. Default: false (painter order). */
    readonly depth?: boolean;
}
/** A retained RGBA8 target in the desktop renderer's context. */
export interface SceneTextureLayer<Three extends SceneThreeModule = SceneThreeModule> {
    /** Stable across resizes. Use it as a map or sampler; never set needsUpdate. */
    readonly texture: InstanceType<Three["Texture"]>;
    /** Clear to transparent and render now, in physical pixels. */
    render(width: number, height: number): void;
    /** Release early; otherwise the host releases the target with the scene. */
    dispose(): void;
}
/** A text label rendered by the host into a texture (for titles on objects). */
export interface SceneLabel<Three extends SceneThreeModule = SceneThreeModule> {
    readonly texture: InstanceType<Three["Texture"]>;
    /** Width / height of the label, for sizing the quad that shows it. */
    readonly aspect: number;
}
export interface SceneLabelOptions {
    /** CSS font, default `600 28px system-ui`. */
    readonly font?: string;
    /** CSS color, default white. */
    readonly color?: string;
    /** Maximum width in CSS px before the text is ellipsized, default 320. */
    readonly maxWidth?: number;
}
/**
 * The host-owned context a scene receives. The SDK does not depend on
 * `three`; TypeScript authors pass the module type for full typing:
 * `DesktopSceneDefinition<DesktopSceneContext<typeof import("three")>>`.
 * At runtime `THREE` is always the host's own instance — never bundle another
 * copy of three.
 */
export interface DesktopSceneContext<Three extends SceneThreeModule = SceneThreeModule> {
    /** The host's `three` module. */
    readonly THREE: Three;
    /** The scene's world, in the world frame (see the module doc). Lights,
     *  scenery, and particles go here; the host removes it on dispose. Adding
     *  or removing lights after `create` recompiles every lit material. */
    readonly world: InstanceType<Three["Group"]>;
    /** The view camera in the world frame. With `camera: "scene"` the scene
     *  moves it (position, rotation, fov) in `update`; otherwise read it only. */
    readonly camera: InstanceType<Three["PerspectiveCamera"]>;
    /** The desktop view in CSS px, plus the device pixel ratio. */
    readonly viewport: {
        readonly width: number;
        readonly height: number;
        readonly dpr: number;
    };
    /** The live desktop theme; `onThemeChange` runs when it changes. */
    readonly tokens: GpuWidgetTokens;
    /** The definition's params as the `scene` aspect resolves them (every key
     *  of its table, each in range; empty without a table); `onParamsChange`
     *  runs when they change. */
    readonly params: ParamValues;
    /**
     * A palette color by name: the active appearance's `--luce-color-<name>`
     * (`"surface-ground"`, `"content-accent"`, or any color the theme's
     * `palette` adds, such as `"spot"`), or null when it is unset or not a
     * single hex / rgb(a) color. Reads computed style: call it in `create` and
     * `onThemeChange`, not per frame.
     */
    color(name: string): GpuWidgetPaint | null;
    readonly reducedMotion: boolean;
    readonly textures: {
        /** The entity's icon as a texture (image icons, or the kind's built-in
         *  glyph drawn white on transparent — tint it with your material color).
         *  Cached per source and owned by the host; loads fill it in place. */
        icon(entity: SceneEntity): InstanceType<Three["Texture"]>;
        /** Render a text label. The caller owns the result: release it with
         *  `own(label.texture)` or dispose it when the entity goes away. */
        label(text: string, options?: SceneLabelOptions): SceneLabel<Three>;
        /** Plugin API 1.3. Cache a separate scene on this GPU. Render the layer
         *  only when its inputs change; the world can sample it every frame.
         *  Its input meshes, materials and atlases still belong to the author. */
        layer(scene: InstanceType<Three["Scene"]>, camera: InstanceType<Three["Camera"]>, options?: SceneTextureLayerOptions): SceneTextureLayer<Three>;
    };
    /** What fills the view behind the world: a color, a texture (e.g. an
     *  equirectangular sky), or null for transparent (the wallpaper shows
     *  through on the embedded desktop). */
    setBackground(background: InstanceType<Three["Color"]> | InstanceType<Three["Texture"]> | null): void;
    /** Image-based lighting for PBR materials (e.g. a PMREM texture), or null. */
    setEnvironment(texture: InstanceType<Three["Texture"]> | null): void;
    /**
     * Pin an object of `context.world` to a spot of the view at a depth (see
     * `ScenePlacement`). The host sets its position and scale now and again
     * whenever the view's size or zoom changes; rotation stays the scene's.
     * Call it again to move the object.
     */
    place(object: InstanceType<Three["Object3D"]>, placement: ScenePlacement): void;
    /** Registers a resource or callback released with the scene. */
    own(resource: {
        dispose(): void;
    } | (() => void)): void;
    /** Continuous frames while true (ignored under reduced motion). A positive
     *  finite `fps` budgets only this scene's wakeups and `animationDelta`;
     *  `update` and `delta` still follow every rendered frame. */
    requestAnimation(active: boolean, options?: {
        fps: number;
    }): void;
    /** Request one frame after changing something outside an `update`. Call it
     *  after changing what `layout` or `folder` return. */
    invalidate(): void;
}
/** One entity's presentation. */
export interface EntityObject<Context = DesktopSceneContext> {
    /** The entity's 3D object, built in the card frame (see the module doc). */
    readonly object: unknown;
    /** Called every rendered frame while the entity is visible, and once
     *  after `entity` changed. `entity` is the latest snapshot. */
    update?(entity: SceneEntity, frame: EntityFrame, context: Context): void;
    /** Release per-entity resources. Shared ones belong to `own` in `create`. */
    dispose?(): void;
}
export interface DesktopSceneInstance<Context = DesktopSceneContext> {
    /**
     * Where the desktop layout lies in the world. `u` runs 0 → 1 across the
     * desktop view left → right and `v` 0 → 1 top → bottom (values outside
     * show content scrolled past the edges); write the world-frame point into
     * `out`. The identity view is `out.set((u - 0.5) * viewport.width,
     * (0.5 - v) * viewport.height, 0)`. Keep it smooth, keep the layout facing
     * the camera, and stay within about u, v ∈ [-0.5, 1.5].
     */
    layout?(u: number, v: number, out: SceneVector3, context: Context): void;
    /** Where an opened folder's panel goes (world frame). */
    folder?(folder: SceneFolder, out: SceneFolderPose, context: Context): void;
    /** Who moves the camera: the desktop's stage camera (default) or the scene. */
    readonly camera?: "stage" | "scene";
    /** True when `context.world` is the backdrop: the built-in stage's ground
     *  and grid step aside (they would otherwise paint over the world). A scene
     *  with `layout` always replaces them. */
    readonly backdrop?: boolean;
    /** True when the scene follows `SceneFrame.pointer`: pointer moves then
     *  draw frames. Leave it off otherwise — a moving pointer over an idle
     *  desktop costs nothing. */
    readonly tracksPointer?: boolean;
    /** Which entities `createEntity` draws. Default: `entity.role === "icon"`. */
    claims?(entity: SceneEntity): boolean;
    /** Build one entity's object. Called when the entity first appears. */
    createEntity?(entity: SceneEntity, context: Context): EntityObject<Context>;
    /** Once per rendered frame, before the entities update. */
    update?(frame: SceneFrame, context: Context): void;
    /** The theme or reduced motion changed (entities update afterwards). */
    onThemeChange?(context: Context): void;
    /** Required for scene-defined controls other than the host-managed boolean `groundShadow`. */
    onParamsChange?(context: Context): void;
    resize?(context: Context): void;
    dispose?(): void;
}
/**
 * A selectable desktop scene. `create` builds the world and shared resources
 * once and returns the instance. A scene that throws anywhere is switched off
 * and the desktop returns to its built-in stage; it never takes the desktop
 * down.
 */
export interface DesktopSceneDefinition<Context = DesktopSceneContext> {
    readonly id: string;
    /** Set false for a scene drawn entirely in painter order. Defaults to true
     *  so worlds and 3D entities can depth-test on their first frame. */
    readonly depth?: boolean;
    /** The knobs the `scene` aspect sets (see the module doc). */
    readonly params?: ParamTable;
    create(context: Context): DesktopSceneInstance<Context> | Promise<DesktopSceneInstance<Context>>;
}
/** Typed identity for TypeScript authors (`definePlugin({ scenes: [defineScene({ … })] })`). */
export declare function defineScene<const T extends DesktopSceneDefinition>(definition: T): T;
