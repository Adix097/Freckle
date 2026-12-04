import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import { useDiscovery } from "@/features/discovery/discovery";
import { recordMany, type Played } from "@/features/player/history";
import type { Song } from "@/types";

const isAndroid = /Android/i.test(navigator.userAgent);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const native = (cmd: string, args?: object) =>
  invoke<any>("plugin:player|call", { cmd, args });

export type Repeat = "off" | "one" | "all";

type Player = {
  queue: Song[];
  original: Song[];
  index: number;
  playing: boolean;
  loading: boolean;
  error: string | null;
  time: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: Repeat;
  play: (song: Song, list?: Song[]) => void;
  jump: (i: number) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (frac: number) => void;
  setVolume: (v: number) => void;
  stop: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  playNext: (song: Song) => void;
  addToQueue: (song: Song) => void;
};

type Set = (p: Partial<Player> | ((s: Player) => Partial<Player>)) => void;
type Get = () => Player;
type Engine = Pick<
  Player,
  "play" | "jump" | "toggle" | "next" | "prev" | "seek" | "setVolume" | "stop"
> & {
  reorder: (q: Song[], i: number) => void;
  setRepeat: (r: Repeat) => void;
  insert: (song: Song, at: number) => void;
};

function mix(list: Song[], first: Song): Song[] {
  const k = list.findIndex((s) => s.id === first.id);
  const rest = list.filter((_, i) => i !== k);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [first, ...rest];
}

function desktop(set: Set, get: Get): Engine {
  const audio = new Audio();
  audio.volume = 0.7;
  let token = 0;

  const load = async (i: number) => {
    const song = get().queue[i];
    if (!song) return;
    const mine = ++token;
    set({
      index: i,
      loading: true,
      error: null,
      time: 0,
      duration: song.duration ?? 0,
    });
    try {
      const url = await invoke<string>("resolve", { id: song.id });
      if (mine !== token) return;
      audio.src = url;
      await audio.play();
      set({ loading: false });
      useDiscovery.getState().record(song);
      if ("mediaSession" in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: song.title,
          artist: song.artist,
          album: song.album ?? "",
          artwork: song.cover ? [{ src: song.cover, sizes: "300x300" }] : [],
        });
      }
    } catch (e) {
      if (mine === token) set({ loading: false, error: String(e) });
    }
  };

  audio.addEventListener("timeupdate", () => set({ time: audio.currentTime }));
  audio.addEventListener("durationchange", () => {
    if (isFinite(audio.duration)) set({ duration: audio.duration });
  });
  audio.addEventListener("play", () => set({ playing: true }));
  audio.addEventListener("pause", () => set({ playing: false }));
  audio.addEventListener("ended", () => {
    if (get().repeat === "one") {
      audio.currentTime = 0;
      audio.play();
    } else {
      get().next();
    }
  });

  if ("mediaSession" in navigator) {
    const ms = navigator.mediaSession;
    ms.setActionHandler("play", () => get().toggle());
    ms.setActionHandler("pause", () => get().toggle());
    ms.setActionHandler("nexttrack", () => get().next());
    ms.setActionHandler("previoustrack", () => get().prev());
  }

  return {
    play: (song, list) => {
      const q = list ?? [song];
      set({ queue: q });
      load(
        Math.max(
          0,
          q.findIndex((s) => s.id === song.id),
        ),
      );
    },
    jump: (i) => load(i),
    toggle: () => {
      if (!audio.src) return;
      if (audio.paused) audio.play();
      else audio.pause();
    },
    next: () => {
      const { index, queue, repeat } = get();
      if (index + 1 < queue.length) load(index + 1);
      else if (repeat === "all" && queue.length) load(0);
      else audio.pause();
    },
    prev: () => {
      const { index } = get();
      if (audio.currentTime > 3 || index === 0) audio.currentTime = 0;
      else load(index - 1);
    },
    seek: (frac) => {
      const d = get().duration || audio.duration || 0;
      audio.currentTime = frac * d;
      set({ time: audio.currentTime });
    },
    setVolume: (v) => {
      audio.volume = v;
      set({ volume: v });
    },
    stop: () => {
      token++;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      set({
        queue: [],
        index: 0,
        playing: false,
        loading: false,
        error: null,
        time: 0,
        duration: 0,
      });
    },
    reorder: () => {},
    setRepeat: () => {},
    insert: () => {},
  };
}

function android(set: Set, get: Get): Engine {
  let hold = 0;
  let draining = false;
  const lock = (ms = 800) => {
    hold = Date.now() + ms;
  };
  const fail = (e: unknown) => set({ error: String(e), loading: false });
  const payload = (q: Song[]) =>
    JSON.stringify(
      q.map((s) => ({
        id: s.id,
        title: s.title,
        artist: s.artist,
        album: s.album,
        duration: s.duration,
        cover: s.cover,
      })),
    );

  const poll = async () => {
    if (document.hidden) return;
    try {
      const s = await native("state");
      if (Date.now() < hold || !s.connected || !s.count) return;
      const { queue } = get();
      if (!queue.length) return;
      const index = Math.min(s.index, queue.length - 1);
      set({
        index,
        playing: !!s.playWhenReady && (s.state === 2 || s.state === 3),
        loading: s.state === 2,
        time: s.position / 1000,
        duration:
          s.duration > 0 ? s.duration / 1000 : (queue[index]?.duration ?? 0),
        error: s.error || null,
        ...(typeof s.repeat === "number"
          ? { repeat: s.repeat === 1 ? "one" : s.repeat === 2 ? "all" : "off" }
          : {}),
      });
    } catch {
      /* ignore */
    }
  };

  const drain = async () => {
    if (draining) return;
    draining = true;
    try {
      const r = await native("peekHistory");
      const list = JSON.parse(r.items) as Played[];
      if (list.length && (await recordMany(list))) {
        await native("ackHistory", { upTo: Math.max(...list.map((x) => x.t)) });
      }
    } catch {
      /* ignore */
    } finally {
      draining = false;
    }
  };

  (async () => {
    try {
      const snap = await native("snapshot");
      const list = JSON.parse(snap.items) as Song[];
      if (list.length) {
        set({
          queue: list,
          index: snap.index,
          time: snap.position / 1000,
          duration: list[snap.index]?.duration ?? 0,
          playing: !!snap.playing,
        });
      }
    } catch {
      /* ignore */
    }
    setInterval(poll, 500);
    setInterval(drain, 2000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        poll();
        drain();
      }
    });
  })();

  return {
    play: (song, list) => {
      const q = list ?? [song];
      const i = Math.max(
        0,
        q.findIndex((s) => s.id === song.id),
      );
      lock();
      set({
        queue: q,
        index: i,
        loading: true,
        error: null,
        time: 0,
        duration: song.duration ?? 0,
        playing: true,
      });
      native("setQueue", {
        items: payload(q),
        index: i,
        play: true,
        position: 0,
      }).catch(fail);
    },
    jump: (i) => {
      lock();
      set((s) => ({
        index: i,
        loading: true,
        error: null,
        time: 0,
        duration: s.queue[i]?.duration ?? 0,
        playing: true,
      }));
      native("jump", { index: i }).catch(fail);
    },
    toggle: () => {
      lock();
      set((s) => ({ playing: !s.playing }));
      native("toggle").catch(fail);
    },
    next: () => {
      lock();
      set((s) => ({
        index:
          s.index + 1 < s.queue.length
            ? s.index + 1
            : s.repeat === "all"
              ? 0
              : s.index,
        time: 0,
        loading: true,
        playing: true,
      }));
      native("next").catch(fail);
    },
    prev: () => {
      lock();
      set((s) =>
        s.time > 3 || s.index === 0
          ? { time: 0 }
          : { index: s.index - 1, time: 0, loading: true },
      );
      native("prev").catch(fail);
    },
    seek: (frac) => {
      lock();
      const d = get().duration;
      set({ time: frac * d });
      native("seek", { ms: Math.round(frac * d * 1000) }).catch(fail);
    },
    setVolume: (v) => set({ volume: v }),
    stop: () => {
      lock();
      set({
        queue: [],
        index: 0,
        playing: false,
        loading: false,
        error: null,
        time: 0,
        duration: 0,
      });
      native("stop").catch(() => {});
    },
    reorder: (q, i) => {
      lock();
      native("reorder", { items: payload(q), index: i }).catch(fail);
    },
    setRepeat: (r) => {
      lock();
      native("setRepeat", {
        mode: r === "off" ? 0 : r === "one" ? 1 : 2,
      }).catch(fail);
    },
    insert: (song, at) => {
      lock();
      native("insert", { items: payload([song]), index: at }).catch(fail);
    },
  };
}

export const usePlayer = create<Player>((set, get) => {
  const { reorder, setRepeat, insert, ...eng } = isAndroid
    ? android(set, get)
    : desktop(set, get);
  return {
    queue: [],
    original: [],
    index: 0,
    playing: false,
    loading: false,
    error: null,
    time: 0,
    duration: 0,
    volume: 0.7,
    shuffle: false,
    repeat: "off",
    ...eng,
    play: (song, list) => {
      const q = list ?? [song];
      set({ original: q });
      eng.play(song, get().shuffle ? mix(q, song) : q);
    },
    stop: () => {
      eng.stop();
      set({ original: [] });
    },
    toggleShuffle: () => {
      const s = get();
      const cur = s.queue[s.index];
      if (!cur) {
        set({ shuffle: !s.shuffle });
        return;
      }
      if (!s.shuffle) {
        const q = mix(s.queue, cur);
        set({ shuffle: true, original: s.queue, queue: q, index: 0 });
        reorder(q, 0);
      } else {
        const orig = s.original.length ? s.original : s.queue;
        const i = Math.max(
          0,
          orig.findIndex((x) => x.id === cur.id),
        );
        set({ shuffle: false, queue: orig, index: i });
        reorder(orig, i);
      }
    },
    cycleRepeat: () => {
      const r = get().repeat;
      const next: Repeat = r === "off" ? "all" : r === "all" ? "one" : "off";
      set({ repeat: next });
      setRepeat(next);
    },
    playNext: (song) => {
      const s = get();
      if (!s.queue.length) {
        s.play(song);
        return;
      }
      const cur = s.queue[s.index];
      const q = [
        ...s.queue.slice(0, s.index + 1),
        song,
        ...s.queue.slice(s.index + 1).filter((x) => x.id !== song.id),
      ];
      const o = s.original.filter((x) => x.id !== song.id || x.id === cur.id);
      const oi = o.findIndex((x) => x.id === cur.id);
      o.splice(oi >= 0 ? oi + 1 : o.length, 0, song);
      set({ queue: q, original: o });
      reorder(q, s.index);
    },
    addToQueue: (song) => {
      console.log("addToQueue", song.id, new Error().stack);
      const s = get();
      if (!s.queue.length) {
        s.play(song);
        return;
      }
      set({ queue: [...s.queue, song], original: [...s.original, song] });
      insert(song, s.queue.length);
    },
  };
});

type Search = {
  query: string;
  results: Song[];
  loading: boolean;
  error: string | null;
  setQuery: (q: string) => void;
  run: () => Promise<void>;
};

export const useSearch = create<Search>((set, get) => ({
  query: "",
  results: [],
  loading: false,
  error: null,
  setQuery: (query) => set({ query }),
  run: async () => {
    const q = get().query.trim();
    if (!q) return;
    set({ loading: true, error: null });
    try {
      set({
        results: await invoke<Song[]>("search_songs", { query: q }),
        loading: false,
      });
    } catch (e) {
      set({ loading: false, error: String(e) });
    }
  },
}));
