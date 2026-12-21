'use client';
import { useEffect, useRef } from 'react';

// Render at device resolution without putting thousands of points in the HTML.
export function WaveField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = ref.current;
    const ctx = node?.getContext('2d');
    if (!node || !ctx) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0,
      shift = 0,
      target = 0;
    function draw() {
      if (!ctx || !node) return;
      const w = node.width,
        h = node.height;
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.scale(w / 600, h / 270);
      ctx.globalCompositeOperation = 'lighter';
      const paint = ctx.createLinearGradient(0, 0, 600, 0);
      paint.addColorStop(0, '#20a98a35');
      paint.addColorStop(0.35, '#43daab');
      paint.addColorStop(0.72, '#cef764');
      paint.addColorStop(1, '#5ea87880');
      ctx.strokeStyle = paint;
      for (let j = 0; j <= 64; j++) {
        const t = j / 64;
        ctx.beginPath();
        for (let x = 0; x <= 600; x += 2) {
          const u = x / 600;
          const env = Math.exp(-((u - 0.56) ** 2) * 6);
          const y =
            132 +
            (t - 0.5) * 70 +
            env *
              (70 * Math.sin(8.2 * u - 4 * t + shift) +
                29 * Math.cos(14 * u + 3 * t + shift * 0.5));
          ctx.lineTo(x, y);
        }
        ctx.globalAlpha = 0.26 + 0.45 * (1 - t);
        ctx.lineWidth = j % 8 === 0 ? 1.16 : 0.64;
        ctx.stroke();
      }
      ctx.restore();
    }
    function step() {
      shift += (target - shift) * 0.105;
      draw();
      frame =
        Math.abs(target - shift) > 0.003 ? requestAnimationFrame(step) : 0;
    }
    function move(e: PointerEvent) {
      if (still.matches || e.pointerType === 'touch') return;
      target =
        e.type === 'pointerleave'
          ? 0
          : (2 * (e.clientX - node!.getBoundingClientRect().left)) /
              node!.clientWidth -
            1;
      if (!frame) step();
    }
    const observer = new ResizeObserver(() => {
      const scale = Math.min(devicePixelRatio, 2);
      node.width = node.clientWidth * scale;
      node.height = node.clientHeight * scale;
      draw();
    });
    observer.observe(node);
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerleave', move);
    if (!still.matches) {
      shift = 1.35;
      step();
    }
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerleave', move);
    };
  }, []);
  return <canvas aria-hidden="true" ref={ref} />;
}
