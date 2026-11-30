import { useState } from "react";
import { APP_NAME, APP_TAGLINE, errorText, type Bi } from "../i18n";
import { browserTimezone } from "../game/time";
import { useGame } from "../state/GameContext";
import { SectScene } from "../components/SectScene";
import { Button, Toasts } from "../components/ui";

export function AuthPage() {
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
              <h1 className="font-serif text-3xl font-black text-ink-900">{APP_NAME.zh}</h1>
              <div className="text-sm text-ink-700">
                {APP_NAME.en} · {APP_TAGLINE.zh} {APP_TAGLINE.en}
              </div>
            </div>
          </div>
          <div className="my-4 overflow-hidden rounded-3xl border border-paper-200 shadow-sm">
            <SectScene levels={{ hall: 3, mine: 3, array: 2 }} decorations={{ 1: "peach", 3: "spring", 4: "bamboo", 6: "peony" }} title="Preview" />
          </div>
          <ul className="grid gap-2 text-sm text-ink-800 sm:grid-cols-2">
            <li>🧘 记录饮食、运动、户外、睡眠、饮水和学习 <span className="opacity-70">Log six daily habits in seconds</span></li>
            <li>💎 领取灵石与灵气，升级宗门建筑 <span className="opacity-70">Claim rewards and upgrade your sect</span></li>
            <li>📜 学习赚文心，种下花木 <span className="opacity-70">Study to earn decorations</span></li>
            <li>🤝 与仙友比拼每周积分 <span className="opacity-70">Weekly leaderboard with friends</span></li>
          </ul>
        </div>

        <form onSubmit={submit} className="rounded-3xl border border-paper-200 bg-paper-50 p-6 shadow-sm">
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-paper-200 p-1 text-sm font-semibold">
            {(["signup", "signin"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`min-h-[40px] rounded-lg ${mode === m ? "bg-white shadow-sm" : "text-ink-700"}`}
              >
                {m === "signup" ? "入门 Sign up" : "登录 Sign in"}
              </button>
            ))}
          </div>
          <label className="mb-3 block text-sm font-semibold">
            道号 <span className="font-normal opacity-70">Username</span>
            <input className="input mt-1" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required minLength={3} maxLength={20} />
          </label>
          <label className="mb-4 block text-sm font-semibold">
            密码 <span className="font-normal opacity-70">Password</span>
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
              {error.zh} · {error.en}
            </div>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {mode === "signup" ? "开宗立派 Found my sect" : "进入宗门 Enter"}
          </Button>
          {mode === "signup" && (
            <p className="mt-3 text-xs text-ink-700">
              时区 Timezone: {tz}. 初始资源 150 灵石、100 灵气。 You start with 150 stones and 100 qi.
            </p>
          )}
          <p className="mt-4 border-t border-paper-200 pt-3 text-xs text-ink-700/80">
            本应用不连接任何外部服务：账号与记录只保存在这台设备的浏览器里。 This app uses no outside services; accounts and records stay in this browser.
          </p>
        </form>
      </div>
    </div>
  );
}
