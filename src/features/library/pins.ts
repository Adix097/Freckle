import { create } from "zustand";
import { supabase } from "@/lib/supabase";

type Pins = {
  ids: string[];
  load: () => Promise<void>;
  toggle: (id: string) => Promise<void>;
};

export const usePins = create<Pins>((set, get) => ({
  ids: [],
  load: async () => {
    const { data } = await supabase
      .from("playlists")
      .select("id")
      .eq("pinned", true)
      .order("pinned_at");
    set({ ids: (data ?? []).map((r) => r.id as string) });
  },
  toggle: async (id) => {
    const on = get().ids.includes(id);
    set({ ids: on ? get().ids.filter((x) => x !== id) : [...get().ids, id] });
    const r = await supabase
      .from("playlists")
      .update({ pinned: !on, pinned_at: on ? null : new Date().toISOString() })
      .eq("id", id);
    if (r.error) await get().load();
  },
}));
