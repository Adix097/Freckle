import { useEffect, useMemo, useRef, useState } from "react";

type Props = { value: number; onSeek: (frac: number) => void; touch?: boolean };

const H = 24;
const MID = 12;
const AMP = 3;
const K = (Math.PI * 2) / 40;
const RX = 6.2;
const RY = 3.7;
const yAt = (x: number) => MID + AMP * Math.sin(x * K);
const HEAD = `M${-RX} 0a${RX} ${RY} 0 1 0 ${2 * RX} 0a${RX} ${RY} 0 1 0 ${-2 * RX} 0zM${RX * 0.3 - 0.9} ${-RY * 0.3}a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0 -1.8 0z`;

function body(to: number) {
  let d = `M0 ${yAt(0).toFixed(2)}`;
  for (let x = 2; x < to; x += 2) d += `L${x} ${yAt(x).toFixed(2)}`;
  return d + `L${to.toFixed(1)} ${yAt(to).toFixed(2)}`;
}

export default function Seek({ value, onSeek, touch = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(300);
  const [drag, setDrag] = useState<number | null>(null);
  const dragging = drag !== null;
  const shown = drag ?? value;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setW(Math.max(40, el.clientWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const track = useMemo(() => body(w), [w]);
  const x = Math.min(w - RX - 1, Math.max(RX + 1, shown * w));
  const angle = (Math.atan(AMP * K * Math.cos(x * K)) * 180) / Math.PI;
  const sw = touch ? 3.5 : 3;

  const frac = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  };

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(shown * 100)}
      className={`group relative flex flex-1 cursor-pointer touch-none items-center ${touch ? "h-9" : "h-6"}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag(frac(e));
      }}
      onPointerMove={(e) => dragging && setDrag(frac(e))}
      onPointerUp={(e) => {
        onSeek(frac(e));
        setDrag(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") onSeek(Math.min(1, value + 0.03));
        if (e.key === "ArrowLeft") onSeek(Math.max(0, value - 0.03));
      }}
    >
      <svg
        width={w}
        height={H}
        className="pointer-events-none overflow-visible"
        aria-hidden
      >
        <path
          d={track}
          fill="none"
          strokeWidth={sw}
          strokeLinecap="round"
          className="stroke-slate"
        />
        <path
          d={body(x)}
          fill="none"
          strokeWidth={sw}
          strokeLinecap="round"
          className={
            dragging || touch
              ? "stroke-bone"
              : "stroke-ash group-hover:stroke-bone"
          }
        />
        <path
          d={HEAD}
          fillRule="evenodd"
          className="fill-bone"
          transform={`translate(${x} ${yAt(x)}) rotate(${angle})`}
        />
      </svg>
    </div>
  );
}
