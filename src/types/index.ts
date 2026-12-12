export type Song = {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  duration: number | null;
  cover: string | null;
  artistId?: string | null;
  albumId?: string | null;
};

export type Release = {
  browseId: string;
  title: string;
  artist: string;
  kind: string;
  cover: string | null;
};

export type Lyrics = {
  synced: { t: number; text: string }[] | null;
  plain: string | null;
};

export type View = "home" | "dig" | "library" | "echo";

export type ArtistHit = { browseId: string; name: string; subtitle: string; cover: string | null };

export type ArtistPageData = {
  name: string;
  cover: string | null;
  songs: Song[];
  moreSongs: string | null;
  albums: Release[];
  singles: Release[];
};
