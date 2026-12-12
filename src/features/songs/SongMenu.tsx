import { useEffect } from "react";
import { useSongMenu } from "@/lib/songMenu";
import { usePlayer } from "@/features/player/store";
import { useLibrary } from "@/features/library/library";
import { useDiscovery } from "@/features/discovery/discovery";
import { goAlbum, goArtist } from "@/features/discovery/find";
import { useMobile } from "@/hooks/useMobile";
import { Cover } from "@/components/shared/SongRow";

const note = (m: string) => {
  useLibrary.setState({ toast: m });
  window.setTimeout(() => useLibrary.setState({ toast: null }), 1800);
};

type Item = { label: string; run: () => void };

export default function SongMenuHost() {
  const { song, anchor, ctx, close } = useSongMenu();
  const mobile = useMobile();

  useEffect(() => {
    if (!song) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", close);
    };
  }, [song, close]);

  if (!song) return null;

  const items: Item[] = [
    {
      label: "Play next",
      run: () => {
        usePlayer.getState().playNext(song);
        note("Playing next");
      },
    },
    {
      label: "Add to queue",
      run: () => {
        const st = usePlayer.getState();
        if (st.queue.slice(st.index).some((x) => x.id === song.id)) {
          note("Already in the queue");
          return;
        }
        st.addToQueue(song);
        note("Added to queue");
      },
    },
    {
      label: "Add to playlist",
      run: () => useLibrary.getState().openAdd(song),
    },
  ];
  if (song.album || song.albumId)
    items.push({ label: "Go to album", run: () => void goAlbum(song) });
  items.push({ label: "Go to artist", run: () => void goArtist(song) });
  if (ctx?.kind === "recent")
    items.push({
      label: "Remove from recently played",
      run: () => useDiscovery.getState().removeRecent(song.id),
    });
  if (ctx?.kind === "playlist")
    items.push({
      label: "Remove from this playlist",
      run: () => useLibrary.getState().removeFrom(ctx.id, song.id),
    });

  const list = items.map((it) => (
    <button
      key={it.label}
      role="menuitem"
      onClick={() => {
        close();
        it.run();
      }}
      className={
        mobile
          ? "w-full px-6 py-3.5 text-left text-[15px] hover:bg-slate"
          : "w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate"
      }
    >
      {it.label}
    </button>
  ));

  if (mobile) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-end bg-ink/80"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div
          role="menu"
          className="w-full rounded-t-3xl border border-b-0 border-slate bg-graphite pb-4"
        >
          <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-slate" />
          <div className="flex items-center gap-3 px-6 py-4">
            <Cover src={song.cover} className="size-12 shrink-0 rounded-lg" />
            <div className="min-w-0">
              <div className="truncate font-medium">{song.title}</div>
              <div className="truncate text-sm text-smoke">{song.artist}</div>
            </div>
          </div>
          <div className="border-t border-slate">{list}</div>
        </div>
      </div>
    );
  }

  const W = 232;
  const h = items.length * 36 + 12;
  const a = anchor!;
  const left = Math.max(8, Math.min(a.right - W, window.innerWidth - W - 8));
  const top =
    a.bottom + 6 + h < window.innerHeight - 8
      ? a.bottom + 6
      : Math.max(8, a.top - h - 6);

  return (
    <div className="fixed inset-0 z-50" onClick={close}>
      <div
        role="menu"
        style={{ left, top, width: W }}
        className="absolute rounded-2xl border border-slate bg-graphite p-1.5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {list}
      </div>
    </div>
  );
}
