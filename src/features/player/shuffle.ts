import { usePlayer } from "@/features/player/store";
import type { Song } from "@/types";

export function playShuffled(songs: Song[]) {
  if (!songs.length) return;
  usePlayer.setState({ shuffle: true });
  const start = songs[Math.floor(Math.random() * songs.length)];
  usePlayer.getState().play(start, songs);
}
