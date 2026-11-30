import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/features/auth/auth";
import { removeImage, uploadImage } from "@/lib/images";

type Profile = {
  avatar: string | null;
  load: () => Promise<void>;
  setAvatar: (file: File) => Promise<string | null>;
  clearAvatar: () => Promise<string | null>;
};

const me = () => useAuth.getState().session?.user.id;

export const useProfile = create<Profile>((set, get) => ({
  avatar: null,
  load: async () => {
    const id = me();
    if (!id) return;
    const { data } = await supabase
      .from("profiles")
      .select("avatar_url")
      .eq("id", id)
      .maybeSingle();
    set({ avatar: data?.avatar_url ?? null });
  },
  setAvatar: async (file) => {
    try {
      const id = me();
      if (!id) return "Not signed in";
      const old = get().avatar;
      const url = await uploadImage(file, "avatar");
      const r = await supabase
        .from("profiles")
        .update({ avatar_url: url })
        .eq("id", id);
      if (r.error) return r.error.message;
      set({ avatar: url });
      removeImage(old).catch(() => {});
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : String(e);
    }
  },
  clearAvatar: async () => {
    const id = me();
    if (!id) return "Not signed in";
    const old = get().avatar;
    const r = await supabase
      .from("profiles")
      .update({ avatar_url: null })
      .eq("id", id);
    if (r.error) return r.error.message;
    set({ avatar: null });
    removeImage(old).catch(() => {});
    return null;
  },
}));
