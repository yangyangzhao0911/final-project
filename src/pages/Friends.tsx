import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { placePath } from "../components/map/places";
import { titleName } from "../components/Achievements";
import type { UserSearchResult } from "../api/backend";
import { WorldMap } from "../components/map/WorldMap";
import { Button, Card, L, Modal, SectionTitle } from "../components/ui";
import type { FriendRequestView, FriendView, LeaderboardRow, PublicSect } from "../game/types";
import { LEADERBOARD_TZ, addDays } from "../game/time";
import { COMPANION, REALM, label, type Bi } from "../i18n";
import { useGameState } from "../state/GameContext";
import { companionStage } from "../game/rules";

type SortKey = "total" | "wellness" | "study" | "sect";

const SORTS: [SortKey, Bi][] = [
  ["total", { en: "Total", zh: "综合" }],
  ["wellness", { en: "Wellness", zh: "健康" }],
  ["study", { en: "Study", zh: "勤学" }],
  ["sect", { en: "Sect", zh: "宗门" }],
];

/** Sky Ferry Pier: your friends, visits and blessings, search and requests. */
export function FriendsContent() {
  const { state, backend, run } = useGameState();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserSearchResult[] | null>(null);
  const [friends, setFriends] = useState<FriendView[]>([]);
  const [requests, setRequests] = useState<FriendRequestView[]>([]);
  const [visit, setVisit] = useState<PublicSect | null>(null);

  const load = useCallback(async () => {
    const f = await backend.listFriends();
    setFriends(f.friends);
    setRequests(f.requests);
  }, [backend]);

  // Reload whenever global state changes (e.g. another tab accepted a request).
  useEffect(() => {
    void load();
  }, [load, state]);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    setResults(await backend.searchUsers(query));
  };

  const act = async <T,>(fn: () => Promise<T>, msg: Bi) => {
    await run(fn, () => msg);
    await load();
    if (results) setResults(await backend.searchUsers(query));
  };

  const incoming = requests.filter((r) => r.direction === "incoming");
  const outgoing = requests.filter((r) => r.direction === "outgoing");

  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <div className="grid content-start gap-4">
        <Card>
          <SectionTitle t={{ en: "Friends", zh: "我的仙友" }} right={<span className="text-xs text-ink-700">{friends.length}</span>} />
          {friends.length === 0 && (
            <p className="text-sm text-ink-700">
              <L t={{ en: "No friends yet.", zh: "还没有仙友。" }} />
            </p>
          )}
          <ul className="grid gap-2">
            {friends.map((f) => (
              <li key={f.userId} className="flex items-center gap-2 rounded-xl bg-paper-100 p-2">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-jade-700 font-bold text-white">{f.username.slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{f.username}</div>
                  <div className="text-xs text-ink-700">Hall Lv.{f.hallLevel}</div>
                </div>
                <Button kind="ghost" className="px-3" onClick={() => run(() => backend.getPublicSect(f.userId)).then((s) => s && setVisit(s))}>
                  Visit (参观)
                </Button>
                <Button
                  kind={f.blessedToday ? "ghost" : "secondary"}
                  className="px-3"
                  disabled={f.blessedToday}
                  onClick={() => act(() => backend.sendBlessing(f.userId), { en: `Blessing sent to ${f.username}`, zh: `向 ${f.username} 送上祝福` })}
                >
                  {f.blessedToday ? "Blessed ✓ (已祝福)" : "🌸 Bless (祝福)"}
                </Button>
              </li>
            ))}
          </ul>
          <Link to={placePath("stele")} className="mt-3 inline-block text-sm font-semibold text-jade-700 underline">
            🏆 <L t={{ en: "This week's ranking at the Heaven Ranking Stele", zh: "去天榜碑看本周排行" }} /> →
          </Link>
        </Card>
      </div>

      <div className="grid content-start gap-4">
        <Card>
          <SectionTitle t={{ en: "Find Friends", zh: "寻找仙友" }} />
          <form onSubmit={search} className="flex gap-2">
            <input
              className="input flex-1"
              placeholder="Username (道号)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search username"
            />
            <Button type="submit" kind="secondary" disabled={!query.trim()}>
              Search (搜索)
            </Button>
          </form>
          {results && (
            <ul className="mt-3 grid gap-2">
              {results.length === 0 && (
                <li className="text-sm text-ink-700">
                  <L t={{ en: "No users found", zh: "没有找到" }} />
                </li>
              )}
              {results.map((u) => (
                <li key={u.userId} className="flex items-center justify-between gap-2 rounded-xl bg-paper-100 p-2 text-sm">
                  <span className="font-semibold">{u.username}</span>
                  {u.relation === "none" && (
                    <Button className="px-3" onClick={() => act(() => backend.sendFriendRequest(u.userId), { en: "Request sent", zh: "申请已发送" })}>
                      Add friend (加为仙友)
                    </Button>
                  )}
                  {u.relation === "friend" && <L className="text-xs text-jade-700" t={{ en: "Friends", zh: "已是仙友" }} />}
                  {u.relation === "outgoing" && <L className="text-xs text-ink-700" t={{ en: "Pending", zh: "等待回应" }} />}
                  {u.relation === "incoming" && <L className="text-xs text-cinnabar-600" t={{ en: "Sent you a request — see below", zh: "对方已申请" }} />}
                </li>
              ))}
            </ul>
          )}
          <L
            block
            className="mt-3 text-xs text-ink-700/70"
            t={{
              en: "Friends must register in this same browser (sign out to switch accounts).",
              zh: "仙友需要在同一浏览器中注册（可用退出登录切换账号）。",
            }}
          />
        </Card>

        <Card>
          <SectionTitle t={{ en: "Requests", zh: "好友申请" }} />
          {incoming.length + outgoing.length === 0 && (
            <p className="text-sm text-ink-700">
              <L t={{ en: "No requests", zh: "暂无申请" }} />
            </p>
          )}
          <ul className="grid gap-2">
            {incoming.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-gold-300/30 p-2 text-sm">
                <span className="flex-1">
                  <b>{r.otherUsername}</b> wants to be friends{" "}
                  <span lang="zh" className="opacity-70">
                    (想加你为仙友)
                  </span>
                </span>
                <Button kind="secondary" className="px-3" onClick={() => act(() => backend.respondFriendRequest(r.id, true), { en: "You're now friends", zh: "已成为仙友" })}>
                  Accept (接受)
                </Button>
                <Button kind="ghost" className="px-3" onClick={() => act(() => backend.respondFriendRequest(r.id, false), { en: "Declined", zh: "已婉拒" })}>
                  Decline (婉拒)
                </Button>
              </li>
            ))}
            {outgoing.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-paper-100 p-2 text-sm">
                <span>
                  Request sent to <b>{r.otherUsername}</b>
                </span>
                <L className="text-xs text-ink-700" t={{ en: "Pending", zh: "等待中" }} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Modal open={!!visit} onClose={() => setVisit(null)} label="Visit sect">
        {visit && (
          <div>
            <h2 className="font-serif text-xl font-black">
              {visit.sectName}{" "}
              <span className="font-sans text-sm font-normal opacity-70">· {visit.username}</span>
            </h2>
            {titleName(visit.title) && <p className="text-sm font-semibold text-cinnabar-600">🏅 {label(titleName(visit.title)!)}</p>}
            <p className="mb-2 text-sm text-ink-700">
              {label(REALM[visit.realm])} · Hall Lv.{visit.buildings.hall} · Mine Lv.{visit.buildings.mine} · Array Lv.{visit.buildings.array} · {COMPANION[visit.companion].emoji} {visit.companionName}
            </p>
            <div className="overflow-hidden rounded-2xl border border-paper-200">
              <WorldMap
                className="h-[52vh] min-h-[300px] w-full"
                levels={visit.buildings}
                decorations={Object.fromEntries(visit.decorations.map((d) => [d.slot, d.itemId]))}
                focus="island"
                title={`${visit.username} sect`}
                companion={{ kind: visit.companion, stage: companionStage(visit.realm), worn: visit.worn }}
              />
            </div>
            {visit.blessingsReceivedToday > 0 && (
              <p className="mt-2 text-xs text-cinnabar-600">
                🌸 {visit.blessingsReceivedToday} blessing(s) today (今日收到祝福)
              </p>
            )}
            <Button kind="ghost" className="mt-3 w-full" onClick={() => setVisit(null)}>
              Leave (离开)
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

/** Heaven Ranking Stele: this week's points among friends. */
export function LeaderboardContent() {
  const { state, backend } = useGameState();
  const [board, setBoard] = useState<{ weekStart: string; rows: LeaderboardRow[] } | null>(null);
  const [sort, setSort] = useState<SortKey>("total");

  // Reload whenever global state changes (e.g. a new friend or a new record).
  useEffect(() => {
    let live = true;
    void backend.getFriendLeaderboard().then((b) => live && setBoard(b));
    return () => {
      live = false;
    };
  }, [backend, state]);

  const rows = [...(board?.rows ?? [])].sort((a, b) => score(b, sort) - score(a, sort));
  return (
    <Card id="leaderboard" className="mx-auto w-full max-w-3xl">
      <SectionTitle
        t={{ en: "Weekly Friend Leaderboard", zh: "仙友周榜" }}
        right={board && <span className="text-xs text-ink-700">{board.weekStart} – {addDays(board.weekStart, 6)}</span>}
      />
      <div className="mb-3 flex flex-wrap gap-1">
        {SORTS.map(([k, t]) => (
          <button key={k} onClick={() => setSort(k)} className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold ${sort === k ? "bg-jade-700 text-white" : "bg-paper-100"}`}>
            <L t={t} />
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-ink-700">
              <th className="py-1 pr-2">#</th>
              <th className="py-1 pr-2">
                <L t={{ en: "Name", zh: "道号" }} />
              </th>
              <th className="py-1 pr-2 text-right">
                <L t={{ en: "Wellness", zh: "健康" }} />
              </th>
              <th className="py-1 pr-2 text-right">
                <L t={{ en: "Study", zh: "勤学" }} />
              </th>
              <th className="py-1 pr-2 text-right">
                <L t={{ en: "Sect", zh: "宗门" }} />
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.userId} className={`border-t border-paper-200 ${r.isMe ? "bg-gold-300/30" : ""}`}>
                <td className="py-2 pr-2 font-bold">{["🥇", "🥈", "🥉"][i] ?? i + 1}</td>
                <td className="py-2 pr-2">
                  <div className="font-semibold">
                    {r.username} {r.isMe && <span className="text-xs font-normal">(you)</span>}
                  </div>
                  <div className="text-[11px] text-ink-700/80">
                    {label(REALM[r.realm])} · Hall Lv.{r.hallLevel}
                  </div>
                  {titleName(r.title) && (
                    <div className="text-[11px] font-semibold text-cinnabar-600" data-row-title>
                      🏅 {label(titleName(r.title)!)}
                    </div>
                  )}
                </td>
                <td className="py-2 pr-2 text-right tabular-nums">{r.wellness}</td>
                <td className="py-2 pr-2 text-right tabular-nums">{r.study}</td>
                <td className="py-2 pr-2 text-right tabular-nums">{r.sect}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length <= 1 && (
        <p className="mt-2 text-sm text-ink-700">
          <L t={{ en: "Add friends to compete together.", zh: "添加仙友后就能一起比拼了。" }} />{" "}
          <Link to={placePath("pier")} className="font-semibold text-jade-700 underline">
            <L t={{ en: "Sky Ferry Pier", zh: "仙舟渡" }} /> →
          </Link>
        </p>
      )}
      <L
        block
        className="mt-3 text-xs text-ink-700/80"
        t={{
          en: `Resets Monday 00:00 (${LEADERBOARD_TZ}). Only game points (based on % of personal goals) are shown, never raw sleep, meal, water or exercise data. Points are self-reported, not verified health results.`,
          zh: `每周一 00:00（${LEADERBOARD_TZ}）重新开始。只显示游戏积分（按个人目标完成比例计算），从不显示睡眠、饮食、饮水或运动的原始数据。积分来自自我记录，并非经过验证的健康表现。`,
        }}
      />
    </Card>
  );
}

function score(r: LeaderboardRow, key: SortKey): number {
  if (key === "total") return r.wellness + r.study;
  return r[key];
}
