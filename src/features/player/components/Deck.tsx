import { useRef, useState } from "react";
import { usePlayer } from "@/features/player/store";
import { useUi } from "@/lib/ui";
import { useMedia } from "@/hooks/useMedia";
import { fmt } from "@/lib/format";
import Seek from "@/features/player/components/Seek";
import Heart from "@/components/shared/Heart";
import { Cover } from "@/components/shared/SongRow";
import { Label } from "@/components/shared/ui";
import {
  RepeatButton,
  ShuffleButton,
  SkipButton,
} from "@/features/player/components/Modes";
import {
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  QueueIcon,
  VolumeIcon,
} from "@/components/shared/icons";

export default function Deck() {
  const p = usePlayer();
  const vinylRef = useRef<HTMLDivElement>(null);
  const [dragRotation, setDragRotation] = useState<number | null>(null);
  const song = p.queue[p.index];
  const frac = p.duration ? p.time / p.duration : 0;
  const wide = useMedia("(min-width: 1024px)");
  const open = useUi((s) => (wide ? s.wide : s.narrow));
  const toggle = useUi((s) => s.toggle);
  const pointerAngle = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = vinylRef.current!.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
  };
  const angleDelta = (next: number, start: number) =>
    ((next - start + 540) % 360) - 180;

  return (
    <footer className="grid h-full grid-cols-[minmax(0,1fr)_minmax(280px,1.5fr)_minmax(0,1fr)] items-center gap-5 border-t border-[#334334]/80 bg-[#080b09]/95 px-5 shadow-[0_-8px_32px_rgb(0_0_0/0.18)] min-[1200px]:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <div
          ref={vinylRef}
          className="relative grid size-14 shrink-0 touch-none cursor-grab place-items-center rounded-full border border-slate p-1 active:cursor-grabbing"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.setAttribute(
              "data-drag-start",
              String(pointerAngle(e)),
            );
            setDragRotation(0);
          }}
          onPointerMove={(e) => {
            if (dragRotation === null) return;
            const start = Number(e.currentTarget.getAttribute("data-drag-start") ?? 0);
            setDragRotation(angleDelta(pointerAngle(e), start));
          }}
          onPointerUp={(e) => {
            e.currentTarget.releasePointerCapture(e.pointerId);
            setDragRotation(null);
          }}
          onPointerCancel={() => setDragRotation(null)}
          style={
            dragRotation !== null
              ? { transform: `rotate(${dragRotation}deg)` }
              : undefined
          }
        >
          <Cover
            src={song?.cover ?? null}
            className={`size-full animate-[spin_8s_linear_infinite] rounded-full ${p.playing ? "" : "[animation-play-state:paused]"}`}
          />
          <span className="absolute inset-[43%] rounded-full border border-slate bg-ink" />
        </div>
        <div className="min-w-0">
          {p.inRoom && <Label className="text-ash">Echo</Label>}
          <div className="truncate text-sm font-medium">
            {song?.title ?? "Nothing playing"}
          </div>
          <div className="truncate text-xs text-smoke">
            {p.error
              ? p.error
              : p.loading
                ? "Loading…"
                : (song?.artist ?? "Search for a song to start")}
          </div>
        </div>
        {song && <Heart song={song} />}
      </div>

      <div className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-0.5">
        <div className="flex items-center gap-3">
          <ShuffleButton />
          <button
            onClick={p.prev}
            aria-label="Previous"
            className="p-2 text-ash hover:text-bone"
          >
            <PrevIcon />
          </button>
          <SkipButton sec={-10} />
          <button
            onClick={p.toggle}
            aria-label={p.playing ? "Pause" : "Play"}
            className="grid size-11 place-items-center rounded-full bg-serpent text-ink shadow-[0_0_22px_rgb(182_237_135/0.18)] transition-transform hover:scale-105"
          >
            {p.playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <SkipButton sec={10} />
          <button
            onClick={p.next}
            aria-label="Next"
            className="p-2 text-ash hover:text-bone"
          >
            <NextIcon />
          </button>
          <RepeatButton />
        </div>
        <div className="flex w-full items-center gap-2 text-[11px] text-smoke">
          <span className="w-9 text-right font-display">{fmt(p.time)}</span>
          <Seek value={frac} onSeek={p.seek} />
          <span className="w-9 font-display">{fmt(p.duration)}</span>
        </div>
      </div>

      <div className="flex min-w-0 items-center justify-end gap-2 text-ash min-[1200px]:gap-3">
        <VolumeIcon className="hidden size-5 min-[1100px]:block" />
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={p.volume}
          onChange={(e) => p.setVolume(Number(e.target.value))}
          aria-label="Volume"
          className="hidden w-20 accent-bone min-[1100px]:block min-[1280px]:w-24"
        />
        <button
          onClick={() => toggle(wide)}
          aria-label={open ? "Hide queue panel" : "Show queue panel"}
          aria-pressed={open}
          className={`grid size-9 place-items-center rounded-full ${open ? "bg-slate text-bone" : "text-smoke hover:text-bone"}`}
        >
          <QueueIcon />
        </button>
      </div>
    </footer>
  );
}
