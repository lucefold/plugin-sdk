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
