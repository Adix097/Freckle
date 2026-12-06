import { create } from "zustand";

export const useLibNav = create<{
  open: string | null;
  setOpen: (id: string | null) => void;
}>((set) => ({
  open: null,
  setOpen: (open) => set({ open }),
}));
