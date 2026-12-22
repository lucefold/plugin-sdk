---
name: lucedesk-widget-design
description: Design, prototype or review a LuceDesk widget, its theme card or custom surface, content hierarchy, sizing and actions. 设计或评审棱镜桌面小组件，排查换肤、白底和透明边缘问题，规划待办、时钟、媒体等组件的排版与操作。
---

# LuceDesk 小组件设计

用用户的语言交付。先确认用户在桌面上反复要看的信息，再决定画什么。已有组件的功能、个人数据和设置要保留。只要预览时，用独立样例数据。需要实现或打包插件时配合 `lucedesk-plugin-author`。摆放、配置已有实例用 `lucedesk-widgets`。

## 先做一张最小的卡

1. 用一句话写出使用情景。例如「拎包出门前，扫一眼还缺什么，装好就勾掉」。列出第一眼要读到的答案、再看一眼才需要的细节、能直接完成的动作。纯信息卡可以没有动作。
2. 填入可信内容再排版。把「事项 1」换成「取冲洗好的底片」，把「进度」换成「还差 2 件」。用真实的最长地名、四位数字、跨日时间和空数据试排。优先删掉复述内容的标题、图标和说明。
3. 挑一个视觉重心。遮住外框后，视线应该先落在任务、时刻或状态上。把第二种表达同一事实的百分比、圆环、刻度盘逐个拿掉。只有能看出额外信息的图才留下，例如同为连续 3 天，点阵还能看出之前漏了哪天。
4. 先排静止画面，再加交互。把同一个小组件缩窄、压矮、拉宽，逐次决定哪些信息留下。最后放回有壁纸和其他项目的桌面，检查视线会不会被某个装饰反复吸走。

## 按内容排版

| 用户想知道什么   | 第一眼                         | 有空间再加                           | 直接操作                                   |
| ---------------- | ------------------------------ | ------------------------------------ | ------------------------------------------ |
| 还缺哪几件       | 左对齐的短行，勾选区共用一列   | 标题旁的剩余数，更多完整行           | 整行勾选，位置稳定，完成后显示勾并减弱文字 |
| 下一个安排在何时 | 时刻和事件成对出现             | 地点、后续安排，宽卡可把日期独立成列 | 在原位切换日期，标明所选日期               |
| 还有多久或多少   | 一组大数字，单位紧随，标签退后 | 截止日、剩余量的上下文               | 开始或暂停常驻，重置按需出现               |
| 最近是否规律     | 习惯名、今天的状态             | 历史按周排列，用轮廓标出今天         | 当场打卡，可撤销，反馈落在今天这一格       |
| 上次写了什么     | 第一行原文加重，正文自然换行   | 放不下完整内容时才显示翻页           | 点正文就地编辑，保留光标和选区             |

先保证最小尺寸有答案。方卡上下读，宽卡沿共同基线分列，高卡增加完整行。按实际可用宽高和文字测量结果切换。月历在宽不足 154 或高不足 146 逻辑像素时只留一周，宽至少 280 且宽高比达到 1.55 的月视图才分列。这个判断属于月历。其他组件根据自己的内容找断点。数字钟和表盘是两种独立选择，缩放保持各自的读法。

## 使用 LuceDesk 的卡面

先想象把内容挪开一角。空出来的位置应该看到什么？把这个答案写进设计说明，连同空态、加载中和失败时的画面一起交给实现者。

| 预期画面                         | 常见内容                               | 设计与实现                                                                            |
| -------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------- |
| 留白露出主题卡面                 | 时钟、待办、系统状态、环形、简洁播放器 | 省略 `surface`，默认 `"face"`。只画文字、图形和局部反馈。关闭卡面后内容仍然清晰可用。 |
| 有图时铺满，空态或图缝露出主题   | 相册、照片条带、视频                   | 仍用 `face`。图片覆盖范围由内容布局决定。用透明素材、空相册和加载失败检查底色。       |
| 作品自带完整背景，镂空处露出桌面 | 磁带机、水彩纸页、气泡                 | 用 `surface: "owns"`。画出自己的底、轮廓和留白，保留主题字体与材质配色。              |

宿主负责项目的外部圆角裁切、投影、选中、抬升、拖放和编辑把手。给装饰尖角和可点击控件留足裁切余量。需要所有项目共用的纹理时，交给主题卡面。需要普通图标或封面铺满时，使用桌面的图标设置。

## 文字与操作

- 内容边距从 `round(clamp((min(width, height) - 24) * 0.14, 10, 27))` 起步，单位为逻辑像素。短边 160 时取 19，短边 240 时取 27。文字与行首控件共享起始线，同行数字右对齐。密集网格可以减小边距以保住单元格。
- 普通文字优先使用主题的 `contentPrimary` 和 `contentSecondary`。自绘画面按实际背景选择深浅文字。实心强调按钮配 `fillAccent` 与 `contentOnAccent`，单独的标记用 `contentAccent`。照片和封面保留原色，必要时只给文字区域加衬底。
- 在浅深色、纹理最亮和最暗处、悬停高亮上检查文字与最终背景。普通正文和标签以 4.5∶1 为目标。对比不足时先提高文字不透明度，再调局部衬底或高亮方向。用勾、轮廓或文字区分状态。
- 用主题字体和字重。先以 `fontSizeCaption` 为基准给正文加 1、标题加 4，再用实际字宽校正。大数字通常用常规字重，单位缩小并靠近数字。给变化中的数字预留最宽读数。多行便笺行高约为字号的 1.52 倍。放不下时减少行数、换行或改布局。
- 让主要动作在静止时就可理解。次要操作在悬停或聚焦时就地出现，给它们留出位置。命中区域可以大于图形，绘制和命中共用同一份布局。保存失败时保留已确认内容并在操作处给出恢复方式。动画只解释发生变化的部分，隐藏或减少动态效果时直接落到稳定状态。静止时停止请求帧。

## 从原始资料提取决策

先看图中的阅读顺序、分组和操作前后差异，再按上面的宿主规则重画。Apple 的颜色、形状、字体和点数留在原平台。

- [Apple HIG · Widgets](https://developer.apple.com/design/human-interface-guidelines/widgets) 和 [Mac 桌面实图与操作](https://support.apple.com/guide/mac-help/add-and-customize-widgets-mchl52be5da5/mac) 用来检查小组件并排时的密度、尺寸和单色可读性。排版问题对照 [Typography](https://developer.apple.com/design/human-interface-guidelines/typography) 和 [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)，主题问题对照 [Color](https://developer.apple.com/design/human-interface-guidelines/color) 和 [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)。
- 对比日历[小号](https://developer.apple.com/tutorials/images/com.apple.HIG/widgets-calendar-small@2x.png)和[中号](https://developer.apple.com/tutorials/images/com.apple.HIG/widgets-calendar-medium@2x.png)，看多出的空间如何容纳明天的安排。对比提醒事项[勾选前](https://developer.apple.com/tutorials/images/com.apple.HIG/widgets-reminders-large-unselected@2x.png)和[勾选后](https://developer.apple.com/tutorials/images/com.apple.HIG/widgets-reminders-large-selected@2x.png)，看哪些行保持原位。
- 对比备忘录[浅色](https://developer.apple.com/tutorials/images/com.apple.HIG/widgets-notes-light-appearance@2x.png)和[深色](https://developer.apple.com/tutorials/images/com.apple.HIG/widgets-notes-dark-appearance@2x.png)，看标题、正文和日期的明度顺序。看[股市](https://developer.apple.com/tutorials/images/com.apple.HIG/widgets-stocks-medium@2x.png)如何分开名称、趋势与数值，分别服务定位、比较和精读。
- [WWDC20 · Design great widgets](https://developer.apple.com/videos/play/wwdc2020/10103/?time=730) 从 12:10 看尺寸与留白。[WWDC21 · Principles of great widgets](https://developer.apple.com/videos/play/wwdc2021/10048/?time=890) 从 14:50 看明暗适配，22:00 看独立样式。[WWDC23 · Bring widgets to life](https://developer.apple.com/videos/play/wwdc2023/10028/?time=465) 从 7:45 看直接操作与延迟反馈。

## 交付前试用

1. 用同一组样例数据检查紧凑、常规、宽三种形态和明暗两版。检查空态、最长内容、连续操作、缩放后命中及减少动态效果。会保存数据时再测失败恢复、重载和两个实例互相独立。
2. 对照一个普通图标，依次查看纯色、纹理和玻璃。纹理下只有这个组件出现白底时，先查它是否整面填色、加载占位是否盖住留白。异形组件出现矩形底时，核对 `owns` 和透明边缘。
3. 关闭卡面，再试仅悬停显示。指针移开后检查正文、图像与命中区域。隐藏整个项目后再显示，核对首帧数据和配色。说明验证过的动作、样例数据和预览路径。

## 找到实现规范

用 `lucedesk-plugin-author` 编写插件。套件看 `docs/api-reference.md`，npm 开发包看 `README.md`，在其中查找“小组件卡面约定”。独立插件使用公开 SDK。通过 MCP 可读 `lucedesk://plugins/sdk`，也可以用 `get_plugin_sdk` 传入 `key` 为 `sdk`、`types/gpu` 或 `examples/hello-widget`，分别获取指南、类型和示例。用 `get_skill` 读取创作指南。`preview_theme` 用来比较主题配置，`validate_plugin` 用来检查声明。评审实际效果时以已放置组件的画面和操作为准，只有设计稿时说明这一点。
