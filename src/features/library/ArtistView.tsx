import PinButton from "@/features/library/PinButton";
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { ArtistPageData, Song } from "@/types";
import { usePlayer } from "@/features/player/store";
import { playShuffled } from "@/features/player/shuffle";
import { SnakeShuffle } from "@/features/player/snakes";
import { useNav } from "@/lib/nav";
import SongRow, { Cover } from "@/components/shared/SongRow";
import ReleaseCard from "@/features/library/ReleaseCard";

export default function ArtistView({
  id,
  onBack,
}: {
  id: string;
  onBack: () => void;
}) {
  const [data, setData] = useState<ArtistPageData | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [all, setAll] = useState<Song[] | null>(null);
  const [loadingAll, setLoadingAll] = useState(false);
  const { queue, index, play } = usePlayer();
  const openAlbum = useNav((s) => s.openAlbum);
  const current = queue[index]?.id;

  useEffect(() => {
    let on = true;
    setData(null);
    setErr(null);
    setAll(null);
    invoke<ArtistPageData>("artist_page", { browseId: id })
      .then(
        (d) =>
          on &&
          setData({
            ...d,
            songs: d.songs.map((s) => ({ ...s, artistId: id })),
          }),
      )
      .catch((e) => on && setErr(String(e)));
    return () => {
      on = false;
    };
  }, [id]);

  const songs = all ?? data?.songs ?? [];

  const showAll = async () => {
    if (!data?.moreSongs) return;
    setLoadingAll(true);
    try {
      const list = await invoke<Song[]>("playlist_songs", {
        browseId: data.moreSongs,
      });
      if (list.length)
        setAll(list.map((s) => ({ ...s, artistId: s.artistId ?? id })));
    } catch (e) {
      setErr(String(e));
    }
    setLoadingAll(false);
  };

  const outline =
    "rounded-full border border-slate px-4 py-2 text-sm text-ash hover:text-bone";

  return (
    <div className="space-y-5 pt-5 min-[900px]:pt-7">
      <button
        onClick={onBack}
        className="micro-label transition-colors hover:text-bone"
      >
        ‹ Back
      </button>
      {err && <p className="mb-3 wrap-break-word text-smoke">{err}</p>}
      {!data && !err && <p className="text-smoke">Loading…</p>}
      {data && (
        <>
          <div className="flex items-end gap-4 min-[900px]:gap-6">
            <Cover
              src={data.cover}
              className="size-28 shrink-0 rounded-full border border-slate min-[900px]:size-44"
            />
            <div className="min-w-0">
              <div className="micro-label">Artist</div>
              <h1 className="font-display text-2xl font-bold tracking-tight min-[900px]:text-4xl">
                {data.name}
              </h1>
              {songs.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    className="rounded-full bg-bone px-6 py-2.5 text-sm font-bold text-ink transition-transform hover:scale-[1.02]"
                    onClick={() => play(songs[0], songs)}
                  >
                    Play
                  </button>
                  <button
                    onClick={() => playShuffled(songs)}
                    className={`${outline} flex items-center gap-2`}
                  >
                    <SnakeShuffle className="size-5" />
                    Shuffle
                  </button>
                  <PinButton pin={{ kind: "artist", ref: id, title: data.name, subtitle: null, cover: data.cover }} />
                </div>
              )}
            </div>
          </div>

          {songs.length > 0 && (
            <>
              <h2 className="mb-2 font-display text-lg font-semibold tracking-tight">
                Songs
              </h2>
              {songs.map((s) => (
                <SongRow
                  key={s.id}
                  song={s}
                  actions
                  showTime={false}
                  active={s.id === current}
                  onClick={() => play(s, songs)}
                />
              ))}
              {data.moreSongs && !all && (
                <button
                  disabled={loadingAll}
                  onClick={showAll}
                  className={`${outline} mt-2 disabled:opacity-50`}
                >
                  {loadingAll ? "Loading…" : "Show all songs"}
                </button>
              )}
            </>
          )}

          {data.albums.length > 0 && (
            <>
              <h2 className="mb-3 mt-8 font-display text-lg font-semibold tracking-tight">
                Albums
              </h2>
              <div className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
                {data.albums.map((r) => (
                  <ReleaseCard key={r.browseId} r={r} onOpen={openAlbum} />
                ))}
              </div>
            </>
          )}

          {data.singles.length > 0 && (
            <>
              <h2 className="mb-3 mt-8 font-display text-lg font-semibold tracking-tight">
                Singles & EPs
              </h2>
              <div className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
                {data.singles.map((r) => (
                  <ReleaseCard key={r.browseId} r={r} onOpen={openAlbum} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
