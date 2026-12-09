import { useEffect, useState } from "react";
import type { Release, View } from "@/types";
import { useAuth } from "@/features/auth/auth";
import AuthScreen from "@/features/auth/AuthScreen";
import { useLibrary } from "@/features/library/library";
import { useLibNav } from "@/features/library/nav";
import { useDiscovery } from "@/features/discovery/discovery";
import { useProfile } from "@/features/profile/profile";
import { useEcho } from "@/features/echo/echo";
import EchoView from "@/features/echo/EchoView";
import { usePlayer } from "@/features/player/store";
import { useMobile } from "@/hooks/useMobile";
import TopBar from "@/components/layout/TopBar";
import SidePanel from "@/components/layout/SidePanel";
import MobileShell from "@/components/layout/MobileShell";
import Deck from "@/features/player/components/Deck";
import LibraryView from "@/features/library/LibraryView";
import AlbumView from "@/features/library/AlbumView";
import Overlay from "@/components/shared/Overlay";
import Account from "@/features/profile/Account";
import SongMenuHost from "@/features/songs/SongMenu";
import { Dig, Home } from "@/features/discovery/views";

function Shell() {
  const mobile = useMobile();
  const [view, setView] = useState<View>("home");
  const [album, setAlbum] = useState<Release | null>(null);

  const go = (v: View) => {
    setAlbum(null);
    useLibNav.getState().setOpen(null);
    setView(v);
  };
  const openPlaylist = (id: string) => {
    setAlbum(null);
    setView("library");
    useLibNav.getState().setOpen(id);
  };

  useEffect(() => {
    useLibrary.setState({ liked: [], likedIds: new Set(), playlists: [] });
    useDiscovery.setState({ recent: [] });
    useProfile.setState({ avatar: null });
    useLibrary.getState().load();
    useProfile.getState().load();
    useEcho.getState().resume();
    return () => {
      usePlayer.getState().stop();
    };
  }, []);

  const page = album ? (
    <AlbumView release={album} onBack={() => setAlbum(null)} />
  ) : (
    <>
      {view === "home" && <Home onOpen={setAlbum} onPlaylist={openPlaylist} />}
      {view === "dig" && <Dig />}
      {view === "library" && <LibraryView />}
      {view === "echo" && <EchoView onFindSongs={() => go("dig")} />}
    </>
  );

  return (
    <>
      {mobile ? (
        <MobileShell view={view} setView={go}>
          {page}
        </MobileShell>
      ) : (
        <div className="scheme-dark grid h-dvh grid-rows-[64px_1fr_92px] overflow-hidden bg-ink font-sans text-bone">
          <TopBar view={view} setView={go} />
          <div className="grid min-h-0 grid-cols-[1fr_300px] gap-4 px-4 pb-3">
            <main className="min-h-0 overflow-y-auto px-2 pb-6">{page}</main>
            <SidePanel />
          </div>
          <Deck />
        </div>
      )}
      <Overlay />
      <SongMenuHost />
      <Account />
    </>
  );
}

export default function App() {
  const { session, ready, locked, init } = useAuth();
  useEffect(() => {
    init();
  }, [init]);
  if (!ready) return <div className="h-dvh bg-ink" />;
  if (!session || locked) return <AuthScreen />;
  return <Shell />;
}
