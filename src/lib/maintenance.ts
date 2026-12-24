import { invoke } from "@tauri-apps/api/core";

const KEY = "freckle.ytdlp.checked";
const EVERY = 12 * 3600 * 1000;

export function maintain() {
  if (/Android/i.test(navigator.userAgent)) return;
  try {
    const last = Number(localStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < EVERY) return;
    localStorage.setItem(KEY, String(Date.now()));
  } catch {
    return;
  }
  invoke("update_ytdlp").catch(() => {});
}
