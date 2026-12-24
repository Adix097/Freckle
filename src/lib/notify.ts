import { useLibrary } from "@/features/library/library";

let timer: number | undefined;

export function notify(message: string, ms = 2800) {
  clearTimeout(timer);
  useLibrary.setState({ toast: message });
  timer = window.setTimeout(() => useLibrary.setState({ toast: null }), ms);
}
