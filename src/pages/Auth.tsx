import { useState } from "react";
import { APP_NAME, APP_TAGLINE, errorText, type Bi } from "../i18n";
import { browserTimezone } from "../game/time";
import { useGame } from "../state/GameContext";
import { WorldMap } from "../components/map/WorldMap";
import { Button, L, ResIcon, Toasts } from "../components/ui";

const PREVIEW_LEVELS = { hall: 4, mine: 3, array: 3 };
const PREVIEW_DECOR = { 1: "peach", 2: "bamboo", 3: "spring", 4: "peony", 5: "bamboo", 6: "peach" };

export function AuthPage({ onReplayStory }: { onReplayStory?: () => void }) {
  const { backend, refresh } = useGame();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<Bi | null>(null);
  const [busy, setBusy] = useState(false);
  const tz = browserTimezone();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "signup") await backend.signUp(username, password, tz);
      else await backend.signIn(username, password);
      // Always land on the sect home, not wherever the previous account left off.
      window.location.hash = "#/";
      await refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper-100">
      <Toasts />
      <div className="mx-auto grid max-w-5xl items-center gap-6 px-4 py-8 md:grid-cols-[1.2fr_1fr] md:py-14">
        <div>
          <div className="mb-1 flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-cinnabar-500 font-serif text-2xl font-black text-white">仙</span>
            <div>
              <h1 className="font-serif text-3xl font-black text-ink-900">
                {APP_NAME.en}{" "}
                <span lang="zh" className="text-xl font-bold text-ink-700">
                  ({APP_NAME.zh})
                </span>
              </h1>
              <div className="text-sm text-ink-700">
                <L t={APP_TAGLINE} />
              </div>
            </div>
          </div>
          <div className="my-4 overflow-hidden rounded-3xl border border-paper-200 shadow-sm">
            <WorldMap
              className="h-[320px] w-full sm:h-[380px]"
              levels={PREVIEW_LEVELS}
              decorations={PREVIEW_DECOR}
              focus="island"
              title="Preview"
              showControls={false}
            />
          </div>
          <ul className="grid gap-2 text-sm text-ink-800 sm:grid-cols-2">
            <li>
              🧘 <L t={{ en: "Log six daily habits in seconds", zh: "记录饮食、运动、户外、睡眠、饮水和学习" }} />
            </li>
            <li>
              <ResIcon r="stone" /> <L t={{ en: "Claim rewards and upgrade your sect", zh: "领取灵石与灵气，升级宗门建筑" }} />
            </li>
            <li>
              <ResIcon r="wen" /> <L t={{ en: "Study to earn decorations", zh: "学习赚文心，种下花木" }} />
            </li>
            <li>
              🤝 <L t={{ en: "Weekly leaderboard with friends", zh: "与仙友比拼每周积分" }} />
            </li>
          </ul>
        </div>

        <form onSubmit={submit} className="rounded-3xl border border-paper-200 bg-paper-50 p-6 shadow-sm">
          {mode === "signup" && (
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-ink-700" aria-label="Step 1 of 4">
              {[1, 2, 3, 4].map((s) => (
                <span key={s} className={`h-2 flex-1 rounded-full ${s === 1 ? "bg-cinnabar-500" : "bg-paper-200"}`} />
              ))}
              <span className="whitespace-nowrap">Step 1 of 4</span>
            </div>
          )}
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-paper-200 p-1 text-sm font-semibold">
            {(["signup", "signin"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`min-h-[40px] rounded-lg ${mode === m ? "bg-white shadow-sm" : "text-ink-700"}`}
              >
                {m === "signup" ? "Sign up (入门)" : "Sign in (登录)"}
              </button>
            ))}
          </div>
          <label className="mb-3 block text-sm font-semibold">
            <L t={{ en: "Username", zh: "道号" }} />
            <input className="input mt-1" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required minLength={3} maxLength={20} />
          </label>
          <label className="mb-4 block text-sm font-semibold">
            <L t={{ en: "Password", zh: "密码" }} />
            <input
              className="input mt-1"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={6}
            />
          </label>
          {error && (
            <div className="mb-3 rounded-lg bg-cinnabar-400/15 px-3 py-2 text-sm text-cinnabar-600" role="alert">
              <L block t={error} />
            </div>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {mode === "signup" ? "Create account (创建账号) →" : "Enter the sect (进入宗门)"}
          </Button>
          {mode === "signup" && (
            <p className="mt-3 text-xs text-ink-700">
              Timezone (时区): {tz}. You start with 150 Spirit Stones and 100 Qi.
            </p>
          )}
          {onReplayStory && (
            <button type="button" onClick={onReplayStory} className="mt-3 text-xs font-semibold text-jade-700 underline">
              ↺ Watch the story again (重温序章)
            </button>
          )}
          <L
            block
            className="mt-4 border-t border-paper-200 pt-3 text-xs text-ink-700/80"
            t={{ en: "This app uses no outside services; accounts and records stay in this browser.", zh: "本应用不连接任何外部服务：账号与记录只保存在这台设备的浏览器里。" }}
          />
        </form>
      </div>
    </div>
  );
}
