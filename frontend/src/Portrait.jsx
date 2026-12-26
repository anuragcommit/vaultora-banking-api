import { useEffect, useRef } from "react";
import portrait from "./assets/green_shirt.webp";

function sample(image, columns) {
  const buffer = document.createElement("canvas");
  buffer.width = columns;
  buffer.height = Math.round(columns * 1.18);
  const ctx = buffer.getContext("2d");
  ctx.drawImage(
    image,
    0,
    0,
    image.width,
    image.width * 1.18,
    0,
    0,
    columns,
    buffer.height,
  );
  const pixels = ctx.getImageData(0, 0, columns, buffer.height).data;
  const dots = [];
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < columns; x++) {
      const i = (y * columns + x) * 4;
      const shade =
        1 -
        (pixels[i] * 0.3 + pixels[i + 1] * 0.59 + pixels[i + 2] * 0.11) / 255;
      const edge = Math.hypot(
        (x / columns - 0.5) * 2,
        (y / buffer.height - 0.45) * 1.75,
      );
      const fade = Math.max(0, (edge - 0.56) * 2.2);
      if (shade < 0.045 || Math.random() < fade + (0.5 - shade) * 0.18)
        continue;
      const jitter = () => (Math.random() - 0.5) * (0.17 + fade * fade * 17);
      dots.push({
        x: x + 0.5 + jitter(),
        y: y + 0.5 + jitter(),
        r: 0.17 + (1 - shade) * 0.35,
        color: shade > 0.69 ? "#72a6ce" : shade > 0.39 ? "#61c8d5" : "#80ffdb",
        dx: (Math.random() - 0.5) * columns * 0.46,
        dy: (Math.random() - 0.5) * columns * 0.36,
      });
    }
  }
  return dots.sort((a, b) => a.color.localeCompare(b.color));
}

export default function Portrait() {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current,
      section = el.parentElement,
      ctx = el.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const img = new Image();
    let visible = false,
      loaded = false,
      frame = 0,
      start = null,
      assembled = false,
      columns = 0,
      dots = [],
      scale,
      ox,
      oy;
    let pointer = null,
      strength = 0;
    function queue() {
      if (visible && loaded && !frame) frame = requestAnimationFrame(draw);
    }
    function resize() {
      if (!loaded || !visible) return;
      const dpr = Math.min(2, window.devicePixelRatio);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
      const n = window.innerWidth <= 760 ? 86 : 130;
      if (columns !== n) {
        columns = n;
        dots = sample(img, n);
      }
      scale = Math.min(el.width, el.height / 1.18) / columns;
      ox = (el.width - columns * scale) / 2;
      oy = (el.height - columns * 1.18 * scale) / 2;
      queue();
    }
    function draw(now) {
      frame = 0;
      start ??= now;
      const progress =
        reduced.matches || assembled ? 1 : Math.min(1, (now - start) / 1250);
      assembled = progress === 1;
      const scatter = (1 - progress) ** 3;
      const target = pointer?.active && !reduced.matches ? 1 : 0;
      strength += (target - strength) * 0.16;
      if (Math.abs(strength - target) < 0.01) strength = target;
      ctx.resetTransform();
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.setTransform(scale, 0, 0, scale, ox, oy);
      let color;
      for (const dot of dots) {
        let x = dot.x + dot.dx * scatter,
          y = dot.y + dot.dy * scatter;
        if (strength) {
          const dx = x - pointer.x,
            dy = y - pointer.y;
          const force =
            Math.max(0, 1 - Math.hypot(dx, dy) / 22) ** 2 * 0.52 * strength;
          x += dx * force;
          y += dy * force;
        }
        if (color !== dot.color) {
          if (color) ctx.fill();
          color = dot.color;
          ctx.fillStyle = color;
          ctx.beginPath();
        }
        ctx.moveTo(x + dot.r, y);
        ctx.arc(x, y, dot.r, 0, Math.PI * 2);
      }
      ctx.fill();
      if (!assembled || strength !== target) queue();
    }
    function move(e) {
      if (!visible || !loaded || reduced.matches || e.pointerType === "touch")
        return;
      const rect = el.getBoundingClientRect();
      pointer = {
        active: true,
        x: (((e.clientX - rect.left) * el.width) / rect.width - ox) / scale,
        y: (((e.clientY - rect.top) * el.height) / rect.height - oy) / scale,
      };
      queue();
    }
    function leave() {
      if (pointer) pointer.active = false;
      queue();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        if (!img.src) img.src = portrait;
        resize();
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        pointer = null;
        strength = 0;
      }
    });
    img.onload = () => {
      loaded = true;
      resize();
    };
    observer.observe(section);
    const sizing = new ResizeObserver(resize);
    sizing.observe(el);
    reduced.addEventListener("change", queue);
    section.addEventListener("pointermove", move);
    section.addEventListener("pointerleave", leave);
    return () => {
      observer.disconnect();
      sizing.disconnect();
      cancelAnimationFrame(frame);
      img.onload = null;
      reduced.removeEventListener("change", queue);
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerleave", leave);
    };
  }, []);
  return <canvas ref={canvas} aria-hidden="true" />;
}
