import { usePlayer } from "../store";
import { RepeatIcon, ShuffleIcon } from "./icons";

const base = "relative grid size-10 shrink-0 place-items-center rounded-full";

export function ShuffleButton() {
  const on = usePlayer((s) => s.shuffle);
  const toggle = usePlayer((s) => s.toggleShuffle);
  return (
    <button
      onClick={toggle}
      aria-label="Shuffle"
      aria-pressed={on}
      className={`${base} ${on ? "text-bone" : "text-smoke hover:text-bone"}`}
    >
      <ShuffleIcon />
      {on && (
        <span className="absolute bottom-0.5 size-1 rounded-full bg-bone" />
      )}
    </button>
  );
}

export function RepeatButton() {
  const mode = usePlayer((s) => s.repeat);
  const cycle = usePlayer((s) => s.cycleRepeat);
  const on = mode !== "off";
  return (
    <button
      onClick={cycle}
      aria-label={`Repeat: ${mode}`}
      aria-pressed={on}
      className={`${base} ${on ? "text-bone" : "text-smoke hover:text-bone"}`}
    >
      <RepeatIcon />
      {mode === "one" && (
        <span className="absolute right-2 top-1.5 text-[9px] font-bold leading-none">
          1
        </span>
      )}
      {on && (
        <span className="absolute bottom-0.5 size-1 rounded-full bg-bone" />
      )}
    </button>
  );
}
