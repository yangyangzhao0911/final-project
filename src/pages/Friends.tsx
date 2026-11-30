import { useCallback, useEffect, useState } from "react";
import type { UserSearchResult } from "../api/backend";
import { SectScene } from "../components/SectScene";
import { Button, Card, Modal, SectionTitle } from "../components/ui";
import type { FriendRequestView, FriendView, LeaderboardRow, PublicSect } from "../game/types";
import { LEADERBOARD_TZ, addDays } from "../game/time";
import { REALM } from "../i18n";
import { useGameState } from "../state/GameContext";

type SortKey = "total" | "wellness" | "study" | "sect";

export function FriendsPage() {
  const { state, backend, run } = useGameState();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserSearchResult[] | null>(null);
  const [friends, setFriends] = useState<FriendView[]>([]);
  const [requests, setRequests] = useState<FriendRequestView[]>([]);
  const [board, setBoard] = useState<{ weekStart: string; rows: LeaderboardRow[] } | null>(null);
  const [sort, setSort] = useState<SortKey>("total");
  const [visit, setVisit] = useState<PublicSect | null>(null);

  const load = useCallback(async () => {
    const [f, b] = await Promise.all([backend.listFriends(), backend.getFriendLeaderboard()]);
    setFriends(f.friends);
    setRequests(f.requests);
    setBoard(b);
  }, [backend]);

  // Reload whenever global state changes (e.g. another tab accepted a request).
  useEffect(() => {
    void load();
  }, [load, state]);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    setResults(await backend.searchUsers(query));
  };

  const act = async <T,>(fn: () => Promise<T>, msg: { zh: string; en: string }) => {
    await run(fn, () => msg);
    await load();
    if (results) setResults(await backend.searchUsers(query));
  };

  const incoming = requests.filter((r) => r.direction === "incoming");
  const outgoing = requests.filter((r) => r.direction === "outgoing");
  const rows = [...(board?.rows ?? [])].sort((a, b) => score(b, sort) - score(a, sort));

  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <div className="grid content-start gap-4">
        <Card>
          <SectionTitle
            t={{ zh: "仙友周榜", en: "Weekly friend leaderboard" }}
            right={board && <span className="text-xs text-ink-700">{board.weekStart} – {addDays(board.weekStart, 6)}</span>}
          />
          <div className="mb-3 flex flex-wrap gap-1">
            {(
              [
                ["total", "综合 Total"],
                ["wellness", "健康 Wellness"],
                ["study", "勤学 Study"],
                ["sect", "宗门 Sect"],
              ] as [SortKey, string][]
            ).map(([k, label]) => (
              <button key={k} onClick={() => setSort(k)} className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold ${sort === k ? "bg-jade-700 text-white" : "bg-paper-100"}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-700">
                  <th className="py-1 pr-2">#</th>
                  <th className="py-1 pr-2">道号 Name</th>
                  <th className="py-1 pr-2 text-right">健康</th>
                  <th className="py-1 pr-2 text-right">勤学</th>
                  <th className="py-1 pr-2 text-right">宗门</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.userId} className={`border-t border-paper-200 ${r.isMe ? "bg-gold-300/30" : ""}`}>
                    <td className="py-2 pr-2 font-bold">{["🥇", "🥈", "🥉"][i] ?? i + 1}</td>
                    <td className="py-2 pr-2">
                      <div className="font-semibold">
                        {r.username} {r.isMe && <span className="text-xs font-normal">(你 you)</span>}
                      </div>
                      <div className="text-[11px] text-ink-700/80">
                        {REALM[r.realm].zh} · 大殿 Lv.{r.hallLevel}
                      </div>
                    </td>
                    <td className="py-2 pr-2 text-right tabular-nums">{r.wellness}</td>
                    <td className="py-2 pr-2 text-right tabular-nums">{r.study}</td>
                    <td className="py-2 pr-2 text-right tabular-nums">{r.sect}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length <= 1 && <p className="mt-2 text-sm text-ink-700">添加仙友后就能一起比拼了。 Add friends to compete together.</p>}
          <p className="mt-3 text-xs text-ink-700/80">
            每周一 00:00（{LEADERBOARD_TZ}）重新开始。只显示游戏积分（按个人目标完成比例计算），从不显示睡眠、饮食、饮水或运动的原始数据。积分来自自我记录，并非经过验证的健康表现。
            <br />
            Resets Monday 00:00 ({LEADERBOARD_TZ}). Only game points (based on % of personal goals) are shown, never raw sleep, meal, water or exercise data. Points are
            self-reported, not verified health results.
          </p>
        </Card>

        <Card>
          <SectionTitle t={{ zh: "我的仙友", en: "Friends" }} right={<span className="text-xs text-ink-700">{friends.length}</span>} />
          {friends.length === 0 && <p className="text-sm text-ink-700">还没有仙友。 No friends yet.</p>}
          <ul className="grid gap-2">
            {friends.map((f) => (
              <li key={f.userId} className="flex items-center gap-2 rounded-xl bg-paper-100 p-2">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-jade-700 font-bold text-white">{f.username.slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{f.username}</div>
                  <div className="text-xs text-ink-700">大殿 Hall Lv.{f.hallLevel}</div>
                </div>
                <Button kind="ghost" className="px-3" onClick={() => run(() => backend.getPublicSect(f.userId)).then((s) => s && setVisit(s))}>
                  参观 Visit
                </Button>
                <Button
                  kind={f.blessedToday ? "ghost" : "secondary"}
                  className="px-3"
                  disabled={f.blessedToday}
                  onClick={() => act(() => backend.sendBlessing(f.userId), { zh: `向 ${f.username} 送上祝福`, en: `Blessing sent to ${f.username}` })}
                >
                  {f.blessedToday ? "已祝福 ✓" : "🌸 祝福 Bless"}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid content-start gap-4">
        <Card>
          <SectionTitle t={{ zh: "寻找仙友", en: "Find friends" }} />
          <form onSubmit={search} className="flex gap-2">
            <input className="input flex-1" placeholder="输入道号 Username" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search username" />
            <Button type="submit" kind="secondary" disabled={!query.trim()}>
              搜索 Search
            </Button>
          </form>
          {results && (
            <ul className="mt-3 grid gap-2">
              {results.length === 0 && <li className="text-sm text-ink-700">没有找到 No users found</li>}
              {results.map((u) => (
                <li key={u.userId} className="flex items-center justify-between gap-2 rounded-xl bg-paper-100 p-2 text-sm">
                  <span className="font-semibold">{u.username}</span>
                  {u.relation === "none" && (
                    <Button className="px-3" onClick={() => act(() => backend.sendFriendRequest(u.userId), { zh: "申请已发送", en: "Request sent" })}>
                      加为仙友 Add
                    </Button>
                  )}
                  {u.relation === "friend" && <span className="text-xs text-jade-700">已是仙友 Friends</span>}
                  {u.relation === "outgoing" && <span className="text-xs text-ink-700">等待回应 Pending</span>}
                  {u.relation === "incoming" && <span className="text-xs text-cinnabar-600">对方已申请 · see requests</span>}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-ink-700/70">
            本地模式下，仙友需要在同一浏览器中注册（可用退出登录切换账号）。 In local mode, friends must register in this same browser (sign out to switch accounts).
          </p>
        </Card>

        <Card>
          <SectionTitle t={{ zh: "好友申请", en: "Requests" }} />
          {incoming.length + outgoing.length === 0 && <p className="text-sm text-ink-700">暂无申请 No requests</p>}
          <ul className="grid gap-2">
            {incoming.map((r) => (
              <li key={r.id} className="flex items-center gap-2 rounded-xl bg-gold-300/30 p-2 text-sm">
                <span className="flex-1">
                  <b>{r.otherUsername}</b> 想加你为仙友 wants to be friends
                </span>
                <Button kind="secondary" className="px-3" onClick={() => act(() => backend.respondFriendRequest(r.id, true), { zh: "已成为仙友", en: "You're now friends" })}>
                  接受 Accept
                </Button>
                <Button kind="ghost" className="px-3" onClick={() => act(() => backend.respondFriendRequest(r.id, false), { zh: "已婉拒", en: "Declined" })}>
                  婉拒
                </Button>
              </li>
            ))}
            {outgoing.map((r) => (
              <li key={r.id} className="flex items-center justify-between rounded-xl bg-paper-100 p-2 text-sm">
                <span>
                  已向 <b>{r.otherUsername}</b> 发出申请 · request sent
                </span>
                <span className="text-xs text-ink-700">等待中 Pending</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Modal open={!!visit} onClose={() => setVisit(null)} label="Visit sect">
        {visit && (
          <div>
            <h2 className="font-serif text-xl font-black">
              {visit.username} 的宗门 <span className="font-sans text-sm font-normal opacity-70">'s sect</span>
            </h2>
            <p className="mb-2 text-sm text-ink-700">
              {REALM[visit.realm].zh} {REALM[visit.realm].en} · 大殿 Lv.{visit.buildings.hall} · 灵石矿 Lv.{visit.buildings.mine} · 聚灵阵 Lv.{visit.buildings.array}
            </p>
            <div className="overflow-hidden rounded-2xl border border-paper-200">
              <SectScene levels={visit.buildings} decorations={Object.fromEntries(visit.decorations.map((d) => [d.slot, d.itemId]))} title={`${visit.username} sect`} />
            </div>
            {visit.blessingsReceivedToday > 0 && <p className="mt-2 text-xs text-cinnabar-600">🌸 今日收到 {visit.blessingsReceivedToday} 份祝福 blessings today</p>}
            <Button kind="ghost" className="mt-3 w-full" onClick={() => setVisit(null)}>
              离开 Leave
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function score(r: LeaderboardRow, key: SortKey): number {
  if (key === "total") return r.wellness + r.study;
  return r[key];
}
