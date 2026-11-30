import { useState } from "react";
import { useLibrary } from "@/features/library/library";
import type { Song } from "@/types/index";
import { Cover } from "@/components/shared/SongRow";
import Modal, { Field, btnGhost, btnPrimary } from "@/components/shared/Modal";
import ConfirmHost from "@/components/shared/ConfirmHost";
import { PlusIcon } from "@/components/shared/icons";

function NewPlaylist({ song }: { song: Song | null }) {
  const { createPlaylist, closeSheet } = useLibrary();
  const [name, setName] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    createPlaylist(name.trim() || "New playlist", song);
    closeSheet();
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Field
        label="Name"
        autoFocus
        value={name}
        maxLength={40}
        onChange={(e) => setName(e.target.value)}
        placeholder="My playlist"
      />
      {song && (
        <p className="text-xs text-smoke">
          “{song.title}” will be added to it.
        </p>
      )}
      <div className="flex gap-2">
        <button className={`${btnPrimary} flex-1`}>Create</button>
        <button
          type="button"
          onClick={closeSheet}
          className={`${btnGhost} flex-1`}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function Overlay() {
  const { sheet, closeSheet, playlists, addTo, openNew, toast } = useLibrary();
  return (
    <>
      {sheet && (
        <Modal
          title={sheet.kind === "new" ? "New playlist" : "Add to playlist"}
          onClose={closeSheet}
        >
          {sheet.kind === "new" ? (
            <NewPlaylist song={sheet.song} />
          ) : (
            <div className="-mx-2 flex flex-col">
              {playlists.map((p) => {
                const has = p.songs.some((s) => s.id === sheet.song!.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      addTo(p.id, sheet.song!);
                      closeSheet();
                    }}
                    className="flex items-center gap-3 rounded-xl p-2 text-left hover:bg-slate"
                  >
                    <Cover
                      src={p.cover ?? p.songs[0]?.cover ?? null}
                      className="size-10 shrink-0 rounded-lg"
                    />
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {p.name}
                    </span>
                    {has && <span className="text-xs text-smoke">Added</span>}
                  </button>
                );
              })}
              <button
                onClick={() => openNew(sheet.song)}
                className="flex items-center gap-3 rounded-xl p-2 text-left hover:bg-slate"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-dashed border-smoke text-smoke">
                  <PlusIcon className="size-4" />
                </span>
                <span className="text-sm">New playlist</span>
              </button>
            </div>
          )}
        </Modal>
      )}
      <ConfirmHost />
      {toast && (
        <div
          role="status"
          className="fixed left-1/2 top-16 z-60 -translate-x-1/2 rounded-full bg-bone px-5 py-2 text-sm font-bold text-ink"
        >
          {toast}
        </div>
      )}
    </>
  );
}
