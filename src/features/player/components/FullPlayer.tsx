import { useEffect, useState } from "react";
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
  const song = p.queue[p.index];
  const frac = p.duration ? p.time / p.duration : 0;
  const songDetails = (
    <div className="flex min-w-0 items-center gap-2">
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold leading-snug">
          {song?.title}
        </div>
        <div className="truncate text-sm text-smoke">
          {p.error ? p.error : p.loading ? "Loading…" : song?.artist}
        </div>
      </div>
      {song && <Heart song={song} />}
      {song && (
        <button
          aria-label="Add to playlist"
          onClick={() => openAdd(song)}
          className="grid size-9 shrink-0 place-items-center text-smoke hover:text-bone"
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

  return (
    <div
      className={`absolute inset-0 z-40 flex flex-col bg-ink px-5 pt-[env(safe-area-inset-top)] transition-all duration-300 ${open ? "translate-y-0" : "invisible translate-y-full"}`}
    >
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate">
        <button
          onClick={onClose}
          aria-label="Close player"
          className="grid size-10 place-items-center rounded-full text-ash transition-colors hover:bg-graphite hover:text-bone"
        >
          <ChevronDownIcon />
        </button>
        <div className="flex rounded-full border border-slate bg-graphite p-1 text-xs">
          {TABS.map((t, i) => (
            <button
              key={t}
              onClick={() => setTab(i)}
              aria-pressed={tab === i}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ash ${tab === i ? "bg-bone text-ink" : "text-smoke hover:text-bone"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="size-10" />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-6 py-6">
            <div
              className="w-full max-w-[400px]"
              style={{ width: "min(100%, 42dvh, 400px)" }}
            >
              <Cover
                src={song?.cover ?? null}
                className="aspect-square w-full rounded-2xl"
              />
            </div>
            <div className="w-full max-w-[400px]">{songDetails}</div>
          </div>
        )}
        {tab === 1 && <LyricsPanel />}
        {tab === 2 && (
          <div className="pb-4">
            <div className="px-2 pb-1 text-xs text-smoke">Now playing</div>
            {song && (
              <SongRow song={song} active onClick={() => {}} showTime={false} />
            )}
            <div className="px-2 pb-1 pt-3 text-xs text-smoke">Next up</div>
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

      <div className="shrink-0 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-3">
        {tab !== 0 && <div className="mb-1">{songDetails}</div>}
        <Seek value={frac} onSeek={p.seek} touch />
        <div className="flex justify-between font-display text-xs tabular-nums text-smoke">
          <span>{fmt(p.time)}</span>
          <span>{fmt(p.duration)}</span>
        </div>
        <div className="mt-2 flex items-center justify-between px-1">
          <ShuffleButton />
          <button
            onClick={p.prev}
            aria-label="Previous"
            className="p-1.5 text-bone"
          >
            <PrevIcon className="size-7" />
          </button>
          <SkipButton sec={-10} />
          <button
            onClick={p.toggle}
            aria-label={p.playing ? "Pause" : "Play"}
            className="grid size-16 place-items-center rounded-full bg-bone text-ink"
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
            className="p-1.5 text-bone"
          >
            <NextIcon className="size-7" />
          </button>
          <RepeatButton />
        </div>
      </div>
    </div>
  );
}
