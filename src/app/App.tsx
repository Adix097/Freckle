import { maintain } from "@/lib/maintenance";
import { useEffect, useRef, useState } from "react";
import type { View } from "@/types";
import { useAuth } from "@/features/auth/auth";
import AuthScreen from "@/features/auth/AuthScreen";
import { useLibrary } from "@/features/library/library";
import { useLibNav } from "@/features/library/nav";
import { usePins } from "@/features/library/pins";
import { useDiscovery } from "@/features/discovery/discovery";
import { useProfile } from "@/features/profile/profile";
import { useEcho } from "@/features/echo/echo";
import EchoView from "@/features/echo/EchoView";
import { usePlayer } from "@/features/player/store";
import { useNav } from "@/lib/nav";
import { useUi } from "@/lib/ui";
import { useMobile } from "@/hooks/useMobile";
import { useMedia } from "@/hooks/useMedia";
import TopBar from "@/components/layout/TopBar";
import SidePanel from "@/components/layout/SidePanel";
import LeftNav from "@/components/layout/LeftNav";
import MobileShell from "@/components/layout/MobileShell";
import Deck from "@/features/player/components/Deck";
import LibraryView from "@/features/library/LibraryView";
import AlbumView from "@/features/library/AlbumView";
import ArtistView from "@/features/library/ArtistView";
import Overlay from "@/components/shared/Overlay";
import Account from "@/features/profile/Account";
import SongMenuHost from "@/features/songs/SongMenu";
import { Dig, Home } from "@/features/discovery/views";

function Shell() {
  const mobile = useMobile();
  const wide = useMedia("(min-width: 1024px)");
  const deckWide = useUi((s) => s.wide);
  const deckNarrow = useUi((s) => s.narrow);
  const queueWidth = useUi((s) => s.queueWidth);
  const setQueueWidth = useUi((s) => s.setQueueWidth);
  const closeNarrow = useUi((s) => s.closeNarrow);
  const resizingQueue = useRef(false);
  const [view, setView] = useState<View>("home");
  const stack = useNav((s) => s.stack);
  const { openAlbum, back } = useNav();
  const top = stack[stack.length - 1];
  const showSide = wide && deckWide;

  const go = (v: View) => {
    useNav.getState().clear();
    useLibNav.getState().setOpen(null);
    setView(v);
  };
  const openPlaylist = (id: string) => {
    useNav.getState().clear();
    setView("library");
    useLibNav.getState().setOpen(id);
  };

  useEffect(() => {
    useLibrary.setState({ liked: [], likedIds: new Set(), playlists: [] });
    useDiscovery.setState({ recent: [] });
    usePins.setState({ items: [], ids: [] });
    useProfile.setState({ avatar: null });
    useNav.getState().clear();
    useLibrary.getState().load();
    useProfile.getState().load();
    useEcho.getState().resume();
    maintain();
    return () => {
      usePlayer.getState().stop();
    };
  }, []);

  const page = top ? (
    top.kind === "album" ? (
      <AlbumView
        key={top.release.browseId}
        release={top.release}
        onBack={back}
      />
    ) : (
      <ArtistView key={top.id} id={top.id} onBack={back} />
    )
  ) : (
    <>
      {view === "home" && <Home onOpen={openAlbum} onPlaylist={openPlaylist} />}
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
        <div className="scheme-dark app-backdrop grid h-dvh grid-rows-[64px_minmax(0,1fr)_88px] overflow-hidden font-sans text-bone">
          <TopBar setView={go} />
          <div
            className="relative grid min-h-0 gap-0"
            style={{
              gridTemplateColumns: showSide
                ? `184px minmax(0,1fr) ${queueWidth}px`
                : "184px minmax(0,1fr)",
            }}
          >
            <LeftNav view={view} setView={go} />
            <main className="min-h-0 overflow-y-auto border-r border-slate/70 px-3 pb-8 pr-5 scrollbar-none min-[1200px]:px-5">
              <div className="mx-auto w-full max-w-[1500px]">{page}</div>
            </main>
            {showSide && (
              <>
                <SidePanel docked />
                <div
                  role="separator"
                  aria-label="Resize queue panel"
                  aria-orientation="vertical"
                  className="absolute bottom-0 top-0 z-20 w-2 cursor-col-resize touch-none"
                  style={{ right: queueWidth - 4 }}
                  onPointerDown={(e) => {
                    resizingQueue.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (!resizingQueue.current) return;
                    setQueueWidth(window.innerWidth - e.clientX);
                  }}
                  onPointerUp={(e) => {
                    resizingQueue.current = false;
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }}
                />
              </>
            )}
          </div>
          <Deck />
        </div>
      )}
      {!mobile && !wide && deckNarrow && (
        <div
          className="fixed inset-x-0 bottom-[88px] top-16 z-40 bg-ink/70"
          onClick={closeNarrow}
        >
          <div
            className="absolute inset-y-0 right-0 w-[min(340px,92vw)] p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <SidePanel />
          </div>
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
