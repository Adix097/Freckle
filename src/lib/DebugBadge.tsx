import { useEffect } from "react";
import { usePlayer } from "@/features/player/store";

const counts = { add: 0, next: 0, play: 0 };
let wrapped = false;

export default function DebugBadge() {
  const queue = usePlayer((s) => s.queue);
  useEffect(() => {
    if (wrapped) return;
    wrapped = true;
    const st = usePlayer.getState();
    const a = st.addToQueue;
    const n = st.playNext;
    const p = st.play;
    usePlayer.setState({
      addToQueue: (s) => {
        counts.add++;
        a(s);
      },
      playNext: (s) => {
        counts.next++;
        n(s);
      },
      play: (s, l) => {
        counts.play++;
        p(s, l);
      },
    });
  }, []);
  return (
    <div className="fixed bottom-36 left-2 z-[70] rounded bg-bone px-2 py-1 text-[11px] font-bold text-ink">
      queue {queue.length} · adds {counts.add} · next {counts.next} · play{" "}
      {counts.play}
    </div>
  );
}
