/**
 * Panels for places that don't have a page of their own from v1: the Sect Hall
 * overview, the Mine / Qi Array, and the cloud-locked extras.
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import { newRequestId } from "../api/backend";
import { BuildingPanel, claimFx } from "../components/BuildingPanel";
import { titleName } from "../components/Achievements";
import { BuildingPath } from "../components/BuildingPath";
import { MissionBoard } from "../components/Missions";
import { ChronicleCard } from "../components/Chronicle";
import { snapshot } from "../fx/flight";
import { RealmProgress, SettingsSheet } from "../components/SettingsSheet";
import { PLACES, PLACE_BY_ID, type PlaceId } from "../components/map/layout";
import { habitPlace, placePath, unlockLevel } from "../components/map/places";
import { Button, Card, L, ResIcon, SectionTitle } from "../components/ui";
import { CATEGORIES, CATEGORY_RULES, MAX_LEVEL, SCALE, SLOT_COUNT, companionStage } from "../game/rules";
import { BUILDING, CATEGORY, COMPANION, LEVEL_PATH, LOCKED_PLACE, MISSIONS, REALM, RESOURCE, SECT_RANKS, SUMMIT, label, withA, type Bi } from "../i18n";
import { WorldMap, timeOfDay } from "../components/map/WorldMap";
import { useHour } from "../hooks";
import { useGameState } from "../state/GameContext";

/** Sect Hall: who you are, your sect's rank, every building, and what the hall unlocks. */
export function SectHallContent() {
  const { state } = useGameState();
  const [settings, setSettings] = useState(false);
  const hall = state.buildings.hall.level;
  const rank = SECT_RANKS[hall - 1];
  const nextRank = SECT_RANKS[hall];
  const unlocks = PLACES.filter((p) => p.unlockHall).sort((a, b) => a.unlockHall! - b.unlockHall!);

  return (
    <div className="grid gap-4 md:grid-cols-2 [&>*]:min-w-0">
      <div className="grid content-start gap-4">
        <Card>
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate font-serif text-2xl font-black">{state.sectName}</h2>
              <div className="text-sm text-ink-700">
                {state.user.username} · {COMPANION[state.companion].emoji} {state.companionName}
              </div>
              {titleName(state.title) && <L className="text-sm font-semibold text-cinnabar-600" t={titleName(state.title)!} />}
            </div>
            <span className="shrink-0 rounded-xl border-2 border-[#3b2a20] bg-[#3b2a20] px-3 py-1 text-center font-serif text-sm font-bold leading-tight text-gold-300" data-sect-rank>
              {rank.en}
              <span lang="zh" className="block text-[11px] font-normal text-gold-300/80">
                ({rank.zh})
              </span>
            </span>
          </div>
          <RealmProgress className="mb-3" />
          <Button kind="ghost" className="w-full" onClick={() => setSettings(true)}>
            ⚙ Profile & settings (我的)
          </Button>
        </Card>

        <Card>
          <SectionTitle t={{ en: "Clouds Part as the Hall Grows", zh: "大殿渐兴，云开雾散" }} />
          <ul className="grid gap-2 text-sm">
            {unlocks.map((p) => {
              const open = hall >= p.unlockHall!;
              return (
                <li key={p.id} className={`flex items-center justify-between gap-2 rounded-xl p-2 ${open ? "bg-jade-50" : "bg-paper-100"}`}>
                  {open ? (
                    <Link to={placePath(p.id)} className="font-semibold text-jade-700 underline">
                      <L t={p.name} />
                    </Link>
                  ) : (
                    <L t={p.name} className="font-semibold text-ink-700" />
                  )}
                  <span className="text-xs">{open ? "✓" : `🔒 Lv.${p.unlockHall} · ${SECT_RANKS[p.unlockHall! - 1].en}`}</span>
                </li>
              );
            })}
          </ul>
          {nextRank && (
            <L
              block
              className="mt-2 text-xs text-ink-700"
              t={{ en: `At Hall Lv.${hall + 1} your sect becomes ${withA(nextRank.en)}.`, zh: `大殿升至 ${hall + 1} 级，宗门将成为「${nextRank.zh}」。` }}
            />
          )}
        </Card>
        {hall < unlockLevel("lotus") && <MissionBoard note={MISSIONS.movesToLake} />}
      </div>

      <div className="grid content-start gap-4">
        <Card>
          <BuildingPanel building="hall" heading />
        </Card>
        <LevelPathCard building="hall" />
        <Card>
          <SectionTitle t={{ en: "Storehouses", zh: "库房" }} />
          <div className="grid gap-2">
            <ClaimRow building="mine" />
            <ClaimRow building="array" />
          </div>
        </Card>
      </div>
      <ChronicleCard />
      <SettingsSheet open={settings} onClose={() => setSettings(false)} />
    </div>
  );
}

/** A compact claim line for the hall overview, with a link to the building's own page. */
function ClaimRow({ building }: { building: "mine" | "array" }) {
  const { state, backend, run } = useGameState();
  const b = state.buildings[building];
  const pending = Math.floor(b.pendingScaled / SCALE);
  const res = building === "mine" ? "stone" : "qi";
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-paper-100 p-2 text-sm">
      <Link to={placePath(building)} className="min-w-0 flex-1 font-semibold text-jade-700 hover:underline">
        <L t={BUILDING[building]} /> <span className="text-xs font-normal text-ink-700">Lv.{b.level}/{MAX_LEVEL}</span>
      </Link>
      <span className="tabular-nums">
        <ResIcon r={res} /> {pending}
      </span>
      <Button
        kind="secondary"
        className="min-h-[38px] px-3 py-1"
        disabled={pending <= 0}
        onClick={async (e) => {
          const origin = snapshot(e.currentTarget);
          const r = await run(
            () => backend.claimBuildingRewards(newRequestId(), building),
            (r) => (r.claimed > 0 ? { en: `Claimed ${r.claimed} ${RESOURCE[res].en}`, zh: `领取了 ${r.claimed} ${RESOURCE[res].zh}` } : null),
          );
          if (r && r.claimed > 0) claimFx(origin, res, r.claimed);
        }}
      >
        Claim (领取)
      </Button>
    </div>
  );
}

/** Spirit Stone Mine / Qi Gathering Array: claim + upgrade, and which habits fill it. */
export function BuildingContent({ building }: { building: "mine" | "array" }) {
  const { state } = useGameState();
  const feeds = CATEGORIES.filter((c) => CATEGORY_RULES[c].destination === building);
  return (
    <div className="grid gap-4 md:grid-cols-[1.2fr_1fr] [&>*]:min-w-0">
      <div className="grid content-start gap-4">
        <Card>
          <BuildingPanel building={building} />
        </Card>
        <LevelPathCard building={building} />
      </div>
      <Card className="self-start">
        <SectionTitle t={{ en: "What Fills It", zh: "灵源" }} />
        <ul className="grid gap-2">
          {feeds.map((c) => {
            const done = (state.records[c]?.value ?? 0) > 0;
            const place = habitPlace(c);
            return (
              <li key={c}>
                <Link to={placePath(place)} className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl bg-paper-100 px-3 text-sm hover:bg-paper-200">
                  <span>
                    {CATEGORY[c].icon} <L t={CATEGORY[c]} className="font-semibold" />
                    <span className="ml-1 text-xs text-ink-700">· {PLACE_BY_ID[place].name.en}</span>
                  </span>
                  <span className="text-xs">{done ? "✓" : "→"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <L
          block
          className="mt-3 text-xs text-ink-700"
          t={{
            en: "Rewards wait here until you claim them. Upgrades raise future rewards only.",
            zh: "奖励会在这里等你领取。升级只提高之后的奖励。",
          }}
        />
      </Card>
    </div>
  );
}

/**
 * Summit Pagoda (Hall Lv4): the whole island to look over, and the sect's journey
 * so far — a reward view for reaching the top.
 */
export function SummitContent() {
  const { state } = useGameState();
  const hour = useHour(state.user.timezone);
  const slots: Record<number, string> = {};
  for (const d of state.decorations) if (d.slot) slots[d.slot] = d.itemId;
  const placed = state.decorations.filter((d) => d.slot !== null).length;
  const seals = state.achievements.filter((a) => a.earnedOn).length;
  const stats: [Bi, string][] = [
    [SUMMIT.days, String(state.daysLogged)],
    [SUMMIT.points, String(state.lifetimePoints)],
    [SUMMIT.realm, label(REALM[state.realm])],
    [SUMMIT.rank, label(SECT_RANKS[state.buildings.hall.level - 1])],
    [SUMMIT.form, `${companionStage(state.realm)} / 5`],
    [SUMMIT.seals, `${seals} / ${state.achievements.length}`],
    [SUMMIT.plants, `${placed} / ${SLOT_COUNT}`],
    [SUMMIT.seclusions, String(state.seclusionDone)],
  ];
  return (
    <div className="grid gap-4">
      <Card>
        <SectionTitle t={SUMMIT.title} />
        <L block className="mb-3 text-sm text-ink-700" t={SUMMIT.intro} />
        <div className="overflow-hidden rounded-2xl border-2 border-[#3b2a20]">
          <WorldMap
            className="h-[min(62vh,560px)] min-h-[320px] w-full"
            levels={{ hall: state.buildings.hall.level, mine: state.buildings.mine.level, array: state.buildings.array.level }}
            decorations={slots}
            time={timeOfDay(hour)}
            companion={{ kind: state.companion, stage: companionStage(state.realm), worn: state.wardrobe.worn }}
            cranes={state.blessingsToday}
            focus="island"
            title={`${state.sectName} from the summit`}
          />
        </div>
      </Card>
      <Card id="summit-journey">
        <SectionTitle t={SUMMIT.journey} right={<span className="font-serif text-sm font-bold">{state.sectName}</span>} />
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.map(([t, v]) => (
            <div key={t.en} className="rounded-xl bg-paper-100 p-3">
              <dt>
                <L block className="text-xs text-ink-700" zhClassName="text-[10px]" t={t} />
              </dt>
              <dd className="mt-1 font-serif text-lg font-black leading-tight">{v}</dd>
            </div>
          ))}
        </dl>
        <L block className="mt-3 text-sm italic text-ink-700" zhClassName="not-italic text-xs" t={SUMMIT.closing} />
      </Card>
    </div>
  );
}

/** Shown if someone opens a cloud-locked place by its link. */
export function LockedContent({ id }: { id: PlaceId }) {
  return (
    <Card className="text-center">
      <div className="mb-2 text-4xl" aria-hidden>
        ☁️
      </div>
      <L block className="font-serif text-lg font-bold" zhClassName="font-sans text-sm font-normal" t={LOCKED_PLACE(unlockLevel(id))} />
      <Link to={placePath("hall")} className="mt-3 inline-block text-sm font-semibold text-jade-700 underline">
        <L t={{ en: "Visit the Sect Hall", zh: "前往宗门大殿" }} /> →
      </Link>
    </Card>
  );
}

/** Every level of a building, like the companion's evolution path (owner request). */
function LevelPathCard({ building }: { building: "hall" | "mine" | "array" }) {
  const { state } = useGameState();
  return (
    <Card>
      <SectionTitle t={LEVEL_PATH} />
      <BuildingPath building={building} level={state.buildings[building].level} />
    </Card>
  );
}
