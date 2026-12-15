import { useEffect, useRef, useState } from "react";
import { usePlayer } from "@/features/player/store";
import { useLibrary } from "@/features/library/library";
import { fmt } from "@/lib/format";
import Seek from "@/features/player/components/Seek";
import Heart from "@/components/shared/Heart";
import LyricsPanel from "@/features/player/components/LyricsPanel";
import SongRow, { Cover } from "@/components/shared/SongRow";
import {
  RepeatButton,
  ShuffleButton,
  SkipButton,
} from "@/features/player/components/Modes";
import {
  ChevronDownIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  PrevIcon,
} from "@/components/shared/icons";

const TABS = ["Player", "Lyrics", "Queue"];

export default function FullPlayer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const p = usePlayer();
  const openAdd = useLibrary((s) => s.openAdd);
  const [tab, setTab] = useState(0);
  const [dragRotation, setDragRotation] = useState<number | null>(null);
  const vinylRef = useRef<HTMLDivElement>(null);
  const song = p.queue[p.index];
  const frac = p.duration ? p.time / p.duration : 0;
  const songDetails = (
    <div className="flex min-w-0 items-center gap-3">
      <div className="min-w-0 flex-1">
        <div className="truncate text-lg font-semibold leading-snug">
          {song?.title}
        </div>
        <div className="truncate text-sm text-ash">
          {p.error ? p.error : p.loading ? "Loading…" : song?.artist}
        </div>
      </div>
      {song && <Heart song={song} />}
      {song && (
        <button
          aria-label="Add to playlist"
          onClick={() => openAdd(song)}
          className="grid size-10 shrink-0 place-items-center rounded-full border border-slate text-smoke transition-colors hover:bg-graphite hover:text-bone"
        >
          <PlusIcon />
        </button>
      )}
    </div>
  );

  useEffect(() => {
    if (!open) return;
    history.pushState({ fp: 1 }, "");
    const h = () => onClose();
    window.addEventListener("popstate", h);
    return () => {
      window.removeEventListener("popstate", h);
      if (history.state?.fp) history.back();
    };
  }, [open]);

  useEffect(() => {
    if (open && !song) onClose();
  }, [open, song]);

  const pointerAngle = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = vinylRef.current!.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
  };

  return (
    <div
      className={`absolute inset-0 z-40 flex flex-col bg-ink px-5 pt-[env(safe-area-inset-top)] transition-all duration-300 ${open ? "translate-y-0" : "invisible translate-y-full"}`}
    >
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate/70">
        <button
          onClick={onClose}
          aria-label="Minimize player"
          className="grid size-10 place-items-center rounded-full border border-slate text-ash transition-colors hover:bg-graphite hover:text-bone"
        >
          <ChevronDownIcon />
        </button>
        <div
          role="group"
          aria-label="Player sections"
          className="flex h-full items-center gap-5"
        >
          {TABS.map((t, i) => (
            <button
              key={t}
              onClick={() => setTab(i)}
              aria-pressed={tab === i}
              className={`h-full border-b-2 pt-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ash ${tab === i ? "border-bone text-bone" : "border-transparent text-smoke hover:text-bone"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <span className="micro-label w-10 text-right">A-side</span>
      </div>

      <div
        className={`flex min-h-0 flex-1 flex-col items-center overflow-y-auto py-5 ${tab === 0 ? "justify-center" : "justify-start"}`}
      >
        {tab === 0 && (
          <div className="flex w-full max-w-[400px] flex-col items-center gap-6">
            <div
              ref={vinylRef}
              className={`vinyl-surface relative grid aspect-square w-[min(78vw,38dvh,360px)] shrink-0 cursor-grab touch-none place-items-center rounded-full p-[10%] active:cursor-grabbing ${p.playing && dragRotation === null ? "animate-[spin_24s_linear_infinite]" : ""}`}
              style={
                dragRotation === null
                  ? { animationPlayState: p.playing ? "running" : "paused" }
                  : { transform: `rotate(${dragRotation}deg)` }
              }
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                vinylRef.current?.setAttribute(
                  "data-drag-start",
                  String(pointerAngle(e)),
                );
                setDragRotation(0);
              }}
              onPointerMove={(e) => {
                if (dragRotation === null) return;
                const start = Number(vinylRef.current?.getAttribute("data-drag-start") ?? 0);
                setDragRotation(((pointerAngle(e) - start + 540) % 360) - 180);
              }}
              onPointerUp={(e) => {
                e.currentTarget.releasePointerCapture(e.pointerId);
                setDragRotation(null);
              }}
              onPointerCancel={() => setDragRotation(null)}
            >
              <Cover
                src={song?.cover ?? null}
                className="aspect-square w-full rounded-full border border-white/15"
              />
              <span className="absolute size-2 rounded-full border border-black/50 bg-bone/80" />
            </div>
            <div className="w-full">{songDetails}</div>
          </div>
        )}
        {tab === 1 && (
          <div className="w-full max-w-[520px]">
            <LyricsPanel />
          </div>
        )}
        {tab === 2 && (
          <div className="w-full max-w-[520px]">
            <div className="mb-3 font-display text-sm font-semibold uppercase tracking-[0.12em] text-smoke">
              Now playing
            </div>
            {song && (
              <SongRow song={song} active onClick={() => {}} showTime={false} />
            )}
            <div className="mb-3 mt-7 font-display text-sm font-semibold uppercase tracking-[0.12em] text-smoke">
              Next in the coil
            </div>
            {p.queue.map((s, i) =>
              i > p.index ? (
                <SongRow
                  key={`${s.id}-${i}`}
                  song={s}
                  onClick={() => p.jump(i)}
                  showTime={false}
                />
              ) : null,
            )}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-slate/70 bg-ink/75 pt-3 pb-[calc(1.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto w-full max-w-[520px]">
          {tab !== 0 && <div className="mb-2">{songDetails}</div>}
          <Seek value={frac} onSeek={p.seek} touch />
          <div className="flex justify-between font-display text-xs tabular-nums text-smoke">
            <span>{fmt(p.time)}</span>
            <span>{fmt(p.duration)}</span>
          </div>
          <div className="mt-3 flex items-center justify-between px-1">
            <ShuffleButton />
            <button
              onClick={p.prev}
              aria-label="Previous"
              className="grid size-10 place-items-center text-ash transition-colors hover:text-bone"
            >
              <PrevIcon className="size-6" />
            </button>
            <SkipButton sec={-10} />
            <button
              onClick={p.toggle}
              aria-label={p.playing ? "Pause" : "Play"}
              className="grid size-[68px] place-items-center rounded-full bg-bone text-ink transition-transform active:scale-95"
            >
              {p.playing ? (
                <PauseIcon className="size-7" />
              ) : (
                <PlayIcon className="size-7" />
              )}
            </button>
            <SkipButton sec={10} />
            <button
              onClick={p.next}
              aria-label="Next"
              className="grid size-10 place-items-center text-ash transition-colors hover:text-bone"
            >
              <NextIcon className="size-6" />
            </button>
            <RepeatButton />
          </div>
        </div>
      </div>
    </div>
  );
}
