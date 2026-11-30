import { create } from "zustand";

type Ask = { title: string; message: string; confirmLabel?: string };
type D = { open: Ask | null; resolve: ((v: boolean) => void) | null };

export const useDialog = create<D>(() => ({ open: null, resolve: null }));

export const ask = (o: Ask) =>
  new Promise<boolean>((resolve) => useDialog.setState({ open: o, resolve }));

export const answer = (v: boolean) => {
  const { resolve } = useDialog.getState();
  useDialog.setState({ open: null, resolve: null });
  resolve?.(v);
};
