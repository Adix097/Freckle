import { useEffect } from "react";
import { usePlayer, useSearch } from "@/features/player/store";
import { useDiscovery } from "@/features/discovery/discovery";
import { useFind } from "@/features/discovery/find";
import { useLibrary, type Playlist } from "@/features/library/library";
import { usePins } from "@/features/library/pins";
import ReleaseCard from "@/features/library/ReleaseCard";
import { useNav } from "@/lib/nav";
import { useMobile } from "@/hooks/useMobile";
import { ask } from "@/lib/dialog";
import type { Release } from "@/types";
import SongRow, { Cover } from "@/components/shared/SongRow";
import { SearchIcon } from "@/components/shared/icons";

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
  const { queue, index, play } = usePlayer();
  const current = queue[index]?.id;
  const playlists = useLibrary((s) => s.playlists);
  const pinIds = usePins((s) => s.ids);
  const pinned = pinIds
    .map((id) => playlists.find((p) => p.id === id))
    .filter((p): p is Playlist => !!p);

  useEffect(() => {
    loadReleases();
    loadRecent();
    usePins.getState().load();
  }, [loadReleases, loadRecent]);

  return (
    <div className="pt-2 min-[900px]:pt-4">
      {pinned.length > 0 && (
        <>
          <h2 className="mb-3 font-display text-lg font-semibold tracking-tight">
            Pinned playlists
          </h2>
          <div className="mb-8 grid grid-cols-2 gap-3 min-[900px]:grid-cols-4">
            {pinned.map((p) => (
              <button
                key={p.id}
                onClick={() => onPlaylist(p.id)}
                className="flex items-center gap-3 rounded-xl bg-graphite p-2 text-left hover:bg-slate"
              >
                <Cover
                  src={p.cover ?? p.songs[0]?.cover ?? null}
                  className="size-12 shrink-0 rounded-lg"
                />
                <span className="min-w-0 truncate text-sm font-medium">
                  {p.name}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      <h2 className="mb-3 flex items-baseline gap-3 font-display text-lg font-semibold tracking-tight">
        New releases{" "}
        <span className="font-sans text-xs font-normal text-smoke">
          Fresh this week
        </span>
      </h2>
      {loadingReleases && <p className="text-smoke">Loading…</p>}
      {releasesError && (
        <p className="wrap-break-word text-smoke">{releasesError}</p>
      )}
      <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 scrollbar-none min-[900px]:mx-0 min-[900px]:px-0">
        {releases.map((r) => (
          <button
            key={r.browseId}
            onClick={() => onOpen(r)}
            className="w-36 shrink-0 text-left min-[900px]:w-44"
          >
            <Cover src={r.cover} className="aspect-square w-full rounded-xl" />
            <div className="mt-2 truncate text-sm font-medium">{r.title}</div>
            <div className="truncate text-xs text-smoke">
              {r.artist} · {r.kind}
            </div>
          </button>
        ))}
      </div>

      <div className="mb-2 mt-8 flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold tracking-tight">
          Recently played
        </h2>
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
            className="text-xs text-smoke hover:text-bone"
          >
            Clear
          </button>
        )}
      </div>
      {recent.length === 0 ? (
        <p className="text-smoke">Songs you play will show up here.</p>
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
    "grid grid-cols-2 gap-4 min-[900px]:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]";

  return (
    <div className="pt-2 min-[900px]:pt-4">
      {mobile && (
        <label className="mb-4 flex items-center gap-2 rounded-full bg-graphite px-4 py-3 text-smoke focus-within:text-bone">
          <SearchIcon className="size-4" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && run()}
            enterKeyHint="search"
            placeholder="Songs, albums, artists"
            className="w-full bg-transparent text-bone outline-none placeholder:text-smoke"
          />
        </label>
      )}

      {!searched && !loading ? (
        <>
          <h2 className="mb-3 font-display text-lg font-semibold tracking-tight">
            Browse genres
          </h2>
          <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]">
            {GENRES.map((g) => (
              <button
                key={g}
                onClick={() => {
                  setQuery(`${g} songs`);
                  run();
                }}
                className="h-24 rounded-2xl bg-linear-to-br from-slate to-graphite p-3 text-left font-display text-sm font-semibold hover:from-smoke"
              >
                {g}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="mb-3 flex items-center gap-3">
            <button
              onClick={() =>
                useSearch.setState({
                  query: "",
                  submitted: "",
                  results: [],
                  error: null,
                })
              }
              className="text-sm text-smoke hover:text-bone"
            >
              ‹ Genres
            </button>
            <h2 className="min-w-0 truncate font-display text-lg font-semibold tracking-tight">
              Results for “{submitted}”
            </h2>
          </div>
          <div className="mb-4 flex gap-2">
            {TABS.map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`rounded-full px-4 py-1.5 text-sm ${tab === k ? "bg-bone font-bold text-ink" : "bg-graphite text-ash hover:text-bone"}`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "songs" && (
            <>
              {loading && <p className="text-smoke">Searching…</p>}
              {error && <p className="wrap-break-word text-smoke">{error}</p>}
              {!loading && !error && results.length === 0 && (
                <p className="text-smoke">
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
                <p className="text-smoke">No albums found.</p>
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
                <p className="text-smoke">No artists found.</p>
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
