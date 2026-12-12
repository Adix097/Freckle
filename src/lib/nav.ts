import { create } from "zustand";
import type { Release } from "@/types";

export type Page =
  | { kind: "album"; release: Release }
  | { kind: "artist"; id: string };

type Nav = {
  stack: Page[];
  openAlbum: (r: Release) => void;
  openArtist: (id: string) => void;
  back: () => void;
  clear: () => void;
};

export const useNav = create<Nav>((set, get) => ({
  stack: [],
  openAlbum: (release) => {
    const top = get().stack[get().stack.length - 1];
    if (top?.kind === "album" && top.release.browseId === release.browseId)
      return;
    set((s) => ({ stack: [...s.stack, { kind: "album", release }] }));
  },
  openArtist: (id) => {
    const top = get().stack[get().stack.length - 1];
    if (top?.kind === "artist" && top.id === id) return;
    set((s) => ({ stack: [...s.stack, { kind: "artist", id }] }));
  },
  back: () => set((s) => ({ stack: s.stack.slice(0, -1) })),
  clear: () => set({ stack: [] }),
}));
