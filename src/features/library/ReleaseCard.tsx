import type { Release } from "@/types";
import { Cover } from "@/components/shared/SongRow";

export default function ReleaseCard({
  r,
  onOpen,
  className = "",
}: {
  r: Release;
  onOpen: (r: Release) => void;
  className?: string;
}) {
  return (
    <button
      onClick={() => onOpen(r)}
      className={`group rounded-2xl border border-slate bg-graphite p-2 text-left transition-colors hover:bg-slate ${className}`}
    >
      <Cover
        src={r.cover}
        className="aspect-square w-full rounded-xl border border-slate"
      />
      <div className="mt-2 truncate text-sm font-semibold">{r.title}</div>
      <div className="truncate text-xs text-smoke">
        {r.artist ? `${r.artist} · ${r.kind}` : r.kind}
      </div>
    </button>
  );
}
