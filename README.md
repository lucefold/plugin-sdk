# @lucefold/plugin-sdk — LuceDesk 插件开发指南与 SDK 参考

`@lucefold/plugin-sdk` 用于编写 LuceDesk 插件。开发包提供 15 个入口的 TypeScript 声明、绘制与交互接口说明，以及插件清单、主题和图标映射的 JSON Schema。LuceDesk 在插件运行时提供对应的 JavaScript 实现。

在[插件开发页面](https://lucefold.com/developers)选择桌面支持的版本。下载开发套件后按套件根目录的 `README.md` 运行示例，也可以在已有项目中使用 npm 注册表发布的开发包。下面以 Plugin API 1.17 为例，`~` 将更新限制在同一次版本内。

```sh
pnpm add -D @lucefold/plugin-sdk@~1.17.2 typescript esbuild
```

使用本地开发包时，把命令中的 `@lucefold/plugin-sdk@~1.17.2` 换成下载的 `.tgz` 相对路径。开发包和示例授权见 `LICENSE`，允许制作、分享和销售自己的插件。

**迁移预发布项目**：将开发依赖和所有导入的包名前缀改为 `@lucefold/plugin-sdk`，保留 `/gpu` 等子路径。同步更新构建工具的 `external` 和编辑器的 Schema 路径，再重新构建、打包并安装插件。保留已有的插件 ID，按实际使用的功能声明 `api`。

包版本的前两段对应 `plugin.json` 的 `api`。宿主支持同一主版本下不高于自身次版本的插件。使用 TypeScript 时选择 `moduleResolution: "bundler"` 或 `"nodenext"`，并启用 DOM 类型。

开发包的 `schemas/` 目录可用于编辑器提示。将 `plugin.json`、主题文件、图标映射文件分别关联到 `plugin.schema.json`、`theme.schema.json`、`icon-pack.schema.json`。在编辑器设置中关联文件，清单本身采用严格字段校验。依赖、资源引用和代码贡献由 LuceDesk 在安装及加载时检查。

### 使用 AI 编程工具

在 LuceDesk 的「设置 → 插件管理 → 制作插件」中选择「打开 MCP 设置」。点「复制连接指令」，粘贴到本机 Agent 的对话里，在 LuceDesk 中确认连接。每个新 Agent 授权一次，重启后沿用原授权。已经连接时直接说出需求，比如「做一个中英双语小组件，点击时在『休息一下』和『喝口水』之间切换」。

Agent 调用 `get_plugin_kit` 就能取得本机配套的 ZIP 路径、版本、字节数和 SHA-256。核对摘要后，在工作区新建目录解压，按 `AGENTS.md` 和 `README.md` 创建、检查和打包。更新插件时沿用已有项目。支持二进制资源的客户端也可从 `lucedesk://plugins/kit` 取得同一份 ZIP。

独立开发者可以在 [GitHub](https://github.com/lucefold/plugin-sdk) 按已发布的版本浏览声明、Schema 和示例，或在已有项目中使用 npm 开发依赖。请先核对目标桌面支持的 API。

从 SDK 1.17.1 起，套件和 npm 开发包都在 `.agents/skills/` 提供 `lucedesk-widget-design`（设计与评审）和 `lucedesk-plugin-author`（实现与打包）。在套件根目录让助手读取 `AGENTS.md`。已有 npm 项目从 `node_modules/@lucefold/plugin-sdk/.agents/skills/` 读取对应目录里的 `SKILL.md`。需要自动发现时，将这两个目录复制到项目的 `.agents/skills/`，保留 SDK 的许可证。

做小组件先看[小组件卡面约定](#小组件卡面约定)。让助手写清主信息、直接操作和透明区域的预期效果，再动手画。

### 从 LuceDesk MCP 读取开发资料

调用 `get_plugin_sdk`（无参数）或读取 `lucedesk://plugins/version` 获取宿主 `api`、配套 SDK `version` 和资源目录。选择一项 `key` 传给 `get_plugin_sdk`，也可以直接读取对应的资源地址。长文本可用 `offset` 和 `limit` 按 UTF-16 代码单元分段读取。

| `key`                   | 资源地址                                   | 内容                         |
| ----------------------- | ------------------------------------------ | ---------------------------- |
| `sdk`                   | `lucedesk://plugins/sdk`                   | 完整开发指南                 |
| `types/gpu`             | `lucedesk://plugins/types/gpu`             | GPU 小组件类型声明           |
| `schemas/plugin`        | `lucedesk://plugins/schemas/plugin`        | 插件清单的 JSON Schema       |
| `examples/hello-widget` | `lucedesk://plugins/examples/hello-widget` | 相对文件名到源文件内容的映射 |

用 `list_skills` 查看工作流，`get_skill` 按名称读取指南。

| 任务             | Skill                    | MCP 资源                          | MCP 提示词      |
| ---------------- | ------------------------ | --------------------------------- | --------------- |
| 设计与评审卡面   | `lucedesk-widget-design` | `lucedesk://widgets/design/skill` | `design_widget` |
| 实现、检查和打包 | `lucedesk-plugin-author` | `lucedesk://plugins/skill`        | `author_plugin` |

`lucedesk://plugins/sdk` 提供随桌面打包的完整 SDK 参考。`validate_plugin` 检查清单、主题和本机依赖。把解析后的清单放在 `manifest`，各主题 JSON 按清单中的相对路径放在 `themes`。它只检查声明。实际像素和交互需要在 LuceDesk 中审阅并安装构建产物后验证。

让外部 AI 使用你的插件时，先检查客户端列出的工具。`list_plugin_capabilities` 可以按 `pluginId`、扩展点 `point` 或 `runtime` 查找可用的公开贡献，`diagnose_plugin` 可以定位依赖和加载问题。一个贡献使用一个稳定 ID。把可调选项声明在小组件的 `settings` 参数表中，LuceDesk 设置界面和 MCP 就能共用同一份类型、范围和默认值。`get_widget_settings` 只读取指定实例的声明和有效设置。`set_widget_settings` 可按键调整该实例，用 `null` 恢复默认值。把私有数据留在 `ctx.storage`，把任务编排留给外部客户端。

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
   - 在代码中直接裸导入 `@lucefold/plugin-sdk` 及其子路径；构建时将 `@lucefold/plugin-sdk` 和 `@lucefold/plugin-sdk/*` 标记为 `external`，桌面宿主会在运行期通过 Import Map 自动映射到宿主内置实例。

---

## 二、5 分钟实战：从零开发一个插件

下面我们创建一个名为 `acme.aurora` 的插件，它同时提供：

- 一个可持久化点击计数的桌面小组件（`widgets`）
- 一个带可调参数的 GLSL 卡面（`cardSkins`）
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

在 `contributes.widgets` 条目里可选一个 `tag`。选择器依次显示 `player`（播放器）、`lyrics`（歌词）、`spectrum`（频谱）、`clock`（时钟）、`calendar`（日历）、`productivity`（生产力）、`decoration`（装饰）、`system`（系统工具）和 `music`（音乐辅助）。省略 `tag` 会归入“其他”，不能填写 `"other"`。

Plugin API 1.16 新增 `lyrics` 和 `spectrum`。将原来归入 `music` 的歌词或频谱迁入独立分类时，保留小组件 `id`，更新 `tag` 并在清单中声明 `"api": "1.16"`。`music` 继续用于通用音乐辅助小组件，与 `system` 一样从 1.13 起可用。待办清单、便笺、习惯打卡和专注计时可用 1.15 新增的 `productivity`。

从 1.13 起，跟随系统媒体会话的小组件可声明 `"capabilities": ["media-session"]`。这是可选的元数据数组，不授予服务权限。当前只接受 `media-session`，不能重复。本地视频播放器省略该能力。

封面解码后即可绘制 `artwork.cover`。需要封面配色时，首次读取 `artwork.tint` 或 `artwork.reflection` 才会请求取色。等待期间或无有效颜色时为 `null`，可用 `ctx.tokens.material.tint` 过渡。颜色就绪时宿主发布新的 `artwork` 快照，沿用同一张 `cover`。缓存颜色的插件应在媒体订阅回调里比较 `next.artwork !== previous.artwork`，按新快照更新配色。只缓存位图的组件仍可比较 `cover`。

`player`、`lyrics`、`spectrum` 各自独立切换样式，只有声明 `media-session` 的同类小组件才能互换。例如，歌词的原版和简洁版使用不同的 `id`，都声明 `"tag": "lyrics"` 和 `"capabilities": ["media-session"]`。时钟之间可直接互换样式。声明了 `host` 的容器和其他分类均不参与样式切换。

Plugin API 1.14 提供可选的 `ctx.media.lowMemory`。要在离屏时缩小预览，在回收资源时读取这个值；只有它为 `true` 时才启用更小的预览。返回页面时先显示预览，再恢复清晰图片。

从 Plugin API 1.11 起，小组件可在 manifest 声明 `settings` 参数表；桌面会管理每个实例的值并在其设置浮层显示控件。更新已有插件时，按实际使用的能力声明 `api`，保留原有小组件 `id` 和入口实现。

```json
{
  "api": "1.17",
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
        "description": "Click to count.",
        "settings": {
          "mode": {
            "type": "enum",
            "default": "soft",
            "options": ["soft", "bright"],
            "label": { "en": "Display mode", "zh-CN": "显示模式" }
          },
          "glow": {
            "type": "number",
            "default": 0.6,
            "min": 0,
            "max": 1,
            "step": 0.05,
            "label": { "en": "Glow", "zh-CN": "辉光" }
          }
        }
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
      "description": "极光计数器小组件、流光卡面、弹出过渡与配套主题。",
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

从 `@lucefold/plugin-sdk` 导入各扩展点的 `define*` 辅助函数。`definePlugin` 只实现清单中的代码贡献，键名和每一项的 `id` 与 `contributes` 对应。示例中的 `themes` 由宿主读取 JSON 文件。

```ts
import { defineCardSkin, definePlugin, defineTransition, defineWidget } from "@lucefold/plugin-sdk";
import { gpuWidgetPaintToCss, gpuWidgetText } from "@lucefold/plugin-sdk/gpu";
import { resetUnitTransitionState } from "@lucefold/plugin-sdk/transition";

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
    g.strokeStyle = gpuWidgetPaintToCss(ctx.tokens.contentAccent);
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

// 2. 卡面（cardSkins）：支持 Canvas2D (paint)、共享纹理 GLSL (pattern) 或逐项目 GLSL (glsl)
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

// 3. 场景过渡（transitions）：纯函数、零分配，逐项目计算单帧位形增量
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

从 Plugin API 1.12 起，主题详情可以展示“配套小组件”。将 `plugin.json` 的 `api` 设为 `"1.12"` 或更高版本，在每份主题文件顶层按展示顺序填写 `companionWidgets`，引用本插件或已声明依赖中的小组件 ID。每个 ID 只写一次。小组件可跨主题使用，用户点“添加到桌面”才会放置。

主题是纯 JSON 数据文件，可以组合引用**本插件自己的贡献**（`acme.aurora.*`）、**`dependencies` 中声明插件的贡献**（如 `luce.foundation.*`）以及**宿主内置资产**（`luce.host.*`）：

```json
{
  "id": "acme.aurora.night",
  "name": "Aurora Night",
  "version": "1.0.0",
  "companionWidgets": ["acme.aurora.dial"],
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

用 `esbuild` 或 `vite` 将 `src/entry.ts` 打包为 `entry.mjs`，把 `@lucefold/plugin-sdk` 设为外部依赖：

```js
// build.mjs (esbuild)
import { build } from "esbuild";

await build({
  entryPoints: ["src/entry.ts"],
  bundle: true,
  format: "esm",
  outfile: "entry.mjs",
  external: ["@lucefold/plugin-sdk", "@lucefold/plugin-sdk/*"]
});
```

在项目根目录检查类型并构建入口。

```sh
pnpm exec tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler src/entry.ts
node build.mjs
```

- **本地调试**需要 Premium 的自定义插件权限。在「设置 → 插件管理 → 安装插件 → 从文件夹…」选择 `acme-aurora/`，预览并确认安装。宿主复制清单和声明的文件。修改源码后，请重新构建并安装。
- **打包发布**时推荐使用开发套件的 `pnpm build`。套件会在 `dist/` 生成 `.luceplugin`，双击即可在 LuceDesk 中打开安装审查。自行打包时把 `plugin.json` 放在 ZIP 根目录，按相对路径加入 `files` 声明的文件。每个条目的本地头和中央目录都必须标记 UTF-8（`0x800`），并直接写入大小和 CRC。普通 ZIP 工具可能省略该标记或使用数据描述符，导致安装失败。

---

## 三、12 个扩展点一览

8 个扩展点支持代码贡献，其中 `scenes` 也支持纯数据背景。其余 4 个只接受数据。

| 扩展点 (`contributes.<point>`) | 运行形态         | 选用方式                     | 入口定义函数 (`@lucefold/plugin-sdk`) | 说明                                                                           |
| ------------------------------ | ---------------- | ---------------------------- | ------------------------------------- | ------------------------------------------------------------------------------ |
| `widgets`                      | `code`           | 桌面放置                     | `defineWidget` (`defineGpuWidget`)    | 桌面 GPU 小组件，也可配置 `host` 作为容器承载其他项目                          |
| `layouts`                      | `code`           | 容器页/宿主小组件            | `defineLayout`                        | 自定义容器页或宿主型小组件的内部项目布局                                       |
| `themes`                       | `data`           | 主题选择器                   | —（JSON 文件路径）                    | 组合调色板与各外观切面的主题文件                                               |
| `iconPacks`                    | `data`           | 外观 `icons`                 | —（`map` + `images/`）                | 图标映射规则与图片目录                                                         |
| `cursorPacks`                  | `data`           | 鼠标指针设置                 | —（`roles` 声明）                     | `roles.arrow` 必填，用户主动选择后应用到系统                                   |
| `fonts`                        | `data`           | 外观 `uiFont` / `monoFont`   | —（`faces` 声明）                     | 打包字体文件（需填 `license`）或本机字体（`local`）                            |
| `scenes`                       | `code` 或 `data` | 外观 `scene`                 | `defineScene`（或清单 `backdrop`）    | Three.js 3D 桌面世界（代码），或带景深视差的图层背景（纯数据）                 |
| `cardSkins`                    | `code`           | 外观 `card`                  | `defineCardSkin`                      | 卡面：Canvas2D `paint`、共享纹理 GLSL `pattern`、或逐项目 GLSL `glsl`          |
| `iconFilters`                  | `code`           | 外观 `iconFilter`            | `defineIconFilter`                    | 桌面图标 GLSL 滤镜（每个图标在 GPU 烘焙一次并缓存，静止零开销）                |
| `hovers`                       | `code`           | 外观 `hover`                 | `defineHover` / `tuningHoverFeel`     | 桌面项目悬停、按压、拖拽与落地的物理弹簧参数律                                 |
| `transitions`                  | `code`           | 6 个过渡切面                 | `defineTransition`                    | 桌面显隐、翻页、进入容器、新建/移除项、启动入场的动画编排                      |
| `selectionEffects`             | `code`           | 外观 `selection` / `marquee` | `defineSelectionEffect`               | 选中项目的覆盖层（`card`）、框选线框与爆发（`marquee`）及项目选中动作（`rig`） |

### 宿主内置资产命名空间（`luce.host.*`）

主题或切面无需声明依赖即可直接选用宿主内置兜底资产：

- **卡面（`card`）**：`luce.host.solid`（纯色填充）、`luce.host.prism`（光学棱镜玻璃）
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
  "api": "1.10",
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

场景背景默认不接收桌面项目和弹窗的投影。需要投影时，在上例的 `backdrop.params` 或代码场景的 `defineScene` 的 `params` 里声明 `"groundShadow": { "type": "boolean", "default": true }`。主题可以通过 `aspects.scene.params.groundShadow` 调节已声明的开关。宿主处理该参数，只声明这一项时可省略 `onParamsChange`。容器面板和其他项目的卡面仍会接收投影。

### 2. 容器型小组件与专属布局（`host` + `private` / `requires`）

小组件可以通过 `host` 声明成为承载桌面项目的容器，并绑定一个仅在该小组件上可用的专属布局：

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
- 小组件代码通过 `ctx.members` 与 `ctx.onMembersChanged` 读取内部项目的数量和当前获得焦点的项目。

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
  "api": "1.10",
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

在 `acme.swatch` 的入口中获取服务。宿主会在服务就绪后调用初始化函数，提供方关闭或更新时卸载使用方，服务恢复后重新初始化。这个色样本身是一枚圆形贴纸，四角要露出桌面，因此在 `defineWidget` 中声明 `surface: "owns"`。要在主题卡面上展示同一枚色样，删掉这一行即可。

```ts
import { definePlugin, defineWidget } from "@lucefold/plugin-sdk";

export default definePlugin((ctx) => {
  const palette = ctx.service<{ accent: string }>("acme.aurora.palette");
  const chip = defineWidget({
    id: "acme.swatch.chip",
    surface: "owns",
    defaultSize: { width: 120, height: 80 },
    setup() {},
    paint({ media, size: { width, height } }) {
      const g = media.ctx2d;
      g.setTransform(media.dpr, 0, 0, media.dpr, 0, 0);
      g.clearRect(0, 0, width, height);
      g.fillStyle = palette.accent;
      g.beginPath();
      g.arc(width / 2, height / 2, Math.min(width, height) * 0.42, 0, 2 * Math.PI);
      g.fill();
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

- `@lucefold/plugin-sdk` — **根入口**：`definePlugin`（`LucePluginModule`、`LucePluginContext`、`LucePluginSetup`）、全部 8 个代码扩展点的 `define*` 函数（`defineWidget` / `defineGpuWidget`、`defineLayout`、`defineCardSkin`、`defineScene`、`defineTransition`、`defineHover`、`defineSelectionEffect`、`defineIconFilter`）与 `*Definition` 接口、`Param` / `ParamTable` / `ParamValues` / `Label` / `Diagnostic`、以及稳定字符串哈希 `fnv1a32`。
- `@lucefold/plugin-sdk/gpu` — **GPU 小组件全套契约与交互动效**：`defineWidget` / `defineGpuWidget`、`GpuWidgetContext`（主题令牌、状态、共享时钟、持久化存储、系统状态、媒体会话、文件库、多语言 `gpuWidgetText`）、抬升通道 `createGpuWidgetLiftChannel`、绘制期命中区控件（`createWidgetControls`、`createDoubleClick`）、小组件时钟动效（`createSpringValues`、`createTextMorphs`、`createListMotion`、`createAmbientTask`）。
- `@lucefold/plugin-sdk/layout` — **容器布局契约**：`defineLayout`、翻页步进器 `createPageStepper`，以及内置环形布局几何（`RING_PARAMS`、`RING_STEP`、`ringSlotInto`、`ringRadiusX`、`ringRadiusY`、`ringFocusSide`）。
- `@lucefold/plugin-sdk/card` — **卡面契约**：`defineCardSkin`、`CardSkinDefinition`（Canvas2D `paint`、共享纹理 `pattern`、逐项目 `glsl`）。
- `@lucefold/plugin-sdk/scene` — **3D 桌面场景契约**：`defineScene`、`DesktopSceneDefinition`、`DesktopSceneContext`。
- `@lucefold/plugin-sdk/transition` — **场景过渡契约**：`defineTransition`、`resetUnitTransitionState`、`openFrame`，以及错峰编排工具（`staggerInward`、`staggerShare`、`radialDelay`、`directionalDelay`、`readingOrderDelay`、`rewindOrder`、`orderedDepthSide`）。
- `@lucefold/plugin-sdk/hover` — **悬停手感契约**：`defineHover`、整表微调生成函数 `tuningHoverFeel`、范围表 `MOTION_TUNING_RANGES`。
- `@lucefold/plugin-sdk/selection` — **选中与框选特效契约**：`defineSelectionEffect`、`SelectionEffectDefinition`。
- `@lucefold/plugin-sdk/icon-filter` — **图标滤镜契约**：`defineIconFilter`、`IconFilterDefinition`。
- `@lucefold/plugin-sdk/params` — **参数表与诊断工具**：`Param`、`ParamTable`、`resolveParams`、`paramDefaults`、`labelText`、`decodeParamColor`、`Diagnostic`。

### 2. 小组件卡面绘制与共享数学工具

#### 小组件卡面约定

先确定用户一眼要读到的内容和可以直接完成的动作，再决定**画布上透明的地方应该看到什么**。用空态、缺图和镂空边缘一起判断。`surface` 从 Plugin API 1.2 起写在 `defineWidget` 的定义上。Canvas2D 和 GPU 纹理层都遵守这一约定。

| 设计意图                         | 在哪里实现                                             | 验收时看哪里                                                               |
| -------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------- |
| 在主题卡面上显示信息和操作       | 省略 `surface`，默认 `"face"`。参考 `acme.aurora.dial` | 表盘内外的留白都能看到主题纹理，关闭卡面后数字和点击仍在                   |
| 照片或视频可铺满，缺图时沿用主题 | 仍用 `face`，在内容层控制媒体裁剪                      | 照片缝隙、透明像素、加载和失败时露出卡面，媒体保留原色                     |
| 作品自带完整画面或异形轮廓       | 用 `surface: "owns"`。参考 `acme.swatch.chip`          | 贴纸四角露出桌面，换肤时没有多余的矩形底。作品自行处理背景、空态和文字对比 |
| 给多个桌面项目提供通用材质       | 在 `cardSkins` 注册，主题用 `aspects.card.use` 选择    | 普通图标背后和 `face` 组件留白处都出现该材质                               |

**绘制与操作**

1. 先按 `ctx.size` 的逻辑像素计算内容和命中区域。指针原点在左上角，用 `u × width` 和 `v × height` 得到同一坐标系的位置。留意圆角处实际可见的面积。镂空按钮要在组件内判断命中形状。
2. Canvas2D 在 `paint` 开头用 `setTransform(dpr, 0, 0, dpr, 0, 0)` 设置一次 `ctx.media.dpr`，清空整个逻辑区域，再画内容。`face` 保持留白透明。默认铺一层白色或主题实色会遮掉流体和纸纹。交互高亮只覆盖对应控件。
3. 3D 纹理层从 Plugin API 1.4 起可用。`createTextureLayer` 是可选方法，在 `setup` 或 `restore` 中先判断 `if (ctx.media.createTextureLayer)`，分支内用 `await ctx.media.createTextureLayer()` 创建一次，之后在 `paint` 更新场景。方法缺失时可改用 Canvas2D 或提示所需版本。每个实例选择一种输出方式。需要完整类型且项目已提供 Three.js 声明时，可用 `GpuWidgetTextureLayer<typeof import("three")>` 标注结果，运行时使用 `layer.THREE`。宿主管理目标纹理、采样尺寸、外部裁切、抬升、投影、选中、拖放和编辑把手。
4. 在 `paint` 读取最新的 `ctx.tokens`。缓存依赖颜色或尺寸时，随对应输入变化失效。异步数据到达后调用 `ctx.media.markDirty()`，用 `ctx.own` 管理可释放的订阅和资源。静止时停止请求帧，`ctx.states.hidden` 时暂停持续工作，恢复时用最新数据绘制。关闭卡面只隐藏宿主背景，组件仍然可用。

**实现主题材质**

静态 Canvas 纹理用 `paint`，按外观变化重画。可共享的 GLSL 纹理用 `pattern`，静态图案省略 `fps`，需要动画时再声明频率。共享方形纹理按卡面长边等比缩放并居中裁剪，把关键信息留在组件内容层。需要逐项目尺寸、悬停或按压时用 `glsl`。读取指针位置时声明 `pointer`，依赖时间持续变化时声明 `animated`。两个 GLSL 入口都返回直通 sRGB 和独立透明度，宿主执行一次预乘。`pattern` 的透明处露出静止填充，`glsl` 的返回值直接决定卡面颜色与透明度。

**验收**

- 在同一页并排放置普通图标和两份组件。用相同内容切换纯色、流体或纸纹、棱镜玻璃，分别检查浅色与深色。选中后检查文字和透明边缘。铺满图标由桌面单独裁剪，图像透明处应露出下层。
- 依次试始终显示、仅悬停显示和关闭卡面。缩窄、拉宽、缩放后点击同一个控件。切走页面、更新内容、切回，核对第一帧及两个实例的独立状态。
- 在实际合成画面上检查文字，尤其是高饱和区、照片和悬停高亮。正文与标签对比度以 4.5∶1 为目标。必要时调高文字不透明度或增加局部衬底。保留一张能看见留白的截图和一次实际操作结果。

#### 常用绘制工具

- `@lucefold/plugin-sdk/canvas` — **Canvas2D 卡面工具**：令牌字体栈 `widgetFont`、文本测量与省略（`measureCanvasText`、`ellipsizeCanvasText`、`fitText`、`fitFontSize`、`wrapLines`）、文本过渡绘制（`fillMorphText`、`fillRollingText`）、圆角路径（`roundedRectPath`、`widgetCardRadius`）、媒体遮罩常量（`MEDIA_SCRIM`、`MEDIA_INK`）、离屏稳定缓存层（`createStableLayer`、`drawStableLayer`、`releaseStableLayer`）以及瞬态提示条 `createWidgetNotice`。
- `@lucefold/plugin-sdk/color` — **色彩与抬升光数学**。Plugin API 1.17 提供 `colorToOklab`、`oklabToColorInt`、`gamutChromaFactor`、`srgbChannelToLinear`。`toneAt(lab, L, maxChroma?)` 按原色相调整明度并压缩色度到 sRGB。用 `relativeLuminance` 和 `contrastRatio` 检查不透明的实际配色。宿主从主题源色和明暗模式派生 `ctx.tokens.material`，独立调节按钮各状态的 `fillAccent` 以保证标签对比度。自绘材质直接使用 `base`、`mid`、`tint`、`reflection`、`flare`，深底文字用 `ink` 和 `muted`，浅底用 `paper` 和 `print`。各字段为 `0xRRGGBB`。沿用早期预发布示例的插件请把 `sceneColor` 改为所需的材质角色，在 `onTokensChanged` 时更新缓存。交互填充配 `fillAccent` 和 `contentOnAccent`，单独的标记使用 `contentAccent`。图标、照片和专辑封面保留原图。常用工具还有 `rgbToHsl`、`hslToRgb`、`adjustColor`、`mixColors`、`colorLightness`、`colorLuma`、`colorToCss`、深浅色判定 `isDarkTheme` 和抬升受光函数 `elevationLightAlpha`。
- `@lucefold/plugin-sdk/motion` — **标量动效与物理弹簧数学**：`clamp`、`clamp01`、`lerp`、`smoothstep`、缓动函数族（`easeOutCubic`、`easeStandard`、`easeInOut` 等）与弹簧求解器（`springFromDuration`、`stepSpringInto`）。
- `@lucefold/plugin-sdk/icons` — **内置动态图标集与 Canvas 绘制器**：`paintIcon(ctx, name, centerX, centerY, size, options, timeMs?)`、`isIconPlaying`、`iconDurationMs`、`ICON_GLYPHS`、`ICON_NAMES`。
- `@lucefold/plugin-sdk/text` — **分辨率无关的 SDF 文本渲染管线**（见下文）。

---

## 六、SDF 文本渲染管线（`@lucefold/plugin-sdk/text`）

面向小组件画布的分辨率无关清晰文本渲染器——与桌面主场景共享同一套有向距离场（SDF）烘焙数学（32px em、4× 超采样、6px 扩散、精确 EDT 距离场）：

- 缓存按字符、字体、字重复用字形，调整字号与缩放比时可以重用同一份数据。缓存容量有限，淘汰后的字形在下次使用时重新烘焙。
- 直接从距离场派生 `weightBiasPx`（小字号笔画增重）、`outline`（描边）和 `glow`（辉光）。
- 字符网格（如字符画星球 `luce.builtin.ascii-orb`）复用缓存的单字精灵（`glyphSprite`），整帧绘制每个格子仅需一次 `drawImage`。

```ts
import { createSdfTextPainter } from "@lucefold/plugin-sdk/text";

const painter = createSdfTextPainter();
const mono = { fontFamily: '"SF Mono", Menlo, Consolas, monospace', fontWeight: 500 };

// 1. 标题与标签：按 (text, style, size, effects) 合成并缓存，y 为文本垂直中心
painter.draw(ctx2d, "LuceDesk Orb", mono, {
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
