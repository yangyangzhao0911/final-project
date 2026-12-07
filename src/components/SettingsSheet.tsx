import { useRef, useState } from "react";
import { newRequestId } from "../api/backend";
import { parseBackupText, type BackupCheck } from "../game/backup";
import { useNavigate } from "react-router-dom";
import { ART_CATALOG, availableArtKeys } from "../art";
import { BACKUP, BUILDING, COMPANION, REALM, SOUND_HINT, SOUND_LABEL, restored } from "../i18n";
import { chime, setSoundOn, soundOn } from "../fx/sound";
import { REALMS } from "../game/rules";
import { useGameState } from "../state/GameContext";
import { Button, L, Modal, ProgressBar } from "./ui";

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, backend, run, toast } = useGameState();
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [password, setPassword] = useState("");
  const [sound, setSound] = useState(soundOn);
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ data: unknown; check: BackupCheck } | null>(null);

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const check = parseBackupText(text);
    let data: unknown = null;
    try {
      data = JSON.parse(text);
    } catch {
      /* the check already says why */
    }
    setPending({ data, check });
    if (fileInput.current) fileInput.current.value = "";
  };
  const importNow = async () => {
    if (!pending?.check.ok) return;
    const r = await run(
      () => backend.importBackup(newRequestId(), pending.data),
      (s) => restored(s.sectName),
    );
    if (r) {
      setPending(null);
      onClose();
      navigate("/");
    }
  };

  const exportData = async () => {
    const data = await backend.exportMyData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `immortal-life-${state.user.username}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast("success", { en: "Your data was exported", zh: "已导出你的数据" });
  };

  return (
    <Modal open={open} onClose={onClose} label="Settings">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-jade-700 text-xl font-bold text-white">
          {state.user.username.slice(0, 1).toUpperCase()}
        </span>
        <div>
          <div className="text-lg font-bold">{state.user.username}</div>
          <div className="text-sm font-semibold text-jade-700">
            {state.sectName} · {COMPANION[state.companion].emoji} {state.companionName}
          </div>
          <div className="text-sm text-ink-700">
            <L t={REALM[state.realm]} /> · {state.lifetimePoints} pts
          </div>
        </div>
      </div>

      <RealmProgress className="mb-5" />

      <div className="mb-5 text-xs text-ink-700">
        Timezone (时区): <b>{state.user.timezone}</b> · Today (今日): <b>{state.today}</b>
      </div>

      {backend.demo && (
        <div className="mb-5 rounded-xl border border-dashed border-gold-500 p-3">
          <div className="mb-2 text-sm font-semibold">
            <L t={{ en: "Demo tools", zh: "演示工具" }} />
          </div>
          <L
            block
            className="mb-2 text-xs text-ink-700"
            t={{ en: "For demos: jump to the next day, or add a sample friend to see the leaderboard.", zh: "用于课堂演示：模拟进入下一天，或添加一位示例仙友来查看排行榜。" }}
          />
          <div className="flex flex-wrap gap-2">
            <Button kind="ghost" onClick={() => run(() => backend.demo!.advanceDays(1), () => ({ en: "Moved to the next day", zh: "已进入下一天" }))}>
              ⏭ Next day (下一天)
            </Button>
            {state.demoDayOffset > 0 && (
              <Button kind="ghost" onClick={() => run(() => backend.demo!.advanceDays(-state.demoDayOffset), () => ({ en: "Back to real today", zh: "已回到今天" }))}>
                ↺ Real today (回到今天)
              </Button>
            )}
            <Button kind="ghost" onClick={() => run(() => backend.demo!.createDemoFriend(), (n) => ({ en: `${n} is now your friend`, zh: `${n} 成为了你的仙友` }))}>
              🤝 Sample friend (示例仙友)
            </Button>
          </div>
          {state.demoDayOffset > 0 && (
            <div className="mt-2 text-xs text-cinnabar-600">
              Simulated +{state.demoDayOffset} day(s) (模拟时间)
            </div>
          )}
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

      <div className="mb-5 flex items-start justify-between gap-3 rounded-xl bg-paper-100 p-3">
        <div className="min-w-0 text-sm">
          <L t={SOUND_LABEL} className="font-semibold" />
          <L block className="mt-0.5 text-xs text-ink-700" t={SOUND_HINT} />
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={sound}
          aria-label={`${SOUND_LABEL.en} (${SOUND_LABEL.zh})`}
          data-sound-toggle
          onClick={() => {
            setSoundOn(!sound);
            setSound(!sound);
            if (!sound) chime();
          }}
          className={`relative mt-0.5 h-8 w-14 shrink-0 rounded-full border-2 border-[#3b2a20] transition ${sound ? "bg-jade-500" : "bg-paper-200"}`}
        >
          <span className={`absolute top-0.5 block h-6 w-6 rounded-full bg-white shadow transition-all ${sound ? "left-[1.6rem]" : "left-0.5"}`} />
        </button>
      </div>

      <div className="mb-5">
        <div className="mb-2 text-sm font-semibold">
          <L t={{ en: "Privacy", zh: "隐私" }} />
        </div>
        <L
          block
          className="mb-2 text-xs text-ink-700"
          t={{ en: "Raw records stay in this browser; friends only see game points and your public sect.", zh: "你的原始记录只保存在本浏览器中，仙友只能看到游戏积分和公开宗门。" }}
        />
        <div className="flex flex-wrap gap-2">
          <Button kind="ghost" onClick={exportData}>
            ⬇ Export (导出数据)
          </Button>
          <Button kind="ghost" onClick={() => fileInput.current?.click()} data-import>
            ⬆ <L t={BACKUP.importButton} />
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Backup file (备份文件)"
            onChange={(e) => void pickFile(e.target.files?.[0])}
            data-import-file
          />
          <Button kind="danger" onClick={() => setConfirmDelete((v) => !v)}>
            Delete account (删除账号)
          </Button>
        </div>
        <L block className="mt-2 text-xs text-ink-700" t={BACKUP.hint} />
        {pending && <BackupPreview check={pending.check} onConfirm={importNow} onCancel={() => setPending(null)} />}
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
              <L block t={{ en: "Enter your password; everything will be deleted.", zh: "输入密码确认，所有数据将被永久删除。" }} />
              <input type="password" className="input mt-1" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </label>
            <Button kind="danger" type="submit" disabled={!password}>
              Delete forever (确认删除)
            </Button>
          </form>
        )}
      </div>

      <div className="flex justify-between gap-2">
        <Button kind="ghost" onClick={onClose}>
          Close (关闭)
        </Button>
        <Button kind="secondary" onClick={() => run(() => backend.signOut())}>
          Sign out (退出登录)
        </Button>
      </div>
    </Modal>
  );
}

/** Lifetime points toward the next realm (a title only; it never changes rewards). */
export function RealmProgress({ className = "" }: { className?: string }) {
  const { state } = useGameState();
  const realmIdx = REALMS.findIndex((r) => r.id === state.realm);
  const next = REALMS[realmIdx + 1];
  return (
    <div className={`rounded-xl bg-paper-100 p-3 text-sm ${className}`}>
      <div className="mb-1 font-semibold">
        <L t={{ en: "Realm", zh: "境界" }} />
      </div>
      {next ? (
        <>
          <ProgressBar value={state.lifetimePoints - REALMS[realmIdx].min} max={next.min - REALMS[realmIdx].min} color="bg-gold-400" />
          <div className="mt-1 text-xs text-ink-700">
            {next.min - state.lifetimePoints} points to <L t={REALM[next.id]} />
          </div>
        </>
      ) : (
        <L className="text-xs" t={{ en: "Highest realm reached", zh: "已臻化境" }} />
      )}
      <L
        block
        className="mt-2 text-xs text-ink-700/80"
        t={{ en: "Realms are titles from your daily points; they don't change rewards.", zh: "境界只是称号，来自每日修行积分，不影响资源。" }}
      />
    </div>
  );
}

/** What a chosen backup file contains, and the confirm step (F7). */
function BackupPreview({ check, onConfirm, onCancel }: { check: BackupCheck; onConfirm: () => void; onCancel: () => void }) {
  if (!check.ok)
    return (
      <div className="mt-3 rounded-xl bg-cinnabar-400/10 p-3 text-sm" role="alert" data-import-error>
        <L block className="font-semibold text-cinnabar-600" zhClassName="font-normal" t={check.reason} />
        <Button kind="ghost" className="mt-2" onClick={onCancel}>
          <L t={BACKUP.cancel} />
        </Button>
      </div>
    );
  const s = check.summary;
  const c = COMPANION[s.companion];
  return (
    <div className="mt-3 rounded-xl border-2 border-gold-500 bg-gold-300/20 p-3 text-sm" data-import-preview>
      <L block className="mb-1 font-serif text-base font-bold" t={BACKUP.previewTitle} />
      <div className="font-semibold">{s.sectName}</div>
      <ul className="mb-2 text-xs text-ink-700">
        <li>
          {s.username} · {c.emoji} {s.companionName} · <L t={REALM[s.realm]} />
        </li>
        <li>
          {BUILDING.hall.en} Lv.{s.levels.hall} · {BUILDING.mine.en} Lv.{s.levels.mine} · {BUILDING.array.en} Lv.{s.levels.array}
        </li>
        <li>
          {s.loggedDays} days logged · {s.seals} seals{s.exportedAt ? ` · exported ${s.exportedAt.slice(0, 10)}` : ""}
        </li>
      </ul>
      <L block className="mb-3 text-xs text-cinnabar-600" t={BACKUP.warning} />
      <div className="flex flex-wrap gap-2">
        <Button kind="danger" onClick={onConfirm} data-import-confirm>
          <L t={BACKUP.confirm} />
        </Button>
        <Button kind="ghost" onClick={onCancel}>
          <L t={BACKUP.cancel} />
        </Button>
      </div>
    </div>
  );
}
