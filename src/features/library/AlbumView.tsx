import PinButton from "@/features/library/PinButton";
import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { Release, Song } from "@/types";
import { usePlayer } from "@/features/player/store";
import { playShuffled } from "@/features/player/shuffle";
import { SnakeShuffle } from "@/features/player/snakes";
import { goArtist } from "@/features/discovery/find";
import SongRow, { Cover } from "@/components/shared/SongRow";

type Props = { release: Release; onBack: () => void };

export default function AlbumView({ release, onBack }: Props) {
  const [songs, setSongs] = useState<Song[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const { queue, index, play } = usePlayer();
  const current = queue[index]?.id;

  useEffect(() => {
    let on = true;
    setSongs(null);
    setErr(null);
    invoke<Song[]>("album_tracks", {
      browseId: release.browseId,
      album: release.title,
      artist: release.artist,
      cover: release.cover,
    })
      .then(
        (s) =>
          on && setSongs(s.map((x) => ({ ...x, albumId: release.browseId }))),
      )
      .catch((e) => on && setErr(String(e)));
    return () => {
      on = false;
    };
  }, [release.browseId]);

  return (
    <div className="space-y-5 pt-5 min-[900px]:pt-7">
      <button
        onClick={onBack}
        className="micro-label transition-colors hover:text-bone"
      >
        ‹ Back
      </button>
      <div className="flex items-end gap-4 min-[900px]:gap-6">
        <Cover
          src={release.cover}
          className="size-28 shrink-0 rounded-2xl border border-slate min-[900px]:size-44"
        />
        <div className="min-w-0">
          <div className="micro-label">{release.kind}</div>
          <h1 className="font-display text-2xl font-bold tracking-tight min-[900px]:text-4xl">
            {release.title}
          </h1>
          <div className="text-sm text-smoke">
            {release.artist && (
              <button
                onClick={() => goArtist({ artist: release.artist })}
                className="hover:text-bone hover:underline"
              >
                {release.artist}
              </button>
            )}
            {songs ? ` · ${songs.length} songs` : ""}
          </div>
          {songs && songs.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                className="rounded-full bg-bone px-6 py-2.5 text-sm font-bold text-ink transition-transform hover:scale-[1.02]"
                onClick={() => play(songs[0], songs)}
              >
                Play
              </button>
              <button
                onClick={() => playShuffled(songs)}
                className="flex items-center gap-2 rounded-full border border-slate px-4 py-2 text-sm text-ash hover:text-bone"
              >
                <SnakeShuffle className="size-5" />
                Shuffle
              </button>
              <PinButton pin={{ kind: "album", ref: release.browseId, title: release.title, subtitle: release.artist, cover: release.cover }} />
            </div>
          )}
        </div>
      </div>
      {err && <p className="wrap-break-word text-smoke">{err}</p>}
      {!songs && !err && <p className="text-smoke">Loading…</p>}
      {songs?.length === 0 && (
        <p className="text-smoke">No playable tracks found.</p>
      )}
      {songs?.map((s) => (
        <SongRow
          key={s.id}
          song={s}
          actions
          active={s.id === current}
          onClick={() => play(s, songs)}
        />
      ))}
    </div>
  );
}
