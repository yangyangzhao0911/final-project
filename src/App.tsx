import { useState } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { useGame } from "./state/GameContext";
import { AuthPage } from "./pages/Auth";
import { SectPage } from "./pages/Sect";
import { PracticePage } from "./pages/Practice";
import { PetPage } from "./pages/Pet";
import { GardenPage } from "./pages/Garden";
import { FriendsPage } from "./pages/Friends";
import { ArtGalleryPage } from "./pages/ArtGallery";
import { MapReferencePage } from "./pages/MapReference";
import { TitleScreen } from "./pages/Title";
import { Prologue } from "./pages/Prologue";
import { FoundingPage } from "./pages/Founding";
import { DawnBellPage } from "./pages/DawnBell";

/** Shown once per tab session: reloading mid-play doesn't bring the title back. */
const BEGUN_KEY = "immortal-life.begun";
/** The story is shown once per browser (replayable from the sign-in screen). */
const PROLOGUE_KEY = "immortal-life.prologueSeen";

function read(store: () => Storage, key: string): string | null {
  try {
    return store().getItem(key);
  } catch {
    return null;
  }
}
function write(store: () => Storage, key: string, value: string) {
  try {
    store().setItem(key, value);
  } catch {
    /* storage unavailable — the flag just won't persist */
  }
}

/**
 * Opening flow (proposal-v2 §2):
 * Title → (Prologue → Sign up / Sign in) → Founding → Dawn Bell → sect map (+ tutorial).
 */
export default function App() {
  const { state, loading, signedIn } = useGame();
  const [begun, setBegun] = useState(() => read(() => sessionStorage, BEGUN_KEY) === "1");
  const [prologueSeen, setPrologueSeen] = useState(() => read(() => localStorage, PROLOGUE_KEY) === "1");
  const [replayStory, setReplayStory] = useState(false);

  // Static layout reference for artists (no sign-in needed): #/map-reference
  if (typeof window !== "undefined" && window.location.hash.startsWith("#/map-reference")) return <MapReferencePage />;
  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper-100 font-serif text-xl text-ink-700">
        <span className="pulse">
          Immortal Life <span lang="zh">(万道仙宗)</span>…
        </span>
      </div>
    );
  }
  if (!begun) {
    return (
      <TitleScreen
        username={signedIn && state ? state.user.username : null}
        onBegin={() => {
          write(() => sessionStorage, BEGUN_KEY, "1");
          setBegun(true);
        }}
      />
    );
  }
  if (!signedIn || !state) {
    if (!prologueSeen || replayStory) {
      return (
        <Prologue
          onDone={() => {
            write(() => localStorage, PROLOGUE_KEY, "1");
            setPrologueSeen(true);
            setReplayStory(false);
          }}
        />
      );
    }
    return <AuthPage onReplayStory={() => setReplayStory(true)} />;
  }
  if (!state.onboarding.founded) return <FoundingPage />;
  if (state.dawnBellDue) return <DawnBellPage />;

  // HashRouter so the static build works on any host (GitHub Pages, a USB stick, file server) with no rewrites.
  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<SectPage />} />
          <Route path="/practice" element={<PracticePage />} />
          <Route path="/pet" element={<PetPage />} />
          <Route path="/garden" element={<GardenPage />} />
          <Route path="/friends" element={<FriendsPage />} />
          <Route path="/art" element={<ArtGalleryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
}
