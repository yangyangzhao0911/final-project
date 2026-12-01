import { useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { APP_NAME, NAV, REALM, label } from "../i18n";
import { useGameState } from "../state/GameContext";
import { ResourcePill, Toasts } from "./ui";
import { SettingsSheet } from "./SettingsSheet";
import { TutorialGuide } from "./TutorialGuide";

export function Layout({ children }: { children: ReactNode }) {
  const { state } = useGameState();
  const [settings, setSettings] = useState(false);
  const realm = REALM[state.realm];
  // The sect map is a full-screen game view; other pages are centred columns.
  const fullBleed = useLocation().pathname === "/";
  return (
    <div
      className={`min-h-screen bg-paper-100 bg-[radial-gradient(circle_at_20%_0%,#e7f2ea_0,transparent_45%),radial-gradient(circle_at_90%_10%,#f7ead0_0,transparent_40%)] ${fullBleed ? "pb-[61px] md:pb-0" : "pb-24 md:pb-8"}`}
    >
      <Toasts />
      <header className="sticky top-0 z-40 border-b border-paper-200 bg-paper-50/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cinnabar-500 font-serif text-lg font-black text-white">仙</span>
            <div className="hidden min-w-0 leading-tight sm:block">
              <div className="font-serif text-base font-bold text-ink-900">{APP_NAME.en}</div>
              <div lang="zh" className="text-[11px] text-ink-700/70">
                ({APP_NAME.zh})
              </div>
            </div>
          </div>
          <nav className="ml-4 hidden gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <NavLink
                key={n.path}
                to={n.path}
                end={n.path === "/"}
                className={({ isActive }) =>
                  `flex flex-col rounded-lg px-3 py-1 text-sm font-semibold leading-tight transition ${isActive ? "bg-jade-700 text-white" : "text-ink-800 hover:bg-paper-200"}`
                }
              >
                <span>{n.label.en}</span>
                <span lang="zh" className="text-[11px] font-normal opacity-75">
                  ({n.label.zh})
                </span>
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <ResourcePill resource="stone" amount={state.balances.stone} />
            <ResourcePill resource="qi" amount={state.balances.qi} />
            <ResourcePill resource="wen" amount={state.balances.wen} />
            <button
              onClick={() => setSettings(true)}
              className="ml-1 grid h-10 w-10 place-items-center rounded-full border border-paper-200 bg-white text-sm font-bold text-jade-700 hover:bg-paper-100"
              aria-label="Me / settings (我的)"
              title={`${state.user.username} · ${label(realm)}`}
            >
              {state.user.username.slice(0, 1).toUpperCase()}
            </button>
          </div>
        </div>
      </header>

      <main className={fullBleed ? "" : "mx-auto max-w-5xl px-4 py-4"}>{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-paper-200 bg-paper-50/95 backdrop-blur md:hidden" aria-label="Main">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.map((n) => (
            <NavLink
              key={n.path}
              to={n.path}
              end={n.path === "/"}
              className={({ isActive }) =>
                `flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${isActive ? "text-cinnabar-500" : "text-ink-700"}`
              }
            >
              <span className="text-xl" aria-hidden>
                {n.icon}
              </span>
              <span>{n.label.en}</span>
              <span lang="zh" className="-mt-1 text-[9px] font-normal opacity-70">
                ({n.label.zh})
              </span>
            </NavLink>
          ))}
        </div>
      </nav>
      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
      <TutorialGuide />
    </div>
  );
}
