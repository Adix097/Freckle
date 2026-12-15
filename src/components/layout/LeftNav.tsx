import type { ComponentType } from "react";
import type { View } from "@/types";
import {
  EchoIcon,
  HomeIcon,
  LibraryIcon,
  SearchIcon,
} from "@/components/shared/icons";

const items: [View, string, ComponentType<{ className?: string }>][] = [
  ["home", "Home", HomeIcon],
  ["dig", "Search", SearchIcon],
  ["library", "Library", LibraryIcon],
  ["echo", "Echo", EchoIcon],
];

export default function LeftNav({
  view,
  setView,
}: {
  view: View;
  setView: (view: View) => void;
}) {
  return (
    <aside className="flex h-full flex-col border-r border-slate/70 px-3 py-5">
      <p className="micro-label mb-3 px-3">Browse</p>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {items.map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setView(key)}
            aria-current={view === key ? "page" : undefined}
            className={`flex h-11 items-center gap-3 rounded-md px-3 text-sm font-medium ${
              view === key
                ? "snake-active bg-serpent-dark/70 text-serpent"
                : "text-smoke transition-colors hover:bg-slate/40 hover:text-bone"
            }`}
          >
            <Icon className="size-5" />
            {label}
          </button>
        ))}
      </nav>
    </aside>
  );
}
