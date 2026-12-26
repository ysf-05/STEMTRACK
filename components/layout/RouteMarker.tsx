'use client';
import { useEffect, useRef } from 'react';

// Each bend ends at a real point on the illustration. Measure once per move,
// then interpolate distance along the SVG, including backwards and skipped stops.
export function RouteMarker({
  segments,
  step,
  small = false,
}: {
  segments: string[];
  step: number;
  small?: boolean;
}) {
  const root = useRef<SVGGElement>(null);
  const distance = useRef(0);
  useEffect(() => {
    const group = root.current!;
    const parts = Array.from(
      group.querySelectorAll<SVGPathElement>('[data-leg]'),
    );
    const lengths = parts.map((p) => p.getTotalLength());
    const dest = lengths.slice(0, step).reduce((a, b) => a + b, 0);
    const pin = group.querySelector<SVGGElement>('[data-marker]')!;
    const from = distance.current;
    const start = performance.now();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    function draw(now: number) {
      const t =
        reduced.matches || dest === from
          ? 1
          : Math.min(1, Math.max(0, (now - start) / 920));
      distance.current = from + (dest - from) * (1 - (1 - t) ** 3);
      let inside = distance.current,
        moved = false;
      parts.forEach((path, i) => {
        const length = lengths[i];
        path.style.strokeDashoffset = String(
          1 - Math.max(0, Math.min(1, inside / length)),
        );
        if (!moved && (inside <= length || i === parts.length - 1)) {
          const { x, y } = path.getPointAtLength(Math.max(0, inside));
          pin.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
          moved = true;
        }
        inside -= length;
      });
      if (t < 1) frame = requestAnimationFrame(draw);
    }
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [step, segments]);
  return (
    <g ref={root} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {segments.map((d) => (
        <path
          key={d}
          d={d}
          data-leg=""
          pathLength="1"
          stroke="currentColor"
          strokeDasharray="1"
          strokeDashoffset="1"
          strokeWidth={small ? 2.3 : 3.5}
        />
      ))}
      <g
        data-marker=""
        transform={small ? 'translate(23 162)' : 'translate(249 785)'}
      >
        <circle
          r={small ? 11 : 18}
          fill="currentColor"
          fillOpacity=".18"
          stroke="currentColor"
          strokeOpacity=".55"
          strokeWidth="1"
        />
        <circle
          r={small ? 6 : 10}
          fill="#113a2b"
          stroke="#fffce6"
          strokeWidth="2"
        />
        <circle r={small ? 3.5 : 6} fill="#d4ff93" stroke="none" />
      </g>
    </g>
  );
}
