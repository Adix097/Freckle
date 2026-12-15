import Logo from "@/components/shared/Logo";
import { useState, type ComponentType, type ReactNode } from "react";
import type { View } from "@/types/index";
import { usePlayer } from "@/features/player/store";
import { AvatarButton } from "@/features/profile/Account";
import FullPlayer from "@/features/player/components/FullPlayer";
import Heart from "@/components/shared/Heart";
import { Cover } from "@/components/shared/SongRow";
import {
  EchoIcon,
  HomeIcon,
  LibraryIcon,
  PauseIcon,
  PlayIcon,
  SearchIcon,
} from "@/components/shared/icons";

const NAV: [View, string, ComponentType<{ className?: string }>][] = [
  ["home", "Home", HomeIcon],
  ["dig", "Search", SearchIcon],
  ["library", "Library", LibraryIcon],
  ["echo", "Echo", EchoIcon],
];

function Mini({ onOpen }: { onOpen: () => void }) {
  const song = usePlayer((s) => s.queue[s.index]);
  const playing = usePlayer((s) => s.playing);
  const loading = usePlayer((s) => s.loading);
  const toggle = usePlayer((s) => s.toggle);
  const frac = usePlayer((s) => (s.duration ? s.time / s.duration : 0));
  if (!song) return null;
  return (
    <div className="absolute inset-x-3 bottom-[5.25rem] z-20 flex items-center gap-2 rounded-2xl border border-slate bg-graphite p-2 pb-2.5">
      <button
        onClick={onOpen}
        aria-label={`Open player: ${song.title}`}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <Cover src={song.cover} className="size-11 shrink-0 rounded-xl" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{song.title}</span>
          <span className="block truncate text-xs text-smoke">
            {loading ? "Loading…" : song.artist}
          </span>
        </span>
      </button>
      <Heart song={song} />
      <button
        aria-label={playing ? "Pause" : "Play"}
        onClick={(e) => {
          e.stopPropagation();
          toggle();
        }}
        className="grid size-10 shrink-0 place-items-center rounded-full bg-bone text-ink transition-transform active:scale-95"
      >
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>
      <div className="absolute inset-x-3 bottom-0.5 h-0.5 rounded-full bg-slate">
        <div
          className="h-full rounded-full bg-bone"
          style={{ width: `${frac * 100}%` }}
        />
      </div>
    </div>
  );
}

type Props = { view: View; setView: (v: View) => void; children: ReactNode };

export default function MobileShell({ view, setView, children }: Props) {
  const [full, setFull] = useState(false);
  const hasSong = usePlayer((s) => s.queue.length > 0);
  return (
    <div className="scheme-dark app-backdrop relative flex h-dvh flex-col overflow-hidden font-sans text-bone">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate/70 px-5">
        <Logo />
        <AvatarButton />
      </header>
      <main
        key={view}
        className={`min-h-0 flex-1 overflow-y-auto px-5 pt-1 ${hasSong ? "pb-44" : "pb-28"} scrollbar-none`}
      >
        {children}
      </main>
      <Mini onOpen={() => setFull(true)} />
      <nav className="absolute inset-x-0 bottom-0 z-30 flex h-[calc(4.25rem+env(safe-area-inset-bottom))] items-start justify-around border-t border-slate/70 bg-ink pt-2 pb-[env(safe-area-inset-bottom)]">
        {NAV.map(([k, name, Icon]) => (
          <button
            key={k}
            aria-label={name}
            aria-current={view === k}
            onClick={() => setView(k)}
            className={`flex h-12 min-w-14 flex-col items-center justify-center gap-0.5 border-t-2 px-2 transition-colors ${view === k ? "border-serpent text-bone" : "border-transparent text-smoke"}`}
          >
            <Icon className="size-4" />
            <span className="text-[9px] font-bold uppercase tracking-[0.1em]">
              {name}
            </span>
          </button>
        ))}
      </nav>
      <FullPlayer open={full} onClose={() => setFull(false)} />
    </div>
  );
}
