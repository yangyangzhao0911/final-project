import { useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Toasts } from "./ui";
import { GameHud } from "./GameHud";
import { QuickLog } from "./QuickLog";
import { SettingsSheet } from "./SettingsSheet";
import { TutorialGuide } from "./TutorialGuide";
import { SeclusionChip, SeclusionOverlay, SeclusionWatcher } from "./Seclusion";
import { AchievementWatcher } from "./Achievements";
import { CheatMode } from "./CheatMode";
import { MissionWatcher } from "./Missions";
import { CompanionEvolution } from "./CompanionEvolution";

/**
 * The game shell (V5): no website header or tab bar. The map and every place page
 * are full-screen; the HUD floats on top, the Quick Log talisman sits bottom-right.
 */
export function Layout({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(false);
  const { pathname } = useLocation();
  // pages that are not places (the art gallery) get a simple centred column below the HUD
  const plain = pathname !== "/" && !pathname.startsWith("/place/") && !pathname.startsWith("/visit/");
  return (
    <div className="min-h-screen bg-paper-100">
      <Toasts />
      <GameHud onSettings={() => setSettings(true)} />
      <main className={plain ? "mx-auto max-w-5xl px-4 pb-28 pt-20" : ""}>{children}</main>
      <QuickLog />
      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
      <TutorialGuide />
      <SeclusionWatcher />
      <AchievementWatcher />
      <MissionWatcher />
      <CompanionEvolution />
      <SeclusionChip />
      <SeclusionOverlay />
      <CheatMode />
    </div>
  );
}
