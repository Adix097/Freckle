import { useState } from "react";
import { usePlayer } from "@/features/player/store";
import LyricsPanel from "@/features/player/components/LyricsPanel";
import SongRow from "@/components/shared/SongRow";
import { Label } from "@/components/shared/ui";

export default function SidePanel({ docked = false }: { docked?: boolean }) {
  const { queue, index, jump } = usePlayer();
  const [tab, setTab] = useState<"queue" | "lyrics">("queue");
  const now = queue[index];
  const upNext = queue.slice(index + 1);

  return (
    <aside
      className={`flex h-full min-h-0 flex-col border-slate bg-graphite ${
        docked
          ? "rounded-none border-y-0 border-r-0 border-l p-4"
          : "rounded-3xl border p-3"
      }`}
    >
      <div className="mb-4 flex shrink-0 rounded-full border border-slate bg-ink p-1">
        {(["queue", "lyrics"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            aria-pressed={tab === t}
            className={`flex-1 rounded-full py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] transition-colors ${tab === t ? "bg-bone text-ink" : "text-smoke hover:text-bone"}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-none">
        {tab === "lyrics" ? (
          <LyricsPanel />
        ) : !now ? (
          <p className="p-3 text-sm text-smoke">
            The queue is empty. Play a song to fill it.
          </p>
        ) : (
          <>
            <div className="px-2 pb-1">
              <Label>Now playing</Label>
            </div>
            <SongRow song={now} active onClick={() => {}} showTime={false} />
            <div className="px-2 pb-1 pt-4">
              <Label>Up next</Label>
            </div>
            {upNext.length === 0 && (
              <p className="px-2 text-sm text-smoke">
                Nothing after this song.
              </p>
            )}
            {upNext.map((s, k) => (
              <div
                key={`${s.id}-${index + 1 + k}`}
                className="flex items-center"
              >
                <span className="w-7 shrink-0 text-center font-display text-xs text-smoke">
                  {String(k + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <SongRow
                    song={s}
                    onClick={() => jump(index + 1 + k)}
                    showTime={false}
                  />
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </aside>
  );
}
