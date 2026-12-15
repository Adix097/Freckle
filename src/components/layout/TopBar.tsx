import { useRef } from "react";
import { useSearch } from "@/features/player/store";
import type { View } from "@/types";
import { AvatarButton } from "@/features/profile/Account";
import Logo from "@/components/shared/Logo";
import ClearButton from "@/components/shared/ClearButton";
import { SearchIcon } from "@/components/shared/icons";

type Props = { setView: (view: View) => void };

export default function TopBar({ setView }: Props) {
  const { query, setQuery, run } = useSearch();
  const input = useRef<HTMLInputElement>(null);
  const clear = () => {
    setQuery("");
    input.current?.focus();
  };
  return (
    <header className="relative z-10 grid h-full grid-cols-[184px_1fr_220px] items-center gap-4 border-b border-[#334334]/70 bg-[#080b09]/90 px-5 backdrop-blur-xl">
      <div className="flex items-center">
        <Logo />
      </div>
      <div className="flex min-w-0 items-center justify-self-end gap-3">
        <label className="flex w-36 items-center gap-2 rounded-full border border-slate bg-graphite/80 px-3 py-2 text-smoke transition-colors focus-within:border-serpent-dim focus-within:text-serpent min-[1200px]:w-64 min-[1200px]:px-4">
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
