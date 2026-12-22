import { definePlugin, defineWidget } from "@lucefold/plugin-sdk";
import { widgetFont } from "@lucefold/plugin-sdk/canvas";
import { gpuWidgetPaintToCss, gpuWidgetText } from "@lucefold/plugin-sdk/gpu";

const smile = defineWidget({
  id: "acme.hello.smile",
  defaultSize: { width: 200, height: 160 },
  setup(ctx) {
    const state = { wink: false };
    ctx.own(
      ctx.input.on("click", () => {
        state.wink = !state.wink;
        ctx.media.markDirty();
      })
    );
    return state;
  },
  paint(ctx, { wink }) {
    const { width, height } = ctx.size;
    const { ctx2d: g, dpr } = ctx.media;
    const x = width / 2;
    const r = Math.min(width / 5, height / 4);
    const y = height / 2 - r * 0.45;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, height);

    g.save();
    g.translate(x, y);
    g.scale(r / 40, r / 40);
    g.fillStyle = gpuWidgetPaintToCss(ctx.tokens.fillAccent);
    g.beginPath();
    g.arc(0, 0, 40, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = gpuWidgetPaintToCss(ctx.tokens.contentOnAccent);
    g.lineWidth = 5;
    g.lineCap = "round";
    g.beginPath();
    g.arc(0, 0, 21, Math.PI * 0.2, Math.PI * 0.8);
    g.moveTo(-13, -13);
    g.lineTo(-13, -5);
    if (wink) {
      g.moveTo(9, -9);
      g.lineTo(17, -9);
    } else {
      g.moveTo(13, -13);
      g.lineTo(13, -5);
    }
    g.stroke();
    g.restore();

    const label = wink
      ? gpuWidgetText(ctx, "wink", "Nice to see you!")
      : gpuWidgetText(ctx, "hello", "Hello!");
    g.fillStyle = gpuWidgetPaintToCss(ctx.tokens.contentPrimary);
    g.font = widgetFont(ctx.tokens, r * 0.45, 600);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(label, x, y + r * 1.6, width * 0.9);
  }
});

export default definePlugin({ widgets: [smile] });
