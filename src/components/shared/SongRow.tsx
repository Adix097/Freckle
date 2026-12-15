import type { Song } from "@/types";
import { fmt } from "@/lib/format";
import { useSongMenu, type MenuCtx } from "@/lib/songMenu";
import Heart from "@/components/shared/Heart";
import { MoreIcon } from "@/components/shared/icons";

export function Cover({
  src,
  className = "",
}: {
  src: string | null;
  className?: string;
}) {
  return src ? (
    <img
      src={src}
      alt=""
      className={`object-cover ${className}`}
      loading="lazy"
    />
  ) : (
    <div className={`bg-slate ${className}`} />
  );
}

type Props = {
  song: Song;
  active?: boolean;
  onClick: () => void;
  showTime?: boolean;
  actions?: boolean;
  menuCtx?: MenuCtx;
  onRemove?: () => void;
};

export default function SongRow({
  song,
  active,
  onClick,
  showTime = true,
  actions = false,
  menuCtx = null,
  onRemove,
}: Props) {
  const open = useSongMenu((s) => s.open);
  return (
    <div
      className={`group flex items-center gap-1 rounded-[14px] border border-transparent pr-1 transition-colors hover:border-slate/80 hover:bg-graphite/70 ${active ? "border-serpent-dim/50 bg-serpent-dark/35" : ""}`}
    >
      <button
        onClick={onClick}
        className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2 text-left"
      >
        <Cover src={song.cover} className="size-11 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold group-hover:text-bone">
            {song.title}
          </div>
          <div className="truncate text-xs text-smoke">
            {song.artist}
            {song.album ? ` · ${song.album}` : ""}
          </div>
        </div>
      </button>
      {actions && (
        <>
          <Heart song={song} />
          <button
            aria-label="More options"
            aria-haspopup="menu"
            onClick={(e) =>
              open(song, e.currentTarget.getBoundingClientRect(), menuCtx)
            }
            className="grid size-9 shrink-0 place-items-center rounded-full text-smoke hover:text-bone"
          >
            <MoreIcon className="size-5" />
          </button>
        </>
      )}
      {onRemove && (
        <button
          aria-label="Remove"
          onClick={onRemove}
          className="grid size-9 shrink-0 place-items-center rounded-full text-smoke hover:text-bone"
        >
          ✕
        </button>
      )}
      {showTime && (
        <span className="hidden w-10 text-right text-xs text-smoke min-[900px]:block">
          {fmt(song.duration)}
        </span>
      )}
    </div>
  );
}
