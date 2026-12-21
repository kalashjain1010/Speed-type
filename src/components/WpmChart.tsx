import { useId, useLayoutEffect, useRef, useState } from "react";
import type { Sample } from "../lib/engine";

const PAD = { top: 16, right: 12, bottom: 28, left: 36 };

function niceMax(value: number) {
  const step = value <= 60 ? 20 : value <= 150 ? 30 : 50;
  return Math.max(step * 2, Math.ceil(value / step) * step);
}

const fmt = (n: number) => String(Math.round(n));

export function WpmChart({ samples }: { samples: Sample[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [width, setWidth] = useState(640);
  const figureRef = useRef<HTMLElement>(null);
  const titleId = useId();

  // draw in real pixels so labels keep their size on narrow screens
  useLayoutEffect(() => {
    const el = figureRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(280, Math.round(entry.contentRect.width)));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (samples.length === 0) return null;
  const W = width;
  const H = Math.round(Math.min(220, Math.max(160, W * 0.42)));

  const maxT = samples.at(-1)!.t;
  const maxY = niceMax(Math.max(...samples.map((s) => Math.max(s.wpm, s.raw))));
  const x = (t: number) => PAD.left + (maxT === 0 ? 0 : (t / maxT) * (W - PAD.left - PAD.right));
  const y = (v: number) => PAD.top + (1 - v / maxY) * (H - PAD.top - PAD.bottom);
  const path = (key: "wpm" | "raw") =>
    samples.map((s, i) => `${i === 0 ? "M" : "L"}${x(s.t).toFixed(1)},${y(s[key]).toFixed(1)}`).join(" ");

  const yTicks = [0, maxY / 2, maxY];
  const maxLabels = Math.max(4, Math.floor((W - PAD.left - PAD.right) / 48));
  const every = Math.ceil(samples.length / maxLabels);
  const xTicks = samples.filter((_, i) => i % every === 0 || i === samples.length - 1).map((s) => s.t);
  const active = hover === null ? null : samples[hover];

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    samples.forEach((s, i) => {
      if (Math.abs(x(s.t) - px) < Math.abs(x(samples[best]!.t) - px)) best = i;
    });
    setHover(best);
  };

  const summary = `Speed over ${fmt(maxT)} seconds: peak ${fmt(Math.max(...samples.map((s) => s.wpm)))} wpm, ${samples.reduce((a, s) => a + s.errors, 0)} errors.`;

  return (
    <figure className="chart" ref={figureRef}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-labelledby={titleId}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <title id={titleId}>{summary}</title>
        {yTicks.map((v) => (
          <g key={v}>
            <line className="chart__grid" x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} />
            <text className="chart__label" x={PAD.left - 8} y={y(v)} textAnchor="end" dominantBaseline="middle">
              {fmt(v)}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <text key={t} className="chart__label" x={x(t)} y={H - 8} textAnchor="middle">
            {Number.isInteger(t) ? t : t.toFixed(1)}
          </text>
        ))}
        <path className="chart__raw" d={path("raw")} />
        <path className="chart__wpm" d={path("wpm")} />
        {samples.map((s) =>
          s.errors > 0 ? (
            <g key={s.t} className="chart__error" transform={`translate(${x(s.t)}, ${y(s.raw)})`}>
              <path d="M-3.5,-3.5 L3.5,3.5 M3.5,-3.5 L-3.5,3.5" />
            </g>
          ) : null
        )}
        {active && (
          <g>
            <line className="chart__guide" x1={x(active.t)} x2={x(active.t)} y1={PAD.top} y2={H - PAD.bottom} />
            <circle className="chart__dot" cx={x(active.t)} cy={y(active.wpm)} r={4} />
          </g>
        )}
      </svg>
      {active && (
        <div className="chart__tip" style={{ left: `${(x(active.t) / W) * 100}%` }}>
          <strong>{Number.isInteger(active.t) ? active.t : active.t.toFixed(1)}s</strong>
          <span>{fmt(active.wpm)} wpm</span>
          <span>{fmt(active.raw)} raw</span>
          {active.errors > 0 && <span className="chart__tip-err">{active.errors} errors</span>}
        </div>
      )}
      <figcaption className="chart__legend">
        <span className="legend legend--wpm">wpm</span>
        <span className="legend legend--raw">raw</span>
        <span className="legend legend--err">errors</span>
      </figcaption>
    </figure>
  );
}
