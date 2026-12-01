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

export default function App() {
  const { state, loading, signedIn } = useGame();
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
  if (!signedIn || !state) return <AuthPage />;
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
