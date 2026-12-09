import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import {
  onLoaded,
  setRouter,
  usePlayer,
  type Router,
} from "@/features/player/store";
import type { Song } from "@/types";

export type Member = { id: string; name: string | null; avatar: string | null };
export type Entry = { eid: string; song: Song; by: string; name: string };
export type RoomState = {
  queue: Entry[];
  current: string | null;
  playing: boolean;
  pos: number;
  at: number;
  starting: { eid: string; deadline: number; ready: string[] } | null;
};
type Snap = { state: RoomState; v: number; now: number; members: Member[] };
type Entered = Snap & { code: string; token: string };
type Status = "idle" | "joining" | "live" | "reconnecting";

type Echo = {
  room: { code: string; token: string } | null;
  state: RoomState | null;
  members: Member[];
  v: number;
  offset: number;
  status: Status;
  error: string | null;
  create: () => Promise<void>;
  join: (code: string) => Promise<void>;
  leave: () => Promise<void>;
  resume: () => Promise<void>;
  act: (action: string, args?: object) => Promise<void>;
};

const KEY = "freckle.echo";
const isAndroid = /Android/i.test(navigator.userAgent);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const slim = (s: Song) => ({
  id: s.id,
  title: s.title,
  artist: s.artist,
  album: s.album,
  duration: s.duration,
  cover: s.cover,
});
const nice = (m: string) =>
  /room not found/i.test(m) ? "No Echo with that code." : m;

const nativeCall = (cmd: string, args?: object) =>
  invoke("plugin:player|call", { cmd, args });

async function startNative(code: string, token: string) {
  for (let i = 0; i < 6; i++) {
    try {
      await nativeCall("echoStart", {
        url: import.meta.env.VITE_SUPABASE_URL,
        key: import.meta.env.VITE_SUPABASE_KEY,
        code,
        token,
      });
      return;
    } catch {
      await sleep(700);
    }
  }
}

export const useEcho = create<Echo>((set, get) => {
  let channel: RealtimeChannel | null = null;
  let chanOk = false;
  let tickTimer: number | undefined;
  let beatTimer: number | undefined;
  let clockTimer: number | undefined;
  let startTimer: number | undefined;
  let lastBeat = 0;
  let lastSync = 0;
  let roomQ: Song[] = [];

  const serverNow = () => Date.now() + get().offset;

  async function syncClock(samples = 5) {
    let best: { rtt: number; off: number } | null = null;
    for (let i = 0; i < samples; i++) {
      const t0 = Date.now();
      const { data, error } = await supabase.rpc("echo_now");
      const t1 = Date.now();
      if (!error && data != null) {
        const rtt = t1 - t0;
        const off = Number(data) - (t0 + rtt / 2);
        if (!best || rtt < best.rtt) best = { rtt, off };
      }
      await sleep(120);
    }
    if (best) set({ offset: best.off });
  }

  function tick() {
    const s = get().state;
    if (!get().room || !s) return;
    if (isAndroid) {
      // The player service drives the music; this screen only shows the room.
      if (usePlayer.getState().queue !== roomQ)
        usePlayer.setState({ queue: roomQ });
      return;
    }
    const now = serverNow();
    const idx = s.current ? s.queue.findIndex((e) => e.eid === s.current) : -1;
    if (idx < 0) {
      usePlayer.getState().applyRoom(roomQ, 0, 0, false, null);
      return;
    }
    if (
      s.starting &&
      now > s.starting.deadline + 400 &&
      Date.now() - lastSync > 1500
    ) {
      lastSync = Date.now();
      void act("sync");
    }
    const startsIn = s.playing ? s.at - now : 0;
    if (startsIn > 0) {
      clearTimeout(startTimer);
      startTimer = window.setTimeout(tick, startsIn);
    }
    const playing = s.playing && startsIn <= 0;
    const elapsed = playing ? now - s.at : 0;
    const dur = roomQ[idx]?.duration ?? 0;
    let pos = (s.pos + elapsed) / 1000;
    if (dur > 0 && pos > dur) {
      if (s.playing && Date.now() - lastSync > 1500) {
        lastSync = Date.now();
        void act("sync");
      }
      pos = dur;
    }
    usePlayer
      .getState()
      .applyRoom(roomQ, idx, Math.max(0, pos), playing, s.current);
  }

  function apply(p: Snap) {
    if (p.v < get().v) return;
    roomQ = p.state.queue.map((e) => e.song);
    set({ state: p.state, v: p.v, members: p.members ?? [] });
    tick();
  }

  async function act(action: string, args: object = {}) {
    const r = get().room;
    if (!r) return;
    const { data, error } = await supabase.rpc("echo_act", {
      p_code: r.code,
      p_token: r.token,
      p_action: action,
      p_args: args,
    });
    if (error) {
      if (/not in this room/i.test(error.message)) {
        await endLocal("This Echo has ended.");
        return;
      }
      set({ error: error.message });
      return;
    }
    set({ error: null });
    lastBeat = Date.now();
    apply(data as Snap);
  }

  const beat = () => act("beat");

  async function playNow(song: Song) {
    await act("add", { song: slim(song), mode: "next" });
    const s = get().state;
    if (!s) return;
    const from = Math.max(
      0,
      s.current ? s.queue.findIndex((e) => e.eid === s.current) : 0,
    );
    const found = s.queue.find((e, i) => e.song.id === song.id && i >= from);
    if (found && found.eid !== s.current) await act("jump", { eid: found.eid });
  }

  const router: Router = {
    toggle: () => {
      const s = get().state;
      if (s) void act(s.playing || s.starting ? "pause" : "play");
    },
    next: () => {
      const s = get().state;
      if (s?.current) void act("next", { from: s.current });
    },
    prev: () => {
      const s = get().state;
      if (s?.current) void act("prev", { from: s.current });
    },
    seek: (frac) => {
      const s = get().state;
      if (!s?.current) return;
      const d =
        s.queue.find((e) => e.eid === s.current)?.song.duration ??
        Math.round(usePlayer.getState().duration);
      if (d > 0) void act("seek", { pos: Math.round(frac * d * 1000) });
    },
    jump: (i) => {
      const e = get().state?.queue[i];
      if (e) void act("jump", { eid: e.eid });
    },
    play: (song) => void playNow(song),
    playNext: (song) => void act("add", { song: slim(song), mode: "next" }),
    addToQueue: (song) => void act("add", { song: slim(song), mode: "end" }),
    leave: () => void get().leave(),
  };

  const onVisible = () => {
    if (!document.hidden) void beat();
  };
  const onOnline = () => void beat();

  function stopTimers() {
    clearInterval(tickTimer);
    clearInterval(beatTimer);
    clearInterval(clockTimer);
    clearTimeout(startTimer);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("online", onOnline);
  }

  function startTimers() {
    stopTimers();
    tickTimer = window.setInterval(tick, 250);
    beatTimer = window.setInterval(() => {
      const every = chanOk ? 12000 : 3000;
      if (Date.now() - lastBeat >= every) void beat();
    }, 1000);
    clockTimer = window.setInterval(() => void syncClock(3), 120000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
  }

  function subscribe(code: string) {
    channel = supabase
      .channel(`echo:${code}`, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "state" }, (m) => apply(m.payload as Snap))
      .subscribe((status) => {
        if (!get().room) return;
        chanOk = status === "SUBSCRIBED";
        if (chanOk) {
          set({ status: "live" });
          void beat();
        } else if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          set({ status: "reconnecting" });
        }
      });
  }

  async function endLocal(message: string | null = null) {
    if (isAndroid) await nativeCall("echoStop").catch(() => {});
    stopTimers();
    if (channel) {
      void supabase.removeChannel(channel);
      channel = null;
    }
    chanOk = false;
    roomQ = [];
    localStorage.removeItem(KEY);
    set({
      room: null,
      state: null,
      members: [],
      status: "idle",
      v: 0,
      error: message,
    });
    setRouter(null);
    usePlayer.getState().stop();
  }

  async function enter(res: Entered) {
    set({
      room: { code: res.code, token: res.token },
      state: null,
      v: -1,
      members: [],
      status: "live",
      error: null,
    });
    localStorage.setItem(KEY, res.code);
    await syncClock();
    apply(res);
    subscribe(res.code);
    startTimers();
    setRouter(router);
    if (isAndroid) void startNative(res.code, res.token);
  }

  return {
    room: null,
    state: null,
    members: [],
    v: 0,
    offset: 0,
    status: "idle",
    error: null,
    act,

    create: async () => {
      set({ status: "joining", error: null });
      const { data, error } = await supabase.rpc("echo_create");
      if (error) return set({ status: "idle", error: nice(error.message) });
      await enter(data as Entered);
    },

    join: async (code) => {
      set({ status: "joining", error: null });
      const { data, error } = await supabase.rpc("echo_join", { p_code: code });
      if (error) return set({ status: "idle", error: nice(error.message) });
      await enter(data as Entered);
    },

    resume: async () => {
      if (get().room) return;
      const code = localStorage.getItem(KEY);
      if (!code) return;
      set({ status: "joining" });
      const { data, error } = await supabase.rpc("echo_join", { p_code: code });
      if (error) {
        localStorage.removeItem(KEY);
        set({ status: "idle" });
        return;
      }
      await enter(data as Entered);
    },

    leave: async () => {
      const r = get().room;
      if (!r) return;
      await endLocal();
      await supabase.rpc("echo_leave", { p_code: r.code, p_token: r.token });
    },
  };
});

onLoaded((key) => {
  const e = useEcho.getState();
  if (e.room && e.state?.starting?.eid === key)
    void e.act("ready", { eid: key });
});
