import { useRef } from "react";
import { useSearch } from "@/features/player/store";
import type { View } from "@/types";
import { AvatarButton } from "@/features/profile/Account";
import Logo from "@/components/shared/Logo";
import ClearButton from "@/components/shared/ClearButton";
import { SearchIcon } from "@/components/shared/icons";

const tabs: [View, string][] = [
  ["home", "Home"],
  ["dig", "Search"],
  ["library", "Library"],
  ["echo", "Echo"],
];

type Props = { view: View; setView: (v: View) => void };

export default function TopBar({ view, setView }: Props) {
  const { query, setQuery, run } = useSearch();
  const input = useRef<HTMLInputElement>(null);
  const clear = () => {
    setQuery("");
    input.current?.focus();
  };
  return (
    <header className="relative z-10 grid h-full grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-slate/70 bg-ink px-5 min-[1200px]:px-8">
      <Logo />
      <nav
        aria-label="Main"
        className="mx-auto flex rounded-full border border-slate bg-graphite p-1 shadow-[inset_0_1px_0_0_rgb(138_138_138/0.22)]"
      >
        {tabs.map(([k, name]) => (
          <button
            key={k}
            onClick={() => setView(k)}
            aria-current={view === k ? "page" : undefined}
            className={`rounded-full px-5 py-1.5 text-sm font-medium tracking-wide transition-colors ${view === k ? "bg-bone font-bold text-ink" : "text-ash hover:text-bone"}`}
          >
            {name}
          </button>
        ))}
      </nav>
      <div className="flex min-w-0 items-center justify-self-end gap-3">
        <label className="flex w-36 items-center gap-2 rounded-full border border-slate bg-graphite px-3 py-2 text-smoke transition-colors focus-within:border-ash focus-within:text-bone min-[1200px]:w-64 min-[1200px]:px-4">
          <SearchIcon className="size-4" />
          <input
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                run();
                setView("dig");
              }
              if (e.key === "Escape") clear();
            }}
            placeholder="Search"
            className="w-full bg-transparent text-sm text-bone outline-none placeholder:text-smoke"
          />
          {query && <ClearButton onClick={clear} />}
        </label>
        <AvatarButton />
      </div>
    </header>
  );
}
