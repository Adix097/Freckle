import { usePlayer } from "@/features/player/store";
import {
  SkipBackIcon,
  SkipFwdIcon,
  SnakeRepeat,
  SnakeRepeatOne,
  SnakeShuffle,
} from "@/features/player/snakes";

const base = "relative grid size-10 shrink-0 place-items-center rounded-full";

export function ShuffleButton() {
  const on = usePlayer((s) => s.shuffle);
  const locked = usePlayer((s) => s.inRoom);
  const toggle = usePlayer((s) => s.toggleShuffle);
  return (
    <button
      onClick={toggle}
      disabled={locked}
      aria-label="Shuffle"
      aria-pressed={on}
      className={`${base} ${locked ? "text-slate" : on ? "text-bone" : "text-smoke hover:text-bone"}`}
    >
      <SnakeShuffle />
      {on && (
        <span className="absolute bottom-0.5 size-1 rounded-full bg-bone" />
      )}
    </button>
  );
}

export function RepeatButton() {
  const mode = usePlayer((s) => s.repeat);
  const locked = usePlayer((s) => s.inRoom);
  const cycle = usePlayer((s) => s.cycleRepeat);
  const on = mode !== "off";
  return (
    <button
      onClick={cycle}
      disabled={locked}
      aria-label={`Repeat: ${mode}`}
      aria-pressed={on}
      className={`${base} ${locked ? "text-slate" : on ? "text-bone" : "text-smoke hover:text-bone"}`}
    >
      {mode === "one" ? <SnakeRepeatOne /> : <SnakeRepeat />}
      {on && (
        <span className="absolute bottom-0.5 size-1 rounded-full bg-bone" />
      )}
    </button>
  );
}

export function SkipButton({ sec }: { sec: 10 | -10 }) {
  const seek = usePlayer((s) => s.seek);
  const go = () => {
    const { time, duration } = usePlayer.getState();
    if (!duration) return;
    seek(Math.min(1, Math.max(0, (time + sec) / duration)));
  };
  return (
    <button
      onClick={go}
      aria-label={sec > 0 ? "Forward 10 seconds" : "Back 10 seconds"}
      className="grid size-10 shrink-0 place-items-center rounded-full text-ash hover:text-bone"
    >
      {sec > 0 ? <SkipFwdIcon /> : <SkipBackIcon />}
    </button>
  );
}
