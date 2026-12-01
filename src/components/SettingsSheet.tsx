import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ART_CATALOG, availableArtKeys } from "../art";
import { REALM } from "../i18n";
import { REALMS } from "../game/rules";
import { useGameState } from "../state/GameContext";
import { BiText, Button, Modal, ProgressBar } from "./ui";

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, backend, run, toast } = useGameState();
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [password, setPassword] = useState("");
  const realmIdx = REALMS.findIndex((r) => r.id === state.realm);
  const next = REALMS[realmIdx + 1];

  const exportData = async () => {
    const data = await backend.exportMyData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `immortal-life-${state.user.username}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast("success", { zh: "已导出你的数据", en: "Your data was exported" });
  };

  return (
    <Modal open={open} onClose={onClose} label="Settings">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-jade-700 text-xl font-bold text-white">
          {state.user.username.slice(0, 1).toUpperCase()}
        </span>
        <div>
          <div className="text-lg font-bold">{state.user.username}</div>
          <div className="text-sm text-ink-700">
            <BiText t={REALM[state.realm]} inline /> · {state.lifetimePoints} 修为 pts
          </div>
        </div>
      </div>

      <div className="mb-5 rounded-xl bg-paper-100 p-3 text-sm">
        <div className="mb-1 font-semibold">
          境界 <span className="font-normal opacity-70">Realm</span>
        </div>
        {next ? (
          <>
            <ProgressBar value={state.lifetimePoints - REALMS[realmIdx].min} max={next.min - REALMS[realmIdx].min} color="bg-gold-400" />
            <div className="mt-1 text-xs text-ink-700">
              距 {REALM[next.id].zh} 还差 {next.min - state.lifetimePoints} 修为 · {next.min - state.lifetimePoints} points to {REALM[next.id].en}
            </div>
          </>
        ) : (
          <div className="text-xs">已臻化境 · Highest realm reached</div>
        )}
        <div className="mt-2 text-xs text-ink-700/80">
          境界只是称号，来自每日修行积分，不影响资源。 Realms are titles from your daily points; they don't change rewards.
        </div>
      </div>

      <div className="mb-5 text-xs text-ink-700">
        时区 Timezone: <b>{state.user.timezone}</b> · 今日 Today: <b>{state.today}</b>
      </div>

      {backend.demo && (
        <div className="mb-5 rounded-xl border border-dashed border-gold-500 p-3">
          <div className="mb-2 text-sm font-semibold">
            演示工具 <span className="font-normal opacity-70">Demo tools (local mode)</span>
          </div>
          <p className="mb-2 text-xs text-ink-700">
            用于课堂演示：模拟进入下一天，或添加一位示例仙友来查看排行榜。 For demos: jump to the next day, or add a sample friend to see the leaderboard.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button kind="ghost" onClick={() => run(() => backend.demo!.advanceDays(1), () => ({ zh: "已进入下一天", en: "Moved to the next day" }))}>
              ⏭ 下一天 Next day
            </Button>
            {state.demoDayOffset > 0 && (
              <Button kind="ghost" onClick={() => run(() => backend.demo!.advanceDays(-state.demoDayOffset), () => ({ zh: "已回到今天", en: "Back to real today" }))}>
                ↺ 回到今天 Real today
              </Button>
            )}
            <Button kind="ghost" onClick={() => run(() => backend.demo!.createDemoFriend(), (n) => ({ zh: `${n} 成为了你的仙友`, en: `${n} is now your friend` }))}>
              🤝 示例仙友 Sample friend
            </Button>
          </div>
          {state.demoDayOffset > 0 && <div className="mt-2 text-xs text-cinnabar-600">模拟时间 +{state.demoDayOffset} 天 · Simulated +{state.demoDayOffset} day(s)</div>}
        </div>
      )}

      <div className="mb-5">
        <Button
          kind="ghost"
          className="w-full justify-between"
          onClick={() => {
            onClose();
            navigate("/art");
          }}
        >
          <span>🎨 Art Gallery (美术图鉴)</span>
          <span className="text-xs font-normal">
            {availableArtKeys().length}/{Object.keys(ART_CATALOG).length} ready
          </span>
        </Button>
      </div>

      <div className="mb-5">
        <div className="mb-2 text-sm font-semibold">
          隐私 <span className="font-normal opacity-70">Privacy</span>
        </div>
        <p className="mb-2 text-xs text-ink-700">
          你的原始记录只保存在本浏览器中，仙友只能看到游戏积分和公开宗门。 Raw records stay in this browser; friends only see game points and your public sect.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button kind="ghost" onClick={exportData}>
            ⬇ 导出数据 Export
          </Button>
          <Button kind="danger" onClick={() => setConfirmDelete((v) => !v)}>
            删除账号 Delete account
          </Button>
        </div>
        {confirmDelete && (
          <form
            className="mt-3 flex flex-col gap-2 rounded-xl bg-cinnabar-400/10 p-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(async () => {
                await backend.deleteAccount(password);
                return true;
              });
              if (ok !== undefined) onClose();
            }}
          >
            <label className="text-xs">
              输入密码确认，所有数据将被永久删除。 Enter your password; everything will be deleted.
              <input type="password" className="input mt-1" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </label>
            <Button kind="danger" type="submit" disabled={!password}>
              确认删除 Delete forever
            </Button>
          </form>
        )}
      </div>

      <div className="flex justify-between gap-2">
        <Button kind="ghost" onClick={onClose}>
          关闭 Close
        </Button>
        <Button kind="secondary" onClick={() => run(() => backend.signOut())}>
          退出登录 Sign out
        </Button>
      </div>
    </Modal>
  );
}
