import { create } from "zustand";

const KEY = "freckle.deck";

const saved = (() => {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
})();

type Ui = {
  wide: boolean;
  narrow: boolean;
  toggle: (isWide: boolean) => void;
  closeNarrow: () => void;
};

export const useUi = create<Ui>((set, get) => ({
  wide: saved,
  narrow: false,
  toggle: (isWide) => {
    if (isWide) {
      const v = !get().wide;
      try {
        localStorage.setItem(KEY, v ? "1" : "0");
      } catch {
        /* ignore */
      }
      set({ wide: v });
    } else {
      set({ narrow: !get().narrow });
    }
  },
  closeNarrow: () => set({ narrow: false }),
}));
