import { useEffect, useRef, useState } from "react";
import { useLibrary, type Playlist } from "@/features/library/library";
import { useLibNav } from "@/features/library/nav";
import { usePins } from "@/features/library/pins";
import PinButton from "@/features/library/PinButton";
import { usePlayer } from "@/features/player/store";
import { playShuffled } from "@/features/player/shuffle";
import { SnakeShuffle } from "@/features/player/snakes";
import type { Song } from "@/types";
import { ask } from "@/lib/dialog";
import SongRow, { Cover } from "@/components/shared/SongRow";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  HeartIcon,
  PinIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/shared/icons";

const pcover = (p: Playlist) => p.cover ?? p.songs[0]?.cover ?? null;

function LikedArt({ className = "" }: { className?: string }) {
  return (
    <div
      className={`grid place-items-center rounded-2xl border border-slate bg-graphite text-bone ${className}`}
    >
      <HeartIcon className="size-1/3" filled />
    </div>
  );
}

function Tile({
  art,
  name,
  count,
  pinned,
  onClick,
}: {
  art: React.ReactNode;
  name: string;
  count: number;
  pinned?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex min-w-0 items-center gap-3 rounded-2xl border border-slate bg-graphite p-3 text-left transition-colors hover:bg-slate min-[900px]:block min-[900px]:p-3"
    >
      <div className="relative size-14 shrink-0 min-[900px]:mb-3 min-[900px]:aspect-square min-[900px]:size-auto">
        {art}
        {pinned && (
          <span className="absolute left-1 top-1 grid size-6 place-items-center rounded-full border border-slate bg-ink/90 text-bone min-[900px]:left-2 min-[900px]:top-2">
            <PinIcon className="size-3.5" />
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1 min-[900px]:w-full">
        <div className="truncate text-sm font-semibold">{name}</div>
        <div className="text-xs text-smoke">{count} songs</div>
      </div>
    </button>
  );
}

const small =
  "grid size-9 shrink-0 place-items-center rounded-full text-ash hover:text-bone disabled:pointer-events-none disabled:opacity-30";
const outline =
  "rounded-full border border-slate px-4 py-2 text-sm text-ash hover:text-bone";

function EditRow({
  song,
  i,
  last,
  onMove,
  onRemove,
}: {
  song: Song;
  i: number;
  last: boolean;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-xl px-2 py-1.5 hover:bg-graphite">
      <Cover src={song.cover} className="size-10 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1 px-2">
        <div className="truncate text-sm font-medium">{song.title}</div>
        <div className="truncate text-xs text-smoke">{song.artist}</div>
      </div>
      <button
        disabled={i === 0}
        aria-label="Move up"
        onClick={() => onMove(i, i - 1)}
        className={small}
      >
        <ChevronUpIcon />
      </button>
      <button
        disabled={last}
        aria-label="Move down"
        onClick={() => onMove(i, i + 1)}
        className={small}
      >
        <ChevronDownIcon />
      </button>
      <button
        aria-label="Remove from playlist"
        onClick={onRemove}
        className={small}
      >
        ✕
      </button>
    </div>
  );
}

function PlaylistPage({ id, onBack }: { id: string; onBack: () => void }) {
  const lib = useLibrary();
  const { queue, index, play } = usePlayer();
  const current = queue[index]?.id;
  const pl = id === "liked" ? null : lib.playlists.find((p) => p.id === id);
  const songs = id === "liked" ? lib.liked : (pl?.songs ?? []);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const file = useRef<HTMLInputElement>(null);

  if (id !== "liked" && !pl) {
    return (
      <div className="pt-4">
        <button
          onClick={onBack}
          className="micro-label mb-3 transition-colors hover:text-bone"
        >
          ‹ Library
        </button>
        <p className="text-smoke">This playlist no longer exists.</p>
      </div>
    );
  }

  const needle = q.trim().toLowerCase();
  const shown = needle
    ? songs.filter((s) =>
        `${s.title} ${s.artist} ${s.album ?? ""}`
          .toLowerCase()
          .includes(needle),
      )
    : songs;

  const startEdit = () => {
    setName(pl!.name);
    setDesc(pl!.description);
    setQ("");
    setEditing(true);
  };
  const save = async () => {
    await lib.updatePlaylist(pl!.id, {
      name: name.trim() || pl!.name,
      description: desc.trim(),
    });
    setEditing(false);
  };
  const input =
    "w-full rounded-xl border border-slate bg-ink px-3 py-2 text-sm outline-none focus:border-ash";

  return (
    <div className="space-y-5 pt-5">
      <button
        onClick={onBack}
        className="micro-label transition-colors hover:text-bone"
      >
        ‹ Library
      </button>
      <div className="flex items-end gap-4 min-[900px]:gap-6">
        <div className="flex shrink-0 flex-col items-start gap-2">
          {pl ? (
            <Cover
              src={pcover(pl)}
              className="size-28 rounded-2xl border border-slate min-[900px]:size-40"
            />
          ) : (
            <LikedArt className="size-28 min-[900px]:size-36" />
          )}
          {editing && pl && (
            <>
              <button
                disabled={busy}
                onClick={() => file.current?.click()}
                className="rounded-full border border-slate px-3 py-1 text-xs text-ash hover:text-bone disabled:opacity-50"
              >
                {busy ? "Uploading…" : "Change cover"}
              </button>
              {pl.cover && (
                <button
                  onClick={() => lib.clearCover(pl.id)}
                  className="text-xs text-smoke hover:text-bone"
                >
                  Remove cover
                </button>
              )}
              <input
                ref={file}
                type="file"
                accept="image/*"
                hidden
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  setBusy(true);
                  await lib.setCover(pl.id, f);
                  setBusy(false);
                }}
              />
            </>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="text-xs text-smoke">Playlist</div>
          {editing ? (
            <div className="flex flex-col gap-2">
              <input
                className={input}
                value={name}
                maxLength={40}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name"
              />
              <textarea
                className={`${input} resize-none`}
                rows={2}
                maxLength={200}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Description (optional)"
              />
              <div className="flex gap-2">
                <button
                  onClick={save}
                  className="rounded-full bg-bone px-5 py-1.5 text-sm font-bold text-ink"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditing(false)}
                  className="rounded-full border border-slate px-5 py-1.5 text-sm text-ash"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold tracking-tight min-[900px]:text-4xl">
                {pl ? pl.name : "Liked Songs"}
              </h1>
              {pl?.description && (
                <p className="mt-1 text-sm text-ash">{pl.description}</p>
              )}
              <div className="text-sm text-smoke">{songs.length} songs</div>
              <div className="mt-4 flex flex-wrap gap-2">
                {shown.length > 0 && (
                  <>
                    <button
                      className="rounded-full bg-bone px-6 py-2.5 text-sm font-bold text-ink transition-transform hover:scale-[1.02]"
                      onClick={() => play(shown[0], shown)}
                    >
                      Play
                    </button>
                    <button
                      onClick={() => playShuffled(shown)}
                      className={`${outline} flex items-center gap-2`}
                    >
                      <SnakeShuffle className="size-5" />
                      Shuffle
                    </button>
                  </>
                )}
                {pl ? (
                  <>
                    <PinButton
                      pin={{
                        kind: "playlist",
                        ref: pl.id,
                        title: pl.name,
                        subtitle: null,
                        cover: pcover(pl),
                      }}
                    />
                    <button onClick={startEdit} className={outline}>
                      Edit
                    </button>
                    <button
                      className={outline}
                      onClick={async () => {
                        if (
                          await ask({
                            title: "Delete playlist?",
                            message: `“${pl.name}” will be deleted for good.`,
                            confirmLabel: "Delete",
                          })
                        ) {
                          lib.deletePlaylist(pl.id);
                          onBack();
                        }
                      }}
                    >
                      Delete
                    </button>
                  </>
                ) : (
                  <PinButton
                    pin={{
                      kind: "liked",
                      ref: "liked",
                      title: "Liked Songs",
                      subtitle: null,
                      cover: null,
                    }}
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {!editing && songs.length > 0 && (
        <label className="flex items-center gap-3 rounded-full border border-slate bg-graphite px-4 py-3 text-smoke focus-within:border-ash focus-within:text-bone">
          <SearchIcon className="size-4" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search in this playlist"
            className="w-full bg-transparent text-sm text-bone outline-none placeholder:text-smoke"
          />
        </label>
      )}

      {songs.length === 0 ? (
        <p className="text-smoke">
          {id === "liked"
            ? "Press the heart on any song to save it here."
            : "No songs yet. Use the ⋯ menu on any song to add it."}
        </p>
      ) : editing && pl ? (
        songs.map((s, i) => (
          <EditRow
            key={s.id}
            song={s}
            i={i}
            last={i === songs.length - 1}
            onMove={(a, b) => lib.moveSong(pl.id, a, b)}
            onRemove={() => lib.removeFrom(pl.id, s.id)}
          />
        ))
      ) : shown.length === 0 ? (
        <p className="text-smoke">No songs match “{q}”.</p>
      ) : (
        shown.map((s) => (
          <SongRow
            key={s.id}
            song={s}
            actions
            menuCtx={pl ? { kind: "playlist", id: pl.id } : null}
            active={s.id === current}
            onClick={() => play(s, shown)}
          />
        ))
      )}
    </div>
  );
}

export default function LibraryView() {
  const { liked, playlists, openNew } = useLibrary();
  const { open, setOpen } = useLibNav();
  const pinIds = usePins((s) => s.ids);
  const likedPinned = usePins((s) => s.items.some((p) => p.kind === "liked"));

  useEffect(() => {
    usePins.getState().load();
  }, []);

  if (open !== null)
    return <PlaylistPage key={open} id={open} onBack={() => setOpen(null)} />;

  const ordered = [...playlists].sort(
    (a, b) => Number(pinIds.includes(b.id)) - Number(pinIds.includes(a.id)),
  );

  return (
    <div className="space-y-8 pt-5 min-[900px]:pt-7">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="micro-label mb-1">Collection</p>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            Library
          </h1>
        </div>
        <button
          onClick={() => openNew(null)}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-bone text-ink transition-transform hover:scale-105"
          aria-label="Create playlist"
        >
          <PlusIcon />
        </button>
      </div>

      <div className="grid gap-3 min-[640px]:grid-cols-[1.4fr_1fr]">
        <button
          onClick={() => setOpen("liked")}
          className="group relative flex min-h-36 items-end justify-between rounded-2xl border border-slate bg-graphite p-5 text-left transition-colors hover:bg-slate min-[900px]:min-h-44 min-[900px]:p-7"
        >
          <span>
            <span className="micro-label mb-2 block">Your favorites</span>
            <span className="block font-display text-2xl font-bold tracking-tight min-[900px]:text-3xl">
              Liked Songs
            </span>
            <span className="mt-1 block text-sm text-smoke">
              {liked.length} tracks in your collection
            </span>
          </span>
          <span className="grid size-12 shrink-0 place-items-center rounded-full border border-slate bg-ink text-bone">
            <HeartIcon className="size-6" filled />
          </span>
          {likedPinned && (
            <span className="absolute right-4 top-4 text-smoke">
              <PinIcon className="size-4" />
            </span>
          )}
        </button>
        <button
          onClick={() => openNew(null)}
          className="flex min-h-36 items-end justify-between rounded-2xl border border-dashed border-slate bg-ink p-5 text-left text-ash transition-colors hover:border-ash hover:bg-graphite hover:text-bone min-[900px]:min-h-44 min-[900px]:p-7"
        >
          <span>
            <span className="block font-display text-xl font-semibold text-bone">
              New playlist
            </span>
            <span className="mt-1 block text-sm">Curate a new collection</span>
          </span>
          <PlusIcon />
        </button>
      </div>

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="section-heading">Pinned & recent</h2>
          <span className="micro-label">{ordered.length} playlists</span>
        </div>
        {ordered.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate px-4 py-6 text-sm text-smoke">
            Create a playlist to start building your collection.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2 min-[900px]:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] min-[900px]:gap-4">
            {ordered.map((p) => (
              <Tile
                key={p.id}
                name={p.name}
                count={p.songs.length}
                pinned={pinIds.includes(p.id)}
                onClick={() => setOpen(p.id)}
                art={
                  <Cover
                    src={pcover(p)}
                    className="size-full rounded-xl border border-slate"
                  />
                }
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
