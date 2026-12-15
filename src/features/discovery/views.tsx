import { useEffect, type ReactNode } from "react";
import { usePlayer, useSearch } from "@/features/player/store";
import { useDiscovery } from "@/features/discovery/discovery";
import { useFind } from "@/features/discovery/find";
import { useLibrary } from "@/features/library/library";
import { usePins } from "@/features/library/pins";
import ReleaseCard from "@/features/library/ReleaseCard";
import { useNav } from "@/lib/nav";
import { useMobile } from "@/hooks/useMobile";
import { ask } from "@/lib/dialog";
import type { Release } from "@/types";
import SongRow, { Cover } from "@/components/shared/SongRow";
import ClearButton from "@/components/shared/ClearButton";
import { fmt } from "@/lib/format";
import { HeartIcon, SearchIcon } from "@/components/shared/icons";

type Tile = { key: string; name: string; art: ReactNode; onClick: () => void };

export function Home({
  onOpen,
  onPlaylist,
}: {
  onOpen: (r: Release) => void;
  onPlaylist: (id: string) => void;
}) {
  const {
    releases,
    recent,
    loadingReleases,
    releasesError,
    loadReleases,
    loadRecent,
  } = useDiscovery();
  const { queue, index, play, time, duration, playing } = usePlayer();
  const current = queue[index]?.id;
  const elapsedBefore = queue
    .slice(0, index)
    .reduce((sum, song) => sum + (song.duration ?? 0), 0);
  const elapsedQueue = elapsedBefore + time;
  const totalQueue = queue.reduce(
    (sum, song) => sum + (song.duration ?? 0),
    0,
  );
  const remainingQueue = Math.max(0, totalQueue - elapsedQueue);
  const windowSize = 5;
  const start = queue.length
    ? Math.max(0, Math.min(index - 2, queue.length - windowSize))
    : 0;
  const trailQueue = queue.slice(start, start + windowSize);
  const trackProgress = duration > 0 ? Math.min(1, time / duration) : 0;
  const trailProgress = trailQueue.length
    ? Math.min(1, Math.max(0, (index - start + trackProgress) / trailQueue.length))
    : 0;
  const playlists = useLibrary((s) => s.playlists);
  const pins = usePins((s) => s.items);
  const { openArtist } = useNav();

  useEffect(() => {
    loadReleases();
    loadRecent();
    usePins.getState().load();
  }, [loadReleases, loadRecent]);

  const tiles: Tile[] = [];
  for (const p of pins) {
    if (p.kind === "playlist") {
      const pl = playlists.find((x) => x.id === p.ref);
      if (!pl) continue;
      tiles.push({
        key: `pl-${p.ref}`,
        name: pl.name,
        art: (
          <Cover
            src={pl.cover ?? pl.songs[0]?.cover ?? null}
            className="size-12 shrink-0 rounded-lg"
          />
        ),
        onClick: () => onPlaylist(p.ref),
      });
    } else if (p.kind === "liked") {
      tiles.push({
        key: "liked",
        name: "Liked Songs",
        art: (
          <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-linear-to-br from-bone to-smoke text-ink">
            <HeartIcon className="size-5" filled />
          </div>
        ),
        onClick: () => onPlaylist("liked"),
      });
    } else if (p.kind === "album") {
      tiles.push({
        key: `al-${p.ref}`,
        name: p.title ?? "Album",
        art: <Cover src={p.cover} className="size-12 shrink-0 rounded-lg" />,
        onClick: () =>
          onOpen({
            browseId: p.ref,
            title: p.title ?? "Album",
            artist: p.subtitle ?? "",
            kind: "Album",
            cover: p.cover,
          }),
      });
    } else {
      tiles.push({
        key: `ar-${p.ref}`,
        name: p.title ?? "Artist",
        art: <Cover src={p.cover} className="size-12 shrink-0 rounded-full" />,
        onClick: () => openArtist(p.ref),
      });
    }
  }

  return (
    <div className="space-y-8 pb-3 pt-7">
      <section className="trail-feature overflow-hidden border-y border-slate/70 py-5">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <p className="micro-label mb-1 text-serpent">A-side / listening trail</p>
            <h1 className="font-display text-[clamp(1.7rem,3vw,2.7rem)] font-bold leading-tight tracking-[-0.055em]">
              {queue[index]?.title ?? "Choose the next track"}
            </h1>
            {queue[index]?.artist && (
              <p className="mt-1 text-sm text-ash">{queue[index].artist}</p>
            )}
          </div>
          {queue[index] && (
            <div className="text-right">
              <span className="micro-label block text-smoke">
                {index + 1}/{queue.length} in queue
              </span>
              <span className="mt-1 block font-display text-xs tabular-nums text-bone">
                {fmt(totalQueue)} total · {fmt(remainingQueue)} left
              </span>
            </div>
          )}
        </div>
        {trailQueue.length > 0 ? (
          <div className="trail-stage relative h-60 overflow-hidden rounded-lg border border-slate/60 px-3">
            <svg
              className="absolute inset-x-3 top-3 h-40 w-[calc(100%-1.5rem)]"
              viewBox="0 0 1000 128"
              preserveAspectRatio="none"
              fill="none"
              aria-hidden
            >
              <path
                d="M40 72C170 72 170 24 300 24C430 24 430 104 560 104C690 104 690 34 820 34C900 34 920 72 970 72"
                stroke="#263b2b"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                className={playing ? "trail-progress trail-progress-active" : "trail-progress"}
                d="M40 72C170 72 170 24 300 24C430 24 430 104 560 104C690 104 690 34 820 34C900 34 920 72 970 72"
                pathLength="100"
                stroke="#b6ed87"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={`${trailProgress * 100} 100`}
              />
            </svg>
            <div className="absolute inset-0">
              {trailQueue.map((song, i) => (
                <button
                  key={song.id}
                  onClick={() => play(song, queue)}
                  className="group absolute flex w-[19%] max-w-[180px] -translate-x-1/2 flex-col items-center"
                  style={{
                    left: `${10 + i * 20}%`,
                    top: [84, 24, 132, 36, 84][i],
                  }}
                  aria-label={`Play ${song.title}`}
                >
                  <Cover
                    src={song.cover}
                    className={`size-16 rounded-full border-[3px] bg-graphite shadow-[0_10px_30px_rgb(0_0_0/0.75)] transition-all group-hover:scale-105 ${song.id === current ? "trail-node-active border-serpent ring-4 ring-serpent/15" : start + i < index ? "border-slate opacity-55" : "border-bone/70"}`}
                  />
                  <span
                    className={`mt-2 max-w-full rounded-md bg-[#0d100e]/95 px-2 py-1 text-center text-[11px] font-semibold leading-4 ${
                      song.id === current ? "text-bone" : "text-ash"
                    }`}
                  >
                    <span className="block truncate">{song.title}</span>
                    {song.id === current && (
                      <span className="block text-[9px] font-bold uppercase tracking-[0.12em] text-serpent">
                        Now playing
                      </span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <p className="py-7 text-sm text-smoke">
            Play a track and it will appear along this trail.
          </p>
        )}
      </section>
      {tiles.length > 0 && (
        <>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="section-heading">Pinned</h2>
            <span className="micro-label">{tiles.length} saved</span>
          </div>
          <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-[repeat(auto-fill,minmax(210px,1fr))]">
            {tiles.map((t) => (
              <button
                key={t.key}
                onClick={t.onClick}
                className="coil-card relative group flex min-h-28 flex-col items-start justify-between rounded-lg border border-slate/80 bg-graphite p-4 text-left"
              >
                <span className="grid size-12 place-items-center overflow-hidden rounded-xl border border-slate/70 bg-ink/50">
                  {t.art}
                </span>
                <span className="min-w-0 truncate text-sm font-semibold group-hover:text-bone">
                  {t.name}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      <section>
        <h2 className="section-heading mb-4">New releases</h2>
        {loadingReleases && <p className="text-smoke">Loading…</p>}
        {releasesError && (
          <p className="wrap-break-word text-smoke">{releasesError}</p>
        )}
        <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 scrollbar-none min-[900px]:mx-0 min-[900px]:gap-4 min-[900px]:px-0">
          {releases.map((r) => (
            <button
              key={r.browseId}
              onClick={() => onOpen(r)}
              className="coil-card relative group w-40 shrink-0 rounded-lg border border-slate/80 bg-graphite p-2 text-left min-[900px]:w-48"
            >
              <Cover
                src={r.cover}
                className="aspect-square w-full rounded-xl border border-slate"
              />
              <div className="mt-2 truncate text-sm font-semibold">{r.title}</div>
              <div className="truncate text-xs text-smoke">
                {r.artist} · {r.kind}
              </div>
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="section-heading">Recently played</h2>
          {recent.length > 0 && (
            <button
              onClick={async () => {
                if (
                  await ask({
                    title: "Clear recently played?",
                    message: "This empties the list on Home.",
                    confirmLabel: "Clear",
                  })
                )
                  useDiscovery.getState().clearRecent();
              }}
              className="micro-label transition-colors hover:text-bone"
            >
              Clear
            </button>
          )}
        </div>
        {recent.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate px-4 py-6 text-sm text-smoke">
            Songs you play will show up here.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-x-4 min-[900px]:grid-cols-2">
            {recent.map((s) => (
              <SongRow
                key={s.id}
                song={s}
                actions
                menuCtx={{ kind: "recent" }}
                showTime={false}
                active={s.id === current}
                onClick={() => play(s, recent)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

const GENRES = [
  "Bollywood",
  "Punjabi",
  "Hip-hop",
  "Lo-fi",
  "Indie",
  "Pop",
  "Rock",
  "Electronic",
  "Jazz",
  "Classical",
  "Tamil",
  "Ambient",
];
const TABS = [
  ["songs", "Songs"],
  ["albums", "Albums"],
  ["artists", "Artists"],
] as const;

export function Dig() {
  const mobile = useMobile();
  const { results, loading, error, query, submitted, setQuery, run } =
    useSearch();
  const {
    tab,
    setTab,
    albums,
    artists,
    loading: fl,
    error: fe,
    ensure,
  } = useFind();
  const { queue, index, play } = usePlayer();
  const { openAlbum, openArtist } = useNav();
  const current = queue[index]?.id;
  const searched = submitted !== "";

  useEffect(() => {
    void ensure();
  }, [tab, submitted, ensure]);

  const grid =
    "grid grid-cols-2 gap-3 min-[900px]:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] min-[900px]:gap-4";

  return (
    <div className="space-y-6 pt-5 min-[900px]:pt-7">
      {mobile && (
        <label className="flex items-center gap-3 rounded-full border border-slate bg-graphite px-4 py-3 text-smoke transition-colors focus-within:border-ash focus-within:text-bone">
          <SearchIcon className="size-4" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && run()}
            enterKeyHint="search"
            placeholder="Songs, albums, artists"
            className="w-full bg-transparent text-bone outline-none placeholder:text-smoke"
          />
          {query && <ClearButton onClick={() => setQuery("")} />}
        </label>
      )}

      {!searched && !loading ? (
        <>
          <div>
            <h2 className="section-heading mb-4">Browse by mood</h2>
            <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">
              {GENRES.map((g) => (
                <button
                  key={g}
                  onClick={() => {
                    setQuery(`${g} songs`);
                    run();
                  }}
                  className="group flex h-24 items-end rounded-lg border border-slate/80 bg-graphite p-4 text-left font-display text-sm font-semibold tracking-wide transition-colors hover:border-serpent-dim"
                >
                  <span>{g}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <button
              onClick={() =>
                useSearch.setState({
                  query: "",
                  submitted: "",
                  results: [],
                  error: null,
                })
              }
              className="micro-label shrink-0 transition-colors hover:text-bone"
            >
              ‹ Genres
            </button>
            <h2 className="min-w-0 truncate font-display text-xl font-semibold tracking-tight">
              Results for “{submitted}”
            </h2>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {TABS.map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold uppercase tracking-[0.1em] transition-colors ${tab === k ? "border-bone bg-bone text-ink" : "border-slate bg-graphite text-ash hover:text-bone"}`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "songs" && (
            <>
              {loading && <p className="py-4 text-smoke">Searching…</p>}
              {error && <p className="wrap-break-word text-smoke">{error}</p>}
              {!loading && !error && results.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate px-4 py-6 text-sm text-smoke">
                  No songs found. Try another search.
                </p>
              )}
              {results.map((s) => (
                <SongRow
                  key={s.id}
                  song={s}
                  actions
                  active={s.id === current}
                  onClick={() => play(s, results)}
                />
              ))}
            </>
          )}

          {tab === "albums" && (
            <>
              {fl && <p className="text-smoke">Searching…</p>}
              {fe && <p className="wrap-break-word text-smoke">{fe}</p>}
              {!fl && !fe && albums.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate px-4 py-6 text-sm text-smoke">
                  No albums found.
                </p>
              )}
              <div className={grid}>
                {albums.map((r) => (
                  <ReleaseCard key={r.browseId} r={r} onOpen={openAlbum} />
                ))}
              </div>
            </>
          )}

          {tab === "artists" && (
            <>
              {fl && <p className="text-smoke">Searching…</p>}
              {fe && <p className="wrap-break-word text-smoke">{fe}</p>}
              {!fl && !fe && artists.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate px-4 py-6 text-sm text-smoke">
                  No artists found.
                </p>
              )}
              <div className={grid}>
                {artists.map((a) => (
                  <button
                    key={a.browseId}
                    onClick={() => openArtist(a.browseId)}
                    className="text-center"
                  >
                    <Cover
                      src={a.cover}
                      className="mx-auto aspect-square w-full rounded-full"
                    />
                    <div className="mt-2 truncate text-sm font-medium">
                      {a.name}
                    </div>
                    <div className="truncate text-xs text-smoke">
                      {a.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
