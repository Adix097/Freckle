import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/features/auth/auth";

export type PinKind = "playlist" | "liked" | "album" | "artist";
export type Pin = {
  kind: PinKind;
  ref: string;
  title: string | null;
  subtitle: string | null;
  cover: string | null;
};

type Pins = {
  items: Pin[];
  ids: string[];
  load: () => Promise<void>;
  toggle: (pin: Pin) => Promise<void>;
};

const idsOf = (items: Pin[]) =>
  items.filter((p) => p.kind === "playlist").map((p) => p.ref);

export const usePins = create<Pins>((set, get) => ({
  items: [],
  ids: [],
  load: async () => {
    const { data } = await supabase
      .from("pins")
      .select("kind, ref, title, subtitle, cover")
      .order("pinned_at");
    const items = (data ?? []) as Pin[];
    set({ items, ids: idsOf(items) });
  },
  toggle: async (pin) => {
    const uid = useAuth.getState().session?.user.id;
    if (!uid) return;
    const on = get().items.some(
      (p) => p.kind === pin.kind && p.ref === pin.ref,
    );
    const items = on
      ? get().items.filter((p) => !(p.kind === pin.kind && p.ref === pin.ref))
      : [...get().items, pin];
    set({ items, ids: idsOf(items) });
    const r = on
      ? await supabase
          .from("pins")
          .delete()
          .eq("user_id", uid)
          .eq("kind", pin.kind)
          .eq("ref", pin.ref)
      : await supabase
          .from("pins")
          .upsert({ user_id: uid, ...pin }, { onConflict: "user_id,kind,ref" });
    if (r.error) await get().load();
  },
}));
