import { useProfile } from "./profile";
import { useEffect, useState } from "react";
import type { Release, View } from "./types";
import { useAuth } from "./auth";
import { useLibrary } from "./library";
import { useDiscovery } from "./discovery";
import { usePlayer } from "./store";
import { useMobile } from "./useMobile";
import TopBar from "./components/TopBar";
import SidePanel from "./components/SidePanel";
import Deck from "./components/Deck";
import LibraryView from "./components/LibraryView";
import AlbumView from "./components/AlbumView";
import Overlay from "./components/Overlay";
import AuthScreen from "./components/AuthScreen";
import Account from "./components/Account";
import MobileShell from "./components/MobileShell";
import { Dig, Home, Placeholder } from "./views";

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
