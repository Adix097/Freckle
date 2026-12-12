import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import { useSearch } from "@/features/player/store";
import { useLibrary } from "@/features/library/library";
import { useNav } from "@/lib/nav";
import type { ArtistHit, Release, Song } from "@/types";

type Tab = "songs" | "albums" | "artists";

type Find = {
  tab: Tab;
  albums: Release[];
  artists: ArtistHit[];
  albumsFor: string;
  artistsFor: string;
  loading: boolean;
  error: string | null;
  setTab: (t: Tab) => void;
  ensure: () => Promise<void>;
};

export const useFind = create<Find>((set, get) => ({
  tab: "songs",
  albums: [],
  artists: [],
  albumsFor: "",
  artistsFor: "",
  loading: false,
  error: null,
  setTab: (tab) => set({ tab }),
  ensure: async () => {
    const q = useSearch.getState().submitted;
    const { tab } = get();
    if (!q || tab === "songs") return;
    if (tab === "albums" && get().albumsFor === q) return;
    if (tab === "artists" && get().artistsFor === q) return;
    set({ loading: true, error: null });
    try {
      if (tab === "albums") {
        const albums = await invoke<Release[]>("search_albums", { query: q });
        if (useSearch.getState().submitted === q) set({ albums, albumsFor: q });
      } else {
        const artists = await invoke<ArtistHit[]>("search_artists", {
          query: q,
        });
        if (useSearch.getState().submitted === q)
          set({ artists, artistsFor: q });
      }
      set({ loading: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
    }
  },
}));

const note = (m: string) => {
  useLibrary.setState({ toast: m });
  window.setTimeout(() => useLibrary.setState({ toast: null }), 2200);
};

const firstName = (s: string) => s.split(/,| & | feat\.? /i)[0].trim();

export async function goArtist(song: Pick<Song, "artist" | "artistId">) {
  try {
    if (song.artistId) return useNav.getState().openArtist(song.artistId);
    const name = firstName(song.artist);
    if (!name) return note("Artist not found");
    const hits = await invoke<ArtistHit[]>("search_artists", { query: name });
    const hit =
      hits.find((h) => h.name.toLowerCase() === name.toLowerCase()) ?? hits[0];
    if (hit) useNav.getState().openArtist(hit.browseId);
    else note("Artist not found");
  } catch {
    note("Could not open the artist");
  }
}

export async function goAlbum(
  song: Pick<Song, "artist" | "album" | "albumId" | "cover" | "title">,
) {
  try {
    if (song.albumId) {
      return useNav.getState().openAlbum({
        browseId: song.albumId,
        title: song.album ?? song.title,
        artist: firstName(song.artist),
        kind: "Album",
        cover: song.cover,
      });
    }
    if (!song.album) return note("Album not found");
    const hits = await invoke<Release[]>("search_albums", {
      query: `${song.album} ${firstName(song.artist)}`,
    });
    const hit =
      hits.find((h) => h.title.toLowerCase() === song.album!.toLowerCase()) ??
      hits[0];
    if (hit) useNav.getState().openAlbum(hit);
    else note("Album not found");
  } catch {
    note("Could not open the album");
  }
}
