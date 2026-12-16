# @luce/plugin-sdk — LuceDesk 插件开发指南与 SDK 参考

`@luce/plugin-sdk` 用于编写 LuceDesk 插件。开发包提供 15 个入口的 TypeScript 声明、绘制与交互接口说明，以及插件清单、主题和图标映射的 JSON Schema。LuceDesk 在插件运行时提供对应的 JavaScript 实现。

把下载的 `.tgz` 放到插件项目根目录，在该目录安装开发依赖。下面以 Plugin API 1.9 为例。

```sh
pnpm add -D ./luce-plugin-sdk-1.9.0.tgz typescript esbuild
```

包版本的前两段对应 `plugin.json` 的 `api`。宿主支持同一主版本下不高于自身次版本的插件。使用 TypeScript 时选择 `moduleResolution: "bundler"` 或 `"nodenext"`，并启用 DOM 类型。

开发包的 `schemas/` 目录可用于编辑器提示。将 `plugin.json`、主题文件、图标映射文件分别关联到 `plugin.schema.json`、`theme.schema.json`、`icon-pack.schema.json`。在编辑器设置中关联文件，清单本身采用严格字段校验。依赖、资源引用和代码贡献由 LuceDesk 在安装及加载时检查。

---

## 一、核心心智（30 秒读懂）

1. **插件包（`.luceplugin` 或文件夹）包含清单及其中列出的文件**
   - `plugin.json` 是静态清单，声明插件信息、入口与资源文件（`files`）、依赖关系（`dependencies`）和贡献项（`contributes`）。宿主可以在执行插件代码前审查这些内容。
   - `entry.mjs`（可选）：**预构建的 ESM 入口模块**。包含代码贡献时才需要。纯数据插件可提供主题、字体、图标包、指针包和图层背景。
2. **命名空间规则**：
   - 插件 `id` 必须是小写命名空间格式 `publisher.name`（如 `acme.aurora`；`luce.*` 与 `luce.host.*` 为宿主保留）。
   - 插件内所有贡献项、主题、服务的 `id` **必须以 `<pluginId>.` 开头**（如 `acme.aurora.dial`、`acme.aurora.night`）。
   - 主题切面、`host.layout.use` 和 `requires` 引用的资产须类型匹配，来源限于本插件、`dependencies` 声明的依赖插件的公开贡献，以及当前场景可用的 `luce.host.*` 资产。
3. **宿主注入 SDK（零运行时打包体积）**：
   - 在代码中直接裸导入 `@luce/plugin-sdk` 及其子路径；构建时将 `@luce/plugin-sdk` 和 `@luce/plugin-sdk/*` 标记为 `external`，桌面宿主会在运行期通过 Import Map 自动映射到宿主内置实例。

---

## 二、5 分钟实战：从零开发一个插件

下面我们创建一个名为 `acme.aurora` 的插件，它同时提供：

- 一个可持久化点击计数的桌面小组件（`widgets`）
- 一个带可调参数的 GLSL 卡片皮肤（`cardSkins`）
- 一个自定义翻页/显隐过渡动画（`transitions`）
- 一套使用上述资产的主题（`themes`）

### 1. 目录结构

```text
acme-aurora/
├── plugin.json          # 插件清单
├── build.mjs            # 本地构建脚本
├── entry.mjs            # 构建生成的 ESM 入口（由 src/entry.ts 打包生成）
├── themes/
│   └── night.json       # 主题清单
└── src/
    └── entry.ts         # 插件源码（构建时不拷入最终安装包）
```

### 2. 编写 `plugin.json`

```json
{
  "api": "1.9",
  "id": "acme.aurora",
  "name": "Aurora",
  "version": "1.0.0",
  "author": "Acme",
  "description": "Northern lights widget, card skin, transition and theme.",
  "entry": "entry.mjs",
  "files": ["entry.mjs", "themes/night.json"],
  "dependencies": {
    "luce.foundation": "^1.0.0"
  },
  "contributes": {
    "widgets": [
      {
        "id": "acme.aurora.dial",
        "name": "Aurora Dial",
        "description": "Click to count."
      }
    ],
    "cardSkins": [
      {
        "id": "acme.aurora.glass",
        "name": "Aurora Glass"
      }
    ],
    "transitions": [
      {
        "id": "acme.aurora.pop",
        "name": "Aurora Pop"
      }
    ],
    "themes": ["themes/night.json"]
  },
  "i18n": {
    "zh-CN": {
      "name": "极光套装",
      "description": "极光计数器小组件、流光卡片皮肤、弹出过渡与配套主题。",
      "contributions": {
        "acme.aurora.dial": { "name": "极光表盘", "description": "点击累加计数。" },
        "acme.aurora.glass": { "name": "极光琉璃" },
        "acme.aurora.pop": { "name": "极光弹出" },
        "acme.aurora.night": { "name": "极光之夜" }
      },
      "messages": {
        "dial.taps_one": "{{count}} 次点击",
        "dial.taps_other": "{{count}} 次点击"
      }
    }
  }
}
```

### 3. 编写 `src/entry.ts`

从 `@luce/plugin-sdk` 导入各扩展点的 `define*` 辅助函数。`definePlugin` 只实现清单中的代码贡献，键名和每一项的 `id` 与 `contributes` 对应。示例中的 `themes` 由宿主读取 JSON 文件。

```ts
import { defineCardSkin, definePlugin, defineTransition, defineWidget } from "@luce/plugin-sdk";
import { colorToCss } from "@luce/plugin-sdk/color";
import { gpuWidgetPaintToCss, gpuWidgetText } from "@luce/plugin-sdk/gpu";
import { resetUnitTransitionState } from "@luce/plugin-sdk/transition";

// 1. 桌面小组件（widgets）：保留式 2D Canvas 绘制，静止时零帧开销
const dial = defineWidget({
  id: "acme.aurora.dial",
  defaultSize: { width: 220, height: 220 },
  async setup(ctx) {
    const saved = await ctx.storage.get<number>("count");
    const state = { count: typeof saved === "number" ? saved : 0 };

    // ctx.own 会在小组件卸载或重载时自动释放监听
    ctx.own(
      ctx.input.on("click", () => {
        state.count += 1;
        void ctx.storage.set("count", state.count);
        ctx.media.markDirty(); // 请求重绘一帧
      })
    );
    return state;
  },
  paint(ctx, state) {
    const { width, height } = ctx.size;
    const g = ctx.media.ctx2d;
    const dpr = ctx.media.dpr || 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, height);

    const radius = Math.min(width, height) * 0.34;
    g.lineWidth = 8;
    g.strokeStyle = colorToCss(ctx.tokens.fillAccent.color, 0.85);
    g.beginPath();
    g.arc(width / 2, height / 2, radius, 0, Math.PI * 2);
    g.stroke();

    // 自动读取 plugin.json i18n.<locale>.messages，未翻译语言回退英文
    const label = gpuWidgetText(
      ctx,
      "dial.taps",
      { one: "{{count}} tap", other: "{{count}} taps" },
      { count: state.count }
    );
    g.fillStyle = gpuWidgetPaintToCss(ctx.tokens.contentPrimary);
    g.font = `600 16px ${ctx.tokens.fontFamily}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(label, width / 2, height / 2);
  }
});

// 2. 卡片皮肤（cardSkins）：支持 Canvas2D (paint)、共享纹理 GLSL (pattern) 或逐卡片 GLSL (glsl)
const glass = defineCardSkin({
  id: "acme.aurora.glass",
  params: {
    glow: {
      type: "number",
      default: 0.6,
      min: 0,
      max: 1,
      step: 0.05,
      label: { en: "Glow", "zh-CN": "辉光强度" }
    },
    tint: {
      type: "color",
      default: "#5ad8ff",
      label: { en: "Tint", "zh-CN": "极光色调" }
    }
  },
  animated: true,
  pointer: true,
  glsl: `
    vec4 surface(Card card, Params params) {
      float wave = 0.5 + 0.5 * sin(card.uv.x * 8.0 + card.time);
      float spot = 1.0 - smoothstep(0.0, 0.55, distance(card.uv, card.pointer));
      vec3 color = mix(
        card.fill.rgb,
        params.tint.rgb,
        (wave * 0.25 + spot * card.hover * 0.45) * params.glow
      );
      return vec4(color, card.fill.a);
    }
  `
});

// 3. 场景过渡（transitions）：纯函数、零分配，逐卡片计算单帧位形增量
const pop = defineTransition({
  id: "acme.aurora.pop",
  params: {
    scale: {
      type: "number",
      default: 0.25,
      min: 0,
      max: 0.8,
      label: { en: "Pop scale", "zh-CN": "缩放幅度" }
    }
  },
  pageHandoff: 0.5,
  resolveUnit(out, _unit, presence, context) {
    resetUnitTransitionState(out);
    const s = 1 + Number(context.params.scale) * (1 - presence);
    out.scaleX = s;
    out.scaleY = s;
    out.opacity = presence;
    out.shadowOpacity = presence;
    return out;
  }
});

export default definePlugin({
  widgets: [dial],
  cardSkins: [glass],
  transitions: [pop]
});
```

### 4. 编写主题文件 `themes/night.json`

主题是纯 JSON 数据文件，可以组合引用**本插件自己的贡献**（`acme.aurora.*`）、**`dependencies` 中声明插件的贡献**（如 `luce.foundation.*`）以及**宿主内置资产**（`luce.host.*`）：

```json
{
  "id": "acme.aurora.night",
  "name": "Aurora Night",
  "version": "1.0.0",
  "aspects": {
    "accent": { "light": "#38bdf8", "dark": "#38bdf8" },
    "palette": {
      "dark": {
        "--luce-color-surface-ground": "#0b1120"
      }
    },
    "card": {
      "use": "acme.aurora.glass",
      "params": { "glow": 0.75, "tint": "#38bdf8" }
    },
    "pageTransition": {
      "use": "acme.aurora.pop",
      "params": { "scale": 0.3, "durationScale": 1.1 }
    },
    "selection": {
      "use": "luce.foundation.hud-lock"
    },
    "hover": {
      "use": "luce.host.default"
    }
  }
}
```

### 5. 构建与安装调试

用 `esbuild` 或 `vite` 将 `src/entry.ts` 打包为 `entry.mjs`，把 `@luce/plugin-sdk` 设为外部依赖：

```js
// build.mjs (esbuild)
import { build } from "esbuild";

await build({
  entryPoints: ["src/entry.ts"],
  bundle: true,
  format: "esm",
  outfile: "entry.mjs",
  external: ["@luce/plugin-sdk", "@luce/plugin-sdk/*"]
});
```

在项目根目录检查类型并构建入口。

```sh
pnpm exec tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler src/entry.ts
node build.mjs
```

- **本地调试**需要 Premium 的自定义插件权限。在「设置 → 插件管理 → 安装插件 → 从文件夹…」选择 `acme-aurora/`，预览并确认安装。宿主复制清单和声明的文件。修改源码后，请重新构建并安装。
- **打包发布**时将 `plugin.json` 放在 ZIP 根目录，按相对路径加入 `files` 声明的文件。将压缩包重命名为 `acme-aurora.luceplugin`，双击即可在 LuceDesk 中打开安装审查。

---

## 三、12 个扩展点一览

8 个扩展点支持代码贡献，其中 `scenes` 也支持纯数据背景。其余 4 个只接受数据。

| 扩展点 (`contributes.<point>`) | 运行形态         | 选用方式                     | 入口定义函数 (`@luce/plugin-sdk`)  | 说明                                                                         |
| ------------------------------ | ---------------- | ---------------------------- | ---------------------------------- | ---------------------------------------------------------------------------- |
| `widgets`                      | `code`           | 桌面放置                     | `defineWidget` (`defineGpuWidget`) | 桌面 GPU 小组件，也可配置 `host` 作为容器承载其他图标                        |
| `layouts`                      | `code`           | 容器页/宿主小组件            | `defineLayout`                     | 容器页或宿主型小组件的自定义成员排列算法                                     |
| `themes`                       | `data`           | 主题选择器                   | —（JSON 文件路径）                 | 组合调色板与各外观切面的主题文件                                             |
| `iconPacks`                    | `data`           | 外观 `icons`                 | —（`map` + `images/`）             | 图标映射规则与图片目录                                                       |
| `cursorPacks`                  | `data`           | 鼠标指针设置                 | —（`roles` 声明）                  | `roles.arrow` 必填，用户主动选择后应用到系统                                 |
| `fonts`                        | `data`           | 外观 `uiFont` / `monoFont`   | —（`faces` 声明）                  | 打包字体文件（需填 `license`）或本机字体（`local`）                          |
| `scenes`                       | `code` 或 `data` | 外观 `scene`                 | `defineScene`（或清单 `backdrop`） | Three.js 3D 桌面世界（代码），或带景深视差的图层背景（纯数据）               |
| `cardSkins`                    | `code`           | 外观 `card`                  | `defineCardSkin`                   | 卡片表面：Canvas2D `paint`、共享纹理 GLSL `pattern`、或逐卡片 GLSL `glsl`    |
| `iconFilters`                  | `code`           | 外观 `iconFilter`            | `defineIconFilter`                 | 桌面图标 GLSL 滤镜（每个图标在 GPU 烘焙一次并缓存，静止零开销）              |
| `hovers`                       | `code`           | 外观 `hover`                 | `defineHover` / `tuningHoverFeel`  | 桌面卡片悬停、按压、拖拽与落地的物理弹簧参数律                               |
| `transitions`                  | `code`           | 6 个过渡切面                 | `defineTransition`                 | 桌面显隐、翻页、进入容器、新建/移除项、启动入场的动画编排                    |
| `selectionEffects`             | `code`           | 外观 `selection` / `marquee` | `defineSelectionEffect`            | 选中卡片覆盖层（`card`）、框选线框与爆发（`marquee`）及卡片选中动作（`rig`） |

### 宿主内置资产命名空间（`luce.host.*`）

主题或切面无需声明依赖即可直接选用宿主内置兜底资产：

- **卡片皮肤（`card`）**：`luce.host.solid`（纯色填充）、`luce.host.prism`（光学棱镜玻璃）
- **选中与框选（`selection` / `marquee`）**：`luce.host.classic`
- **悬停手感（`hover`）**：`luce.host.default`
- **显隐过渡（`visibilityTransition`）**：`luce.host.crt`
- **无场景 / 无图标滤镜（`scene` / `iconFilter`）**：`luce.host.none`
- **系统字体栈（`uiFont` / `monoFont`）**：`luce.host.system`

---

## 四、进阶用法

### 1. 纯数据插件（无需写任何 JS 代码）

如果插件只贡献 `themes`、`fonts`、`iconPacks`、`cursorPacks` 或带 `backdrop` 的 `scenes`，请省略 `entry`。宿主会将其识别为纯数据插件，安装审查时无需勾选代码执行授权。

```json
{
  "api": "1.9",
  "id": "acme.dunes",
  "name": "Desert Dunes",
  "version": "1.0.0",
  "files": ["theme.json", "fonts/mono.woff2", "art/dunes.webp"],
  "contributes": {
    "themes": ["theme.json"],
    "fonts": [
      {
        "id": "acme.dunes.mono",
        "name": "Dunes Mono",
        "license": "OFL-1.1",
        "roles": ["mono"],
        "faces": [{ "path": "fonts/mono.woff2", "weight": "400 700", "style": "normal" }]
      }
    ],
    "scenes": [
      {
        "id": "acme.dunes.backdrop",
        "name": "Dunes Backdrop",
        "backdrop": {
          "params": {
            "haze": { "type": "number", "default": 0.5, "min": 0, "max": 1 }
          },
          "layers": [
            {
              "kind": "gradient",
              "stops": [{ "color": "surface-ground" }, { "color": "#1e1b4b", "at": 1 }],
              "depth": 2000
            },
            {
              "kind": "image",
              "path": "art/dunes.webp",
              "opacity": "$params.haze",
              "depth": 600
            }
          ]
        }
      }
    ]
  }
}
```

### 2. 容器型小组件与专属布局（`host` + `private` / `requires`）

小组件可以通过 `host` 声明成为承载桌面图标的容器，并绑定一个仅在该小组件上可用的专属布局：

```json
{
  "contributes": {
    "widgets": [
      {
        "id": "acme.carousel.wheel",
        "name": "Wheel",
        "host": {
          "layout": { "use": "acme.carousel.orbit", "params": { "radius": 0.75 } },
          "accepts": ["file", "folder", "shell"]
        }
      }
    ],
    "layouts": [
      {
        "id": "acme.carousel.orbit",
        "name": "Orbit",
        "private": true,
        "requires": ["acme.carousel.wheel"]
      }
    ]
  }
}
```

- `private: true` 使该布局不会出现在普通文件夹/桌面页的公共布局选择器中；
- `requires: ["acme.carousel.wheel"]` 允许承载了 `acme.carousel.wheel` 的小组件页面使用它；
- 小组件代码通过 `ctx.members` 与 `ctx.onMembersChanged` 读取当前容器内的成员数量与焦点项。

### 3. 插件间依赖与运行期服务共享（`dependencies` + `services`）

服务提供方和使用方都需要入口与代码贡献。沿用上面的 `acme.aurora`，在其 `plugin.json` 顶层加入以下字段，让其他插件可以读取主题色。

```json
{ "services": { "provides": ["acme.aurora.palette"] } }
```

把 `src/entry.ts` 末尾的默认导出改为以下代码。

```ts
export default definePlugin((ctx) => {
  ctx.provide("acme.aurora.palette", { accent: "#38bdf8" });
  return { widgets: [dial], cardSkins: [glass], transitions: [pop] };
});
```

使用方 `acme.swatch` 的 `plugin.json` 需同时声明插件依赖、使用的服务和自己的贡献。

```json
{
  "api": "1.9",
  "id": "acme.swatch",
  "version": "1.0.0",
  "name": "Swatch",
  "entry": "entry.mjs",
  "files": ["entry.mjs"],
  "dependencies": { "acme.aurora": "^1.0.0" },
  "services": { "uses": ["acme.aurora.palette"] },
  "contributes": { "widgets": [{ "id": "acme.swatch.chip", "name": "Chip" }] }
}
```

在 `acme.swatch` 的入口中获取服务。宿主会在服务就绪后调用初始化函数，提供方关闭或更新时卸载使用方，服务恢复后重新初始化。

```ts
import { definePlugin, defineWidget } from "@luce/plugin-sdk";

export default definePlugin((ctx) => {
  const palette = ctx.service<{ accent: string }>("acme.aurora.palette");
  const chip = defineWidget({
    id: "acme.swatch.chip",
    defaultSize: { width: 120, height: 80 },
    setup() {},
    paint({ media, size }) {
      const g = media.ctx2d;
      g.setTransform(media.dpr, 0, 0, media.dpr, 0, 0);
      g.fillStyle = palette.accent;
      g.fillRect(0, 0, size.width, size.height);
    }
  });
  return { widgets: [chip] };
});
```

需要定时器或事件监听时，用 `ctx.effect` 返回清理函数，支持中止信号的操作可直接传入 `ctx.signal`。

---

## 五、SDK 子路径速查表（共 15 个导出路径）

`package.json` 的 `exports` 定义了全部公开子路径：

### 1. 插件入口与扩展点契约

- `@luce/plugin-sdk` — **根入口**：`definePlugin`（`LucePluginModule`、`LucePluginContext`、`LucePluginSetup`）、全部 8 个代码扩展点的 `define*` 函数（`defineWidget` / `defineGpuWidget`、`defineLayout`、`defineCardSkin`、`defineScene`、`defineTransition`、`defineHover`、`defineSelectionEffect`、`defineIconFilter`）与 `*Definition` 接口、`Param` / `ParamTable` / `ParamValues` / `Label` / `Diagnostic`、以及稳定字符串哈希 `fnv1a32`。
- `@luce/plugin-sdk/gpu` — **GPU 小组件全套契约与交互动效**：`defineWidget` / `defineGpuWidget`、`GpuWidgetContext`（主题令牌、状态、共享时钟、持久化存储、系统状态、媒体会话、文件库、多语言 `gpuWidgetText`）、抬升通道 `createGpuWidgetLiftChannel`、绘制期命中区控件（`createWidgetControls`、`createDoubleClick`）、小组件时钟动效（`createSpringValues`、`createTextMorphs`、`createListMotion`、`createAmbientTask`）。
- `@luce/plugin-sdk/layout` — **容器布局契约**：`defineLayout`、翻页步进器 `createPageStepper`，以及内置环形布局几何（`RING_PARAMS`、`RING_STEP`、`ringSlotInto`、`ringRadiusX`、`ringRadiusY`、`ringFocusSide`）。
- `@luce/plugin-sdk/card` — **卡片皮肤契约**：`defineCardSkin`、`CardSkinDefinition`（Canvas2D `paint`、共享纹理 `pattern`、逐卡片 `glsl`）。
- `@luce/plugin-sdk/scene` — **3D 桌面场景契约**：`defineScene`、`DesktopSceneDefinition`、`DesktopSceneContext`。
- `@luce/plugin-sdk/transition` — **场景过渡契约**：`defineTransition`、`resetUnitTransitionState`、`openFrame`，以及错峰编排工具（`staggerInward`、`staggerShare`、`radialDelay`、`directionalDelay`、`readingOrderDelay`、`rewindOrder`、`orderedDepthSide`）。
- `@luce/plugin-sdk/hover` — **悬停手感契约**：`defineHover`、整表微调生成函数 `tuningHoverFeel`、范围表 `MOTION_TUNING_RANGES`。
- `@luce/plugin-sdk/selection` — **选中与框选特效契约**：`defineSelectionEffect`、`SelectionEffectDefinition`。
- `@luce/plugin-sdk/icon-filter` — **图标滤镜契约**：`defineIconFilter`、`IconFilterDefinition`。
- `@luce/plugin-sdk/params` — **参数表与诊断工具**：`Param`、`ParamTable`、`resolveParams`、`paramDefaults`、`labelText`、`decodeParamColor`、`Diagnostic`。

### 2. 小组件卡面绘制与共享数学工具

- `@luce/plugin-sdk/canvas` — **Canvas2D 卡面工具**：令牌字体栈 `widgetFont`、文本测量与省略（`measureCanvasText`、`ellipsizeCanvasText`、`fitText`、`fitFontSize`、`wrapLines`）、文本过渡绘制（`fillMorphText`、`fillRollingText`）、圆角路径（`roundedRectPath`、`widgetCardRadius`）、媒体遮罩常量（`MEDIA_SCRIM`、`MEDIA_INK`）、离屏稳定缓存层（`createStableLayer`、`drawStableLayer`、`releaseStableLayer`）以及瞬态提示条 `createWidgetNotice`。
- `@luce/plugin-sdk/color` — **色彩与抬升光数学**：基于 `0xRRGGBB` 整数的 `rgbToHsl`、`hslToRgb`、`adjustColor`、`mixColors`、`colorLightness`、`colorLuma`、`colorToCss`、深浅色判定 `isDarkTheme`，以及与舞台共享的 2.5D 抬升受光函数 `elevationLightAlpha`。
- `@luce/plugin-sdk/motion` — **标量动效与物理弹簧数学**：`clamp`、`clamp01`、`lerp`、`smoothstep`、缓动函数族（`easeOutCubic`、`easeStandard`、`easeInOut` 等）与弹簧求解器（`springFromDuration`、`stepSpringInto`）。
- `@luce/plugin-sdk/icons` — **内置动态图标集与 Canvas 绘制器**：`paintIcon(ctx, name, centerX, centerY, size, options, timeMs?)`、`isIconPlaying`、`iconDurationMs`、`ICON_GLYPHS`、`ICON_NAMES`。
- `@luce/plugin-sdk/text` — **分辨率无关的 SDF 文本渲染管线**（见下文）。

---

## 六、SDF 文本渲染管线（`@luce/plugin-sdk/text`）

面向小组件画布的分辨率无关清晰文本渲染器——与桌面主场景共享同一套有向距离场（SDF）烘焙数学（32px em、4× 超采样、6px 扩散、精确 EDT 距离场）：

- 缓存按字符、字体、字重复用字形，调整字号与缩放比时可以重用同一份数据。缓存容量有限，淘汰后的字形在下次使用时重新烘焙。
- 直接从距离场派生 `weightBiasPx`（小字号笔画增重）、`outline`（描边）和 `glow`（辉光）。
- 字符网格（如字符画星球 `luce.builtin.ascii-orb`）复用缓存的单字精灵（`glyphSprite`），整帧绘制每个格子仅需一次 `drawImage`。

```ts
import { createSdfTextPainter } from "@luce/plugin-sdk/text";

const painter = createSdfTextPainter();
const mono = { fontFamily: '"SF Mono", Menlo, Consolas, monospace', fontWeight: 500 };

// 1. 标题与标签：按 (text, style, size, effects) 合成并缓存，y 为文本垂直中心
painter.draw(ctx2d, "Luce Orb.", mono, {
  x: 12,
  y: 228,
  fontSize: 10,
  color: "#D9EDFF",
  weightBiasPx: 0.2,
  pixelRatio: ctx2d.getTransform().a
});

// 2. 字符网格（ASCII Art）：均匀单元格 + 缓存字形精灵
const cell = painter.measureGridCell(mono, 12);
const sprite = painter.glyphSprite("⬢", mono, {
  fontSize: 12,
  color: "#D9EDFF",
  pixelRatio: ctx2d.getTransform().a
});
if (sprite) {
  ctx2d.drawImage(
    sprite.canvas,
    (cell.width - sprite.advance) / 2 - sprite.originX,
    cell.height / 2 - sprite.originY,
    sprite.width,
    sprite.height
  );
}
```

实际使用时在 `setup` 创建一次 `painter`，在 `paint` 中通过 `ctx.media.ctx2d` 绘制，卸载时调用 `painter.dispose()` 释放缓存。
