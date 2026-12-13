import { useState } from "react";
import { useEcho } from "@/features/echo/echo";
import { Cover } from "@/components/shared/SongRow";
import { Avatar } from "@/features/profile/Account";
import { btnGhost, btnPrimary } from "@/components/shared/Modal";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  EchoIcon,
} from "@/components/shared/icons";

const small =
  "grid size-9 shrink-0 place-items-center rounded-full text-ash hover:text-bone disabled:pointer-events-none disabled:opacity-30";

function Landing() {
  const { create, join, status, error } = useEcho();
  const [code, setCode] = useState("");
  const busy = status === "joining";
  return (
    <div className="mx-auto max-w-md pt-12 text-center min-[900px]:pt-20">
      <div className="mx-auto mb-5 grid size-20 place-items-center rounded-full border border-slate bg-graphite text-bone">
        <EchoIcon className="size-9" />
      </div>
      <p className="micro-label mb-2">Listen together</p>
      <h1 className="font-display text-4xl font-bold tracking-tight">
        Echo
      </h1>
      <p className="mx-auto mb-7 mt-3 max-w-sm text-sm leading-6 text-ash">
        Listen together. Everyone hears the same song at the same time, and
        anyone can control the music.
      </p>
      <button
        disabled={busy}
        onClick={() => create()}
        className={`${btnPrimary} w-full`}
      >
        {busy ? "Please wait…" : "Start an Echo"}
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length === 6) join(code);
        }}
        className="mt-4 flex gap-2 rounded-full border border-slate bg-graphite p-1"
      >
        <input
          value={code}
          onChange={(e) =>
            setCode(
              e.target.value
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, "")
                .slice(0, 6),
            )
          }
          placeholder="Enter code"
          aria-label="Echo code"
          className="min-w-0 flex-1 rounded-full bg-transparent px-4 py-2.5 text-center text-sm tracking-[0.3em] outline-none placeholder:tracking-normal placeholder:text-smoke focus-visible:outline-none"
        />
        <button
          disabled={busy || code.length !== 6}
          className={`${btnGhost} disabled:pointer-events-none disabled:opacity-40`}
        >
          Join
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-ash">{error}</p>}
    </div>
  );
}

function Room({ onFindSongs }: { onFindSongs: () => void }) {
  const { room, state, members, status, error, act, leave } = useEcho();
  const [copied, setCopied] = useState(false);
  if (!room || !state) return <p className="pt-6 text-smoke">Connecting…</p>;

  const q = state.queue;
  const cur = q.findIndex((e) => e.eid === state.current);

  return (
    <div className="space-y-6 pt-5 min-[900px]:pt-7">
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate bg-graphite p-5 min-[900px]:p-7">
        <div>
          <div className="micro-label mb-1">Listening room</div>
          <div className="font-display text-3xl font-bold tracking-[0.16em]">
            {room.code}
          </div>
        </div>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(room.code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="rounded-full border border-slate px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] text-ash transition-colors hover:bg-ink hover:text-bone"
        >
          {copied ? "Copied" : "Copy code"}
        </button>
        <button
          onClick={() => leave()}
          className={`${btnGhost} ml-auto py-2`}
        >
          Leave
        </button>
      </div>
      {status === "reconnecting" && (
        <p className="mb-3 text-sm text-ash">Reconnecting…</p>
      )}
      {error && <p className="mb-3 text-sm text-ash">{error}</p>}

      <div className="rounded-2xl border border-slate bg-graphite p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="section-heading">Listening now</h2>
          <span className="micro-label">{members.length} listening</span>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-1 [scrollbar-width:none]">
          {members.map((m) => (
            <div
              key={m.id}
              className="flex w-14 shrink-0 flex-col items-center gap-1"
            >
              <Avatar url={m.avatar} name={m.name ?? "?"} className="size-11" />
              <span className="w-full truncate text-center text-[11px] text-smoke">
                {m.name ?? "Someone"}
              </span>
            </div>
          ))}
        </div>
      </div>

      <section className="rounded-2xl border border-slate bg-graphite p-4 min-[900px]:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="section-heading">Queue</h2>
          <button
            onClick={onFindSongs}
            className="rounded-full bg-bone px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] text-ink transition-transform hover:scale-[1.02]"
          >
            Find songs
          </button>
        </div>

        {q.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate px-4 py-6 text-sm text-smoke">
            Nothing queued yet. Find songs and use the ⋯ menu, then Add to queue
            or Play next.
          </p>
        ) : (
          q.map((e, i) => (
            <div
              key={e.eid}
              className={`flex items-center gap-1 rounded-xl border border-transparent pr-1 transition-colors hover:border-slate hover:bg-ink ${i === cur ? "border-slate bg-ink" : ""}`}
            >
              <button
                onClick={() => act("jump", { eid: e.eid })}
                className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2 text-left"
              >
                <Cover
                  src={e.song.cover}
                  className="size-11 shrink-0 rounded-lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">
                    {e.song.title}
                  </div>
                  <div className="truncate text-xs text-smoke">
                    {e.song.artist} · Added by {e.name}
                  </div>
                </div>
              </button>
              <button
                aria-label="Move up"
                disabled={i === 0}
                onClick={() =>
                  act("move", {
                    eid: e.eid,
                    after: i >= 2 ? q[i - 2].eid : null,
                  })
                }
                className={small}
              >
                <ChevronUpIcon />
              </button>
              <button
                aria-label="Move down"
                disabled={i === q.length - 1}
                onClick={() =>
                  act("move", { eid: e.eid, after: q[i + 1]?.eid ?? null })
                }
                className={small}
              >
                <ChevronDownIcon />
              </button>
              <button
                aria-label="Remove"
                onClick={() => act("remove", { eid: e.eid })}
                className={small}
              >
                ✕
              </button>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

export default function EchoView({ onFindSongs }: { onFindSongs: () => void }) {
  const room = useEcho((s) => s.room);
  return room ? <Room onFindSongs={onFindSongs} /> : <Landing />;
}
