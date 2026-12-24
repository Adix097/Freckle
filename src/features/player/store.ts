import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import { useDiscovery } from "@/features/discovery/discovery";
import { recordMany, type Played } from "@/features/player/history";
import { notify } from "@/lib/notify";
import type { Song } from "@/types";

const isAndroid = /Android/i.test(navigator.userAgent);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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
  inRoom: boolean;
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
  applyRoom: (
    queue: Song[],
    index: number,
    posSec: number,
    playing: boolean,
    key: string | null,
  ) => void;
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
  sync: (
    q: Song[],
    i: number,
    pos: number,
    playing: boolean,
    key: string,
  ) => void;
};

export type Router = {
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (frac: number) => void;
  jump: (i: number) => void;
  play: (song: Song) => void;
  playNext: (song: Song) => void;
  addToQueue: (song: Song) => void;
  leave: () => void;
};

let router: Router | null = null;
let engineRef: Engine | null = null;
let readyCb: ((key: string) => void) | null = null;

export function onLoaded(fn: ((key: string) => void) | null) {
  readyCb = fn;
}

export function setRouter(r: Router | null) {
  router = r;
  usePlayer.setState({
    inRoom: !!r,
    shuffle: false,
    repeat: "off",
    original: [],
  });
  engineRef?.setRepeat("off");
}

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
  audio.preload = "auto";
  audio.volume = 0.7;
  let token = 0;
  let loadedKey: string | null = null;
  let cooldown = 0;
  let warmed = "";
  let fails = 0;
  const retried = new Set<string>();
  const urls = new Map<string, { url: string; at: number }>();

  const urlFor = async (id: string, fresh = false) => {
    if (!fresh) {
      const hit = urls.get(id);
      if (hit && Date.now() - hit.at < 30 * 60_000) return hit.url;
    }
    let last: unknown;
    for (let a = 0; a < 2; a++) {
      try {
        const url = await invoke<string>("resolve", { id });
        urls.set(id, { url, at: Date.now() });
        if (urls.size > 6) urls.delete(urls.keys().next().value as string);
        return url;
      } catch (e) {
        last = e;
        await sleep(500);
      }
    }
    throw last;
  };

  const giveUp = (song: Song, why: unknown) => {
    fails++;
    set({ loading: false, error: String(why).replace(/^Error:\s*/, "") });
    const { index, queue, inRoom } = get();
    if (!inRoom && fails < 3 && index + 1 < queue.length) {
      notify(`Couldn't play “${song.title}”. Skipped.`);
      void load(index + 1);
    } else {
      notify(`Couldn't play “${song.title}”.`);
      audio.pause();
    }
  };

  const load = async (
    i: number,
    opts?: {
      start?: () => number;
      play?: boolean;
      key?: string | null;
      fresh?: boolean;
    },
  ) => {
    const song = get().queue[i];
    if (!song) return;
    const mine = ++token;
    const key = opts?.key ?? null;
    loadedKey = key;
    set({
      index: i,
      loading: true,
      error: null,
      time: 0,
      duration: song.duration ?? 0,
    });
    try {
      const url = await urlFor(song.id, opts?.fresh);
      if (mine !== token) return;
      audio.src = url;
      if (key) {
        audio.addEventListener(
          "canplay",
          () => {
            if (mine === token) readyCb?.(key);
          },
          { once: true },
        );
      }
      if (opts?.start) {
        const start = opts.start;
        audio.addEventListener(
          "loadedmetadata",
          () => {
            const t = start();
            if (t > 0.3) audio.currentTime = t;
          },
          { once: true },
        );
      }
      if (opts?.play === false) {
        audio.pause();
        set({ loading: false });
      } else {
        await audio.play();
        set({ loading: false });
      }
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
      if (mine === token) giveUp(song, e);
    }
  };

  audio.addEventListener("timeupdate", () => {
    set({ time: audio.currentTime });
    const { queue, index } = get();
    const d = audio.duration;
    if (isFinite(d) && d - audio.currentTime < 25) {
      const nxt = queue[index + 1];
      if (nxt && warmed !== nxt.id) {
        warmed = nxt.id;
        urlFor(nxt.id).catch(() => {
          warmed = "";
        });
      }
    }
  });
  audio.addEventListener("durationchange", () => {
    if (isFinite(audio.duration)) set({ duration: audio.duration });
  });
  audio.addEventListener("play", () => set({ playing: true }));
  audio.addEventListener("pause", () => set({ playing: false }));
  audio.addEventListener("playing", () => {
    fails = 0;
    retried.clear();
  });
  audio.addEventListener("error", () => {
    const { index, queue } = get();
    const song = queue[index];
    if (!song || !audio.getAttribute("src")) return;
    if (!retried.has(song.id)) {
      retried.add(song.id);
      urls.delete(song.id);
      const at = audio.currentTime;
      void load(index, {
        start: () => at,
        play: true,
        key: loadedKey,
        fresh: true,
      });
      return;
    }
    giveUp(song, audio.error?.message || "The audio stream failed");
  });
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
      loadedKey = null;
      fails = 0;
      load(
        Math.max(
          0,
          q.findIndex((s) => s.id === song.id),
        ),
      );
    },
    jump: (i) => {
      loadedKey = null;
      fails = 0;
      load(i);
    },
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
      loadedKey = null;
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
    sync: (q, i, pos, playing, key) => {
      if (get().queue !== q) set({ queue: q });
      if (get().index !== i) set({ index: i });
      if (loadedKey !== key) {
        const t0 = Date.now();
        load(i, {
          start: () => pos + (playing ? (Date.now() - t0) / 1000 : 0),
          play: playing,
          key,
        });
        return;
      }
      if (audio.readyState >= 2 && !audio.seeking && Date.now() > cooldown) {
        if (Math.abs(audio.currentTime - pos) > (playing ? 0.7 : 0.3)) {
          audio.currentTime = pos;
          cooldown = Date.now() + 2500;
        }
      }
      if (playing && audio.paused && audio.readyState >= 1)
        audio.play().catch(() => {});
      if (!playing && !audio.paused) audio.pause();
    },
  };
}

function android(set: Set, get: Get): Engine {
  let hold = 0;
  let draining = false;
  let lastFail = 0;
  let curKey: string | null = null;
  let readyKey: string | null = null;
  let sig = "";
  let cool = 0;
  let tcool = 0;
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
      if (s.failAt && s.failAt !== lastFail) {
        if (Date.now() - s.failAt < 20_000)
          notify(`Couldn't play “${s.failTitle || "that song"}”. Skipped.`);
        lastFail = s.failAt;
      }
      if (
        s.connected &&
        s.count &&
        curKey &&
        s.state === 3 &&
        readyKey !== curKey
      ) {
        readyKey = curKey;
        readyCb?.(curKey);
      }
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
      curKey = null;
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
      curKey = null;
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
      curKey = null;
      readyKey = null;
      sig = "";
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
    sync: (q, i, pos, playing, key) => {
      if (document.hidden) return;
      const ids = q.map((s) => s.id).join(",");
      if (key !== curKey) {
        curKey = key;
        readyKey = null;
        sig = ids;
        cool = Date.now() + 3000;
        tcool = Date.now() + 1500;
        lock(1500);
        set({
          queue: q,
          index: i,
          loading: true,
          error: null,
          time: pos,
          duration: q[i]?.duration ?? 0,
          playing,
        });
        native("setQueue", {
          items: payload(q),
          index: i,
          play: playing,
          position: Math.round(pos * 1000),
        }).catch(fail);
        return;
      }
      if (ids !== sig) {
        sig = ids;
        set({ queue: q, index: i });
        lock();
        native("reorder", { items: payload(q), index: i }).catch(fail);
      } else {
        if (get().queue !== q) set({ queue: q });
        if (get().index !== i) set({ index: i });
      }
      const st = get();
      if (!st.loading && Date.now() > cool && Math.abs(st.time - pos) > 1.2) {
        cool = Date.now() + 3000;
        lock();
        set({ time: pos });
        native("seek", { ms: Math.round(pos * 1000) }).catch(fail);
      }
      if (!st.loading && st.playing !== playing && Date.now() > tcool) {
        tcool = Date.now() + 1500;
        lock();
        set({ playing });
        native("toggle").catch(fail);
      }
    },
  };
}

export const usePlayer = create<Player>((set, get) => {
  const { reorder, setRepeat, insert, sync, ...eng } = isAndroid
    ? android(set, get)
    : desktop(set, get);
  engineRef = { ...eng, reorder, setRepeat, insert, sync };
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
    inRoom: false,
    ...eng,
    play: (song, list) => {
      if (router) return router.play(song);
      const q = list ?? [song];
      set({ original: q });
      eng.play(song, get().shuffle ? mix(q, song) : q);
    },
    jump: (i) => (router ? router.jump(i) : eng.jump(i)),
    toggle: () => (router ? router.toggle() : eng.toggle()),
    next: () => (router ? router.next() : eng.next()),
    prev: () => (router ? router.prev() : eng.prev()),
    seek: (f) => (router ? router.seek(f) : eng.seek(f)),
    stop: () => {
      if (router) {
        router.leave();
        return;
      }
      eng.stop();
      set({ original: [] });
    },
    toggleShuffle: () => {
      if (router) return;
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
      if (router) return;
      const r = get().repeat;
      const next: Repeat = r === "off" ? "all" : r === "all" ? "one" : "off";
      set({ repeat: next });
      setRepeat(next);
    },
    playNext: (song) => {
      if (router) return router.playNext(song);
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
      if (router) return router.addToQueue(song);
      const s = get();
      if (!s.queue.length) {
        s.play(song);
        return;
      }
      set({ queue: [...s.queue, song], original: [...s.original, song] });
      insert(song, s.queue.length);
    },
    applyRoom: (q, i, pos, playing, key) => {
      if (!key || !q.length) {
        if (get().queue.length || get().playing) eng.stop();
        return;
      }
      sync(q, i, pos, playing, key);
    },
  };
});

type Search = {
  query: string;
  submitted: string;
  results: Song[];
  loading: boolean;
  error: string | null;
  setQuery: (q: string) => void;
  run: () => Promise<void>;
};

export const useSearch = create<Search>((set, get) => ({
  query: "",
  submitted: "",
  results: [],
  loading: false,
  error: null,
  setQuery: (query) => set({ query }),
  run: async () => {
    const q = get().query.trim();
    if (!q) return;
    set({ loading: true, error: null, submitted: q });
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
