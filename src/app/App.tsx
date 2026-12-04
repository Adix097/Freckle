import DebugBadge from "@/lib/DebugBadge";
import SongMenuHost from "@/features/songs/SongMenu";
import { useProfile } from "@/features/profile/profile";
import { useEffect, useState } from "react";
import type { Release, View } from "@/types/index";
import { useAuth } from "@/features/auth/auth";
import { useLibrary } from "@/features/library/library";
import { useDiscovery } from "@/features/discovery/discovery";
import { usePlayer } from "@/features/player/store";
import { useMobile } from "@/hooks/useMobile";
import TopBar from "@/components/layout/TopBar";
import SidePanel from "@/components/layout/SidePanel";
import Deck from "@/features/player/components/Deck";
import LibraryView from "@/features/library/LibraryView";
import AlbumView from "@/features/library/AlbumView";
import Overlay from "@/components/shared/Overlay";
import AuthScreen from "@/features/auth/AuthScreen";
import Account from "@/features/profile/Account";
import MobileShell from "@/components/layout/MobileShell";
import { Dig, Home, Placeholder } from "@/features/discovery/views";

function Shell() {
  const mobile = useMobile();
  const [view, setView] = useState<View>("home");
  const [album, setAlbum] = useState<Release | null>(null);
  const go = (v: View) => {
    setAlbum(null);
    setView(v);
  };

  useEffect(() => {
    useLibrary.setState({ liked: [], likedIds: new Set(), playlists: [] });
    useDiscovery.setState({ recent: [] });
    useLibrary.getState().load();
    useProfile.setState({ avatar: null });
    useProfile.getState().load();
    return () => {
      usePlayer.getState().stop();
    };
  }, []);

  const page = album ? (
    <AlbumView release={album} onBack={() => setAlbum(null)} />
  ) : (
    <>
      {view === "home" && <Home onOpen={setAlbum} />}
      {view === "dig" && <Dig />}
      {view === "library" && <LibraryView />}
      {view === "echo" && <Placeholder name="Echo" branch="feat/echo" />}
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
      <DebugBadge />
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
