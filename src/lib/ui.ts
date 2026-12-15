import { create } from "zustand";

const KEY = "freckle.deck";
const WIDTH_KEY = "freckle.queue-width";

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
  queueWidth: number;
  toggle: (isWide: boolean) => void;
  closeNarrow: () => void;
  setQueueWidth: (width: number) => void;
};

const savedWidth = (() => {
  try {
    const n = Number(localStorage.getItem(WIDTH_KEY));
    return Number.isFinite(n) && n >= 280 && n <= 520 ? n : 288;
  } catch {
    return 288;
  }
})();

export const useUi = create<Ui>((set, get) => ({
  wide: saved,
  narrow: false,
  queueWidth: savedWidth,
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
  setQueueWidth: (width) => {
    const next = Math.min(520, Math.max(280, width));
    try {
      localStorage.setItem(WIDTH_KEY, String(next));
    } catch {
      /* ignore */
    }
    set({ queueWidth: next });
  },
}));
