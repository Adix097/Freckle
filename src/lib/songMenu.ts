import { create } from "zustand";
import type { Song } from "@/types";

export type MenuCtx =
  | { kind: "recent" }
  | { kind: "playlist"; id: string }
  | null;

type M = {
  song: Song | null;
  anchor: DOMRect | null;
  ctx: MenuCtx;
  open: (song: Song, anchor: DOMRect, ctx?: MenuCtx) => void;
  close: () => void;
};

export const useSongMenu = create<M>((set) => ({
  song: null,
  anchor: null,
  ctx: null,
  open: (song, anchor, ctx = null) => set({ song, anchor, ctx }),
  close: () => set({ song: null }),
}));
