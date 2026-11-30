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
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => e.key === "Enter" && onOpen()}
      className="absolute inset-x-3 bottom-19 z-20 flex items-center gap-3 rounded-2xl bg-graphite p-2 pb-2.5 shadow-lg"
    >
      <Cover src={song.cover} className="size-11 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{song.title}</div>
        <div className="truncate text-xs text-smoke">
          {loading ? "Loading…" : song.artist}
        </div>
      </div>
      <Heart song={song} />
      <button
        aria-label={playing ? "Pause" : "Play"}
        onClick={(e) => {
          e.stopPropagation();
          toggle();
        }}
        className="grid size-10 shrink-0 place-items-center rounded-full bg-bone text-ink"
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
    <div className="scheme-dark relative flex h-dvh flex-col overflow-hidden bg-ink font-sans text-bone">
      <header className="flex h-12 shrink-0 items-center justify-between px-4">
        <Logo />
        <AvatarButton />
      </header>
      <main
        key={view}
        className={`min-h-0 flex-1 overflow-y-auto px-4 ${hasSong ? "pb-40" : "pb-24"}`}
      >
        {children}
      </main>
      <Mini onOpen={() => setFull(true)} />
      <nav className="absolute inset-x-3 bottom-3 z-30 flex h-14 items-center justify-around rounded-full border border-slate bg-graphite/95 backdrop-blur">
        {NAV.map(([k, name, Icon]) => (
          <button
            key={k}
            aria-label={name}
            aria-current={view === k}
            onClick={() => setView(k)}
            className={`grid h-11 w-14 place-items-center rounded-full ${view === k ? "bg-bone text-ink" : "text-smoke"}`}
          >
            <Icon />
          </button>
        ))}
      </nav>
      <FullPlayer open={full} onClose={() => setFull(false)} />
    </div>
  );
}
