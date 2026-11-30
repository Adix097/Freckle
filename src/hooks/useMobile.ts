import { useSyncExternalStore } from "react";

const query = "(max-width: 899px)";
const subscribe = (cb: () => void) => {
  const m = matchMedia(query);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

export const useMobile = () =>
  useSyncExternalStore(subscribe, () => matchMedia(query).matches);
