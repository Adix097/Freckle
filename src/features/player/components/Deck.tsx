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
  const song = p.queue[p.index];
  const frac = p.duration ? p.time / p.duration : 0;
  const wide = useMedia("(min-width: 1024px)");
  const open = useUi((s) => (wide ? s.wide : s.narrow));
  const toggle = useUi((s) => s.toggle);

  return (
    <footer className="grid grid-cols-[1fr_1.5fr_1fr] items-center gap-5 border-t border-slate bg-ink px-6">
      <div className="flex min-w-0 items-center gap-3">
        <div className="relative size-14 shrink-0">
          <Cover
            src={song?.cover ?? null}
            className={`size-14 animate-[spin_8s_linear_infinite] rounded-full ${p.playing ? "" : "[animation-play-state:paused]"}`}
          />
          <span className="absolute inset-[42%] rounded-full bg-ink" />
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

      <div className="flex flex-col items-center gap-0.5">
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
            className="grid size-11 place-items-center rounded-full bg-bone text-ink hover:scale-105"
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

      <div className="flex items-center justify-end gap-3 text-ash">
        <VolumeIcon />
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={p.volume}
          onChange={(e) => p.setVolume(Number(e.target.value))}
          aria-label="Volume"
          className="w-24 accent-bone"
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
