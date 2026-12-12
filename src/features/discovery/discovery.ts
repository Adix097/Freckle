import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/features/auth/auth";
import type { Release, Song } from "@/types";

type Disc = {
  releases: Release[];
  recent: Song[];
  loadingReleases: boolean;
  releasesError: string | null;
  loadReleases: () => Promise<void>;
  loadRecent: () => Promise<void>;
  record: (song: Song) => Promise<void>;
  removeRecent: (id: string) => Promise<void>;
  clearRecent: () => Promise<void>;
};

export const useDiscovery = create<Disc>((set, get) => ({
  releases: [],
  recent: [],
  loadingReleases: false,
  releasesError: null,
  loadReleases: async () => {
    if (get().releases.length) return;
    set({ loadingReleases: true, releasesError: null });
    try {
      set({
        releases: await invoke<Release[]>("new_releases"),
        loadingReleases: false,
      });
    } catch (e) {
      set({ loadingReleases: false, releasesError: String(e) });
    }
  },
  loadRecent: async () => {
    const { data, error } = await supabase
      .from("history")
      .select("played_at, songs(*)")
      .order("played_at", { ascending: false })
      .limit(12);
    if (error || !data) return;
    set({
      recent: (data as unknown as { songs: Song | null }[])
        .map((r) => r.songs)
        .filter((s): s is Song => !!s),
    });
  },
  record: async (song) => {
    const id = useAuth.getState().session?.user.id;
    if (!id) return;
    const a = await supabase
      .from("songs")
      .upsert({ id: song.id, title: song.title, artist: song.artist, album: song.album, duration: song.duration, cover: song.cover }, { onConflict: "id", ignoreDuplicates: true });
    if (a.error) return;
    await supabase
      .from("history")
      .upsert(
        { user_id: id, song_id: song.id, played_at: new Date().toISOString() },
        { onConflict: "user_id,song_id" },
      );
    await get().loadRecent();
  },
  removeRecent: async (id) => {
    const uid = useAuth.getState().session?.user.id;
    if (!uid) return;
    set((s) => ({ recent: s.recent.filter((x) => x.id !== id) }));
    await supabase
      .from("history")
      .delete()
      .eq("user_id", uid)
      .eq("song_id", id);
    await get().loadRecent();
  },
  clearRecent: async () => {
    const uid = useAuth.getState().session?.user.id;
    if (!uid) return;
    set({ recent: [] });
    await supabase.from("history").delete().eq("user_id", uid);
  },
}));
