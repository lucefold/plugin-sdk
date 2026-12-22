## 1.17.2

桌面随附完整 Plugin Kit。连接 LuceDesk MCP 后可按需读取本机版本的声明、Schema 和示例，直接取得开发套件。公开仓库快照与桌面共用同版开发资料。

LuceDesk ships the Plugin Kit. Connected agents can request matching declarations, schemas, examples and the local kit over MCP. The public repository snapshot and desktop use the same SDK resources.

## 1.17.1

SDK 和 Plugin Kit 同时提供小组件设计与插件创作指南。用表盘和异形色样示例选择默认主题卡面或自绘表面，检查透明留白、明暗配色、命中区域和按需重绘。插件清单继续使用 API 1.17。

The SDK and Plugin Kit include both widget design and plugin author skills. The dial and shaped swatch examples show when to use the theme card or own the surface, with checks for transparency, light and dark colors, hit targets and redraws. The manifest API stays at 1.17.

## 1.17.0

Plugin API 1.17 为小组件提供 ctx.tokens.material。宿主从主题源色派生自绘材质，按对比度调整控件用色。color 模块新增 OKLab 转换、保色相调色、sRGB 色域与对比度工具。封面先显示，配色按需异步更新。请按 artwork 快照刷新颜色缓存。使用新能力的插件需声明 API 1.17。

Plugin API 1.17 adds ctx.tokens.material from the source accent, independent of contrast adjustments to controls. The color module adds OKLab, hue-preserving tones, sRGB gamut and contrast helpers. Cover colors update asynchronously on demand. Cache colors by artwork snapshot. Plugins using these features must declare API 1.17.

## 1.16.0

Plugin API 1.16 新增歌词（lyrics）和频谱（spectrum）两个独立分类。声明 media-session 的非容器小组件可在播放器、歌词或频谱各自的分类内切换样式。music 继续用于通用音乐辅助小组件。使用新标签的插件需声明 API 1.16。

Plugin API 1.16 adds separate lyrics and spectrum widget tags. Non-host widgets with media-session can switch styles within their own player, lyrics or spectrum category. The music tag remains available for general music utilities. Plugins using either new tag must declare API 1.16.

## 1.15.1

场景背景默认不接收桌面投影。指南说明代码场景和图层背景如何在自己的参数表里声明 groundShadow 布尔开关。

Scene backgrounds now receive desktop shadows only on request. The guide shows how code scenes and data backdrops can declare a boolean groundShadow parameter.

## 1.15.0

Plugin API 1.15 新增小组件标签 productivity（生产力）。待办清单、便笺、习惯打卡和专注计时可在选择器中归为一组，各自保留独立的样式。使用此标签的插件需声明 API 1.15。

Plugin API 1.15 adds the productivity widget tag. Pickers group to-do lists, notes, habit trackers and focus timers under Productivity. Each widget keeps its own style. Plugins using this tag must declare API 1.15.

## 1.14.5

指南更新了 LuceDesk MCP 连接步骤。将连接指令粘贴到本机 Agent 对话里，Agent 会自动配置并连接。在 LuceDesk 中为每个新 Agent 点一次「允许」即可。插件继续使用 API 1.14。

The guide updates LuceDesk MCP setup. Paste the connection instructions into a local agent's chat. The agent configures itself and connects. Select Allow in LuceDesk once per new agent. Plugins continue to target API 1.14.

## 1.14.4

SDK 和开发套件中的插件创作 Skill 更名为 lucedesk-plugin-author。指南补充了 LuceDesk MCP 的授权步骤。只需授权一次，重启后会自动恢复服务。插件继续使用 API 1.14。

The SDK and Plugin Kit now ship the authoring Skill as lucedesk-plugin-author. The guide explains how to authorize LuceDesk MCP once and how access resumes after a restart. Plugins continue to target API 1.14.

## 1.14.3

插件创作 Skill 和开发指南补充独立贡献、按实例配置小组件、通过 MCP 检查依赖和诊断已安装插件的用法。插件继续使用 API 1.14。

The authoring Skill and guide cover independent contributions, per-instance widget settings, dependency checks and plugin diagnostics through MCP. Plugins continue to target API 1.14.

## 1.14.2

SDK 和开发套件随附插件创作 Skill。套件支持从示例创建插件、单独检查和打包，并在构建时检查清单和主题引用。

The SDK and Plugin Kit include a plugin authoring skill. Create a project from an example, check or build it individually, and catch manifest and theme reference errors before packaging.

## 1.14.1

补充 npm 可信发布所需的仓库信息。插件仍使用 API 1.14。

Include repository metadata for npm trusted publishing. Plugins continue to target API 1.14.

## 1.14.0

首个插件开发套件，包含小组件、主题和组合示例。小组件可以读取 ctx.media.lowMemory，在隐藏时降低预览内存占用。

First Plugin Kit with widget, theme and combined examples. Widgets can read ctx.media.lowMemory to reduce preview memory while hidden.
