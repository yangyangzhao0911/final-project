# HANDOFF — 万道仙宗 · Immortal Life

**Audience:** the AI coding assistants on this project (Claude Code and OpenAI Codex) and any human teammate.
**Read this file before you change anything.** Update the [Status log](#11-status-log) at the end of every working session.

---

## 0. TL;DR

- A **static, local-first** React + TypeScript web game. **No backend, no external APIs, no paid services, no API keys** (this is a hard constraint from the project owner).
- All persistence goes through **one interface** (`src/api/backend.ts`), implemented by `LocalBackend` (`src/api/localBackend.ts`) on top of `localStorage`.
- All game numbers and formulas live in **one pure module**: `src/game/rules.ts`. UI code never does reward math itself.
- The **full MVP from the original requirements is implemented**, and `npm test` (62 tests) plus `npm run build` both pass.
- Before you push: `npm test && npm run build` must pass.
- **Next direction: Proposal v2, “make it feel like a real game”.** Read [`docs/proposal-v2.md`](docs/proposal-v2.md) (title screen → Begin → explorable sect map where every function is a place) and [`docs/art-guide.md`](docs/art-guide.md) (style guide + a prompt for every image). The work is split in §8.

## 1. Project constraints (from the owner — do not break)

| # | Constraint |
|---|---|
| C1 | **No external APIs or paid services.** No Supabase/Firebase/OpenAI/etc. Everything runs as code in the browser. Don't add network calls, CDN scripts or web fonts at runtime. |
| C2 | Development is done by **Claude Code and Codex collaborating through GitHub** (this repo). |
| C3 | UI is **bilingual, English first with Chinese in parentheses**: `Spirit Stone Mine (灵石矿)` (changed 2026-12-01, done in V1). Every new label needs both: put pairs in `src/i18n.ts` or inline `{ en, zh }`, and render them with `<L t={…} />` (inline) / `<L block t={…} />` (sentence + Chinese line) from `src/components/L.tsx`, or `label()` for plain strings. Never hand-write the order. `tests/i18n.test.ts` checks every entry has both languages. |
| C4 | Keep the original product decisions: **no gacha/summons, no disciples, no equipment, no PvE/PvP, no territory wars, no idle/offline auto-production.** Resources only come from real-life logging. |
| C5 | Health safety: rewards are capped by **personal goals**; nothing rewards extremes (more water/sleep/sun/exercise beyond the goal pays nothing). Never show raw health data to other users. Not medical advice. |
| C6 | **Manual input only.** Players type in their own records; no Apple Watch / Apple Health / wearable or other automatic sync. |

The original requirements doc (Chinese) is kept at [`docs/original-handoff-v1.md`](docs/original-handoff-v1.md). Where it says “Supabase/server”, read “`LocalBackend`” (C1 replaced that decision).

## 2. Run & verify

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run build
```

```bash
npm run e2e
```

Node 18+ (CI uses Node 20). `npm run preview` serves the production build at http://localhost:4173.
`npm run e2e` builds the game, serves it and plays it in Chromium (desktop + phone size); the first time on a machine run `npx playwright install chromium`. Run it for UI changes.
CI (`.github/workflows/ci.yml`) runs typecheck, tests and build on every push and PR, plus a separate `e2e` job.

**Live site:** https://yangyangzhao0911.github.io/final-project/ — `.github/workflows/deploy.yml` publishes it to GitHub Pages on every push to `main`. **Merging to `main` = deploying to players**, so only merge green, finished work. The build must keep working from a sub-path: keep `base: "./"` in `vite.config.ts` and the `HashRouter` in `App.tsx` (no server rewrites on Pages).

## 3. Architecture

```
src/
  main.tsx               creates LocalBackend → <GameProvider> → <App>
  App.tsx                opening flow: Title → Prologue → Auth → Founding → Dawn Bell → HashRouter
                         routes: #/ = map · #/place/<id> = a place's page · #/visit/<userId> = a friend's sect · #/art = gallery · old #/practice,
                         #/pet, #/garden, #/friends redirect to their places
  api/
    backend.ts           Backend interface (every server-side operation), GameError codes, newRequestId()
    localBackend.ts      localStorage implementation: locking, idempotency, all mutations
  game/
    rules.ts             ALL constants & formulas (pure, unit-tested)
    types.ts             shared types (GameState, records, leaderboard rows…)
    time.ts              timezone-aware dates, Monday weeks, LEADERBOARD_TZ
    solarTerms.ts        24 solar terms (节气) table, seasonFor()
    achievements.ts      Book of Fate: the 16 seals (pure defs) + progress from AchievementFacts
    missions.ts          Sect Missions: pool of 10, missionsForWeek() picks 3 per player per week, progress from MissionFacts
    chronicle.ts         Sect Chronicle: buildChronicle() turns ledger/scores/seals/friends into dated milestones + chronicleText()
    backup.ts            Backup & restore: parseBackup() / parseBackupText() — strict check + summary, scores recomputed
  state/GameContext.tsx  React context: state snapshot, refresh(), run() wrapper, toasts
  state/useSaveRecord.ts save a habit + reward toast + markRecorded (Training Grounds, habit places, Quick Log) + reward fx
  fx/                    game feel (V6), all decorative and reduced-motion aware:
    flight.ts            floatText / flyIcons (into the HUD [data-resource]) / pulse on a fixed #fx-layer (plain DOM)
    flows.ts             queue of reward wisps (habit place → Mine/Array) that the map plays when it's on screen
    sound.ts             opt-in Web Audio synth (pluck, chime, bell) + vibration; off by default (localStorage)
    count.ts, useCountUp.ts  how many icons fly; HUD numbers roll up
  components/
    map/WorldMap.tsx     the explorable sect map: camera (pan/zoom/momentum/memory), places, plaques, badges, slots, night
    map/layout.ts        WHERE everything is: places (anchor, width, art key, habit, unlock), slots, paths, bridges, terrain
    map/Wisps.tsx        reward wisps flying in an arc to the Mine/Array, then the badge pops
    map/MapLife.tsx      the living map: disciples walking the stone paths (Walker, depth-sorted with the places; painted
                         A8 sprites with an SVG fallback; lanterns at night), PlaceAmbience (steam, ripples, mist…) and
                         PlaceGlow (each place's own light, per building level; with the place by day, above the shade at night)
    map/places.ts        WHAT each place opens: SCENES table (content kind, scenes/* art key, blurb, backdrop zoom),
                         placePath(), habitPlace(), isPracticePlace(), legacy route mapping
    map/Terrain.tsx      code-drawn cartoon island (replaced by map/island-base art when it exists)
    map/PlaceArt.tsx     SVG placeholder for every place; map/buildings.tsx: hall/mine/array/fox-den/garden drawings
    map/Scenery.tsx      trees, rocks, lanterns, sect gate (depth-sorted with places)
    iso.tsx              iso projection helpers (Box, HipRoof, IsoEllipse)
    Decorations.tsx      SVG art for the 4 garden items
    Companion.tsx        <Companion kind stage mood> (painted form per realm; SVG fox / emoji fallback) + <EvolutionPath>
    Fox.tsx              SVG spirit fox (4 moods, 1–5 tails) — fallback for the fox companion
    ScenePage.tsx        place page frame: scenes/<id> art (or the still map zoomed on the place), plaque, scroll panel,
                         "View scene (观景)" toggle for painted scenes; crop measured in docs/scene-crop-guide.png
    CloudWipe.tsx        clouds part when a place or the map opens (instant with reduced motion)
    GameHud.tsx          floating HUD: profile chip (map) or Return to Sect (places) + the three resources
    QuickLog.tsx         Quick Log talisman (符) + sheet: all six habits as compact rows, from anywhere
    BuildingPanel.tsx    claim / upgrade one building (Mine and Array pages, Sect Hall); claimFx()
    UpgradeReveal.tsx    upgrade moment: old sprite → scaffold + dust → light burst → new level, rank, unlocks
    BuildingPath.tsx     Lv1–4 sprites of a building in a row (like EvolutionPath); clickable in cheat mode
    CheatMode.tsx        ⚡ Cheat button (upper right, under the resources) + sheet: max out / reset / set levels
    Seclusion.tsx        Seclusion Timer (F1): card at the Scripture Pavilion, candle view, chip, auto-finish watcher
    Achievements.tsx     Book of Fate (F2): FateContent (Treasure Pavilion), SealBadge, titleName(), new-seal toasts
    Missions.tsx         Sect Missions (F3): MissionBoard (Lotus Lake; Sect Hall before Hall Lv3), MissionWatcher toasts
    Chronicle.tsx        Sect Chronicle (F6): timeline card in the Sect Hall, newest day first
    WardrobeArt.tsx      F4: scarf / paper lantern / straw hat drawn in SVG; WardrobeLayer puts them on a companion form
    companionAnchors.ts  F4: hat and neck positions for all 20 companion forms (fractions of the 512 px square)
    CompanionEvolution.tsx  F4: growing ceremony when the realm rises to a new companion form
    FlyingBoat.tsx       F8: the ferry voyage overlay on the way to a friend's sect
    map/PaperCrane.tsx   F8: paper crane shape, CraneFlight (arc to the lodge), PerchedCranes (cranes received today)
    SealJournal.tsx      weekly seal (印章) journal
    SettingsSheet.tsx    profile, realm, demo tools, export, delete account, sign out
    TutorialGuide.tsx    first-loop guide (steps 1–5), tutorialPlace() for map highlights
    Petals.tsx           <Drift kind> petals / snow / leaves / fireflies (title, story, seasons, all-six-done)
    Layout.tsx, ui.tsx   game shell (HUD, Quick Log, settings, tutorial; no tab bar), buttons, cards, modal, toasts
  pages/                 Title, Prologue, Auth (founding step 1), Founding (steps 2–4), DawnBell, Sect (world map),
                         Place (#/place/<id> → content below), Visit (#/visit/<userId>, F8), ArtGallery (#/art), MapReference (#/map-reference, no sign-in)
                         place content: Practice (PracticeContent = Training Grounds, HabitContent = one habit),
                         Pet (CompanionContent), Garden (GardenContent), Friends (FriendsContent = pier,
                         LeaderboardContent = stele), PlaceContent (SectHall, Building, Soon, Locked)
  art/catalog.json       list of all 108 game images (export width, size limit, task group)
  art/index.tsx          art lookup + <SvgArt>/<ArtImg>/<ArtIcon>; images found via import.meta.glob
  assets/art/            optimized WebP art (added by Codex via npm run art:optimize)
  components/L.tsx       <L> bilingual label component (English first, Chinese in parentheses)
  i18n.ts                all bilingual strings, error messages, fox lines, proverbs; label() helper
  hooks.ts               useMediaQuery, useHour, pickByDate
scripts/
  art-optimize.mjs       npm run art:optimize / art:check (local sharp); also removes map/island-base's painted sky
                         (lib/key-sky.mjs) and cuts pets/*-evolution sheets into companions/<id>-1..5 (lib/cut-sheet.mjs)
tests/
  rules.test.ts          formula/edge-case tests
  localBackend.test.ts   end-to-end rule tests against LocalBackend with an in-memory store
  art.test.ts            art catalog = art-guide checklist; file names, size limits, budget
  i18n.test.ts           English (中文) format; every label has both languages
  docs.test.ts           key docs (HANDOFF, README, AGENTS, CLAUDE, proposal, art guide) are not empty
  map.test.ts            layout: art keys exist, places on the island, no overlapping footprints, one place per habit
  cut-sheet.test.ts      companion sheet cutter: synthetic cases + all four real sheets give 5 framed forms
  places.test.ts         every place has a scene; habit places; tutorial step 1 places; locks; old-route redirects; ranks
  fx.test.ts             icon counts, wisp queue, habitDone, seasons, wisp arcs, sound off by default
  achievements.test.ts   16 seals with catalog art keys, progress caps, thresholds
  missions.test.ts       weekly pick (3 distinct, stable, rotating through the pool), progress caps, reward cap
  backup.test.ts         good backup + summary, old exports, rejects (not JSON, too big, newer, damaged fields), scores recomputed
  growth.test.ts         wardrobe prices + art keys, anchors for all 20 forms, chronicle line
  chronicle.test.ts      level inference (old + new saves, cheat), clouds once, realms, seclusion grouping, articles, no health numbers
e2e/                     Playwright end-to-end tests (npm run e2e; playwright.config.ts): opening + tutorial, Dawn Bell + old links,
                         Quick Log + Mine, garden, two-account friends, cheat/missions/Book of Fate/chronicle, Seclusion.
                         Tests tagged @phone also run at phone size. helpers.ts has foundSect(), visit(), balance()…
```

### Data flow

```
UI event → useGame().run(() => backend.someOp({requestId,…}))
        → LocalBackend.mutate(): lock → load DB → idempotency check → apply rules → save DB
        → GameContext.refresh() → backend.getState() → re-render
```

- **Client never writes balances directly.** Pages call backend operations only.
- **Idempotency:** resource-changing operations take a `requestId` (`newRequestId()`); a replayed id returns the stored result and changes nothing.
- **Cross-tab safety:** mutations are serialized with the Web Locks API (`navigator.locks`) when available. Each mutation is a synchronous read-modify-write, and a `storage` event listener refreshes other tabs.
- **Demo clock:** `db.demoDayOffset` shifts “now” for the whole browser (Settings → Demo tools → Next day).

### localStorage layout

| Key | Content |
|---|---|
| `immortal-life.db.v1` | the whole DB (JSON), shape `DB` in `localBackend.ts` |
| `immortal-life.session` | signed-in user id |

`DB` tables (mirroring the original data model): `users` (profile + balances + buildings + decorations), `goals` (per-user rows with `effectiveDate`), `records` (`user → date → category → {value, creditedBase}`), `scores` (`user → date → {wellness, study}`), `ledger` (audit, capped at 3000), `processed` (idempotency, capped at 300 per user), `friendRequests`, `blessings`.

**If you change the DB shape**, bump `version` and write a migration in `load()`. Never silently drop user data.

## 4. Game rules (source of truth: `src/game/rules.ts`)

| Category | Quick input | Resource → destination | Daily cap | Rule |
|---|---|---|---:|---|
| 饮食 diet | “I ate today” | 灵气 qi → 聚灵阵 array | 20 | once |
| 运动 exercise | +5/+10/+30 min | 灵石 stone → 灵石矿 mine | 30 | ratio of goal (default 30 min) |
| 户外 outdoor | +5/+10/+15 min | qi → array | 15 | ratio (default 15 min) |
| 睡眠 sleep | pick hours | qi → array | 25 | once (hours don't matter) |
| 饮水 water | +250/+500 mL | stone → mine | 20 | ratio (default 2000 mL) |
| 学习 study | +15/+30 min | 文心 wen → wallet | 30 | ratio (default 60 min) |

- `base = floor(cap × min(value/goal, 1))`. Only **base above the day's credited high-water mark** pays (`rewardIncrement`). Lowering a value never claws back, and raising it again never re-pays.
- Building bonus: mine/array Lv1–4 = +0/10/20/30% on **future** rewards. Pending storage is kept in **centi-units** (`SCALE = 100`). Claims move whole units and keep the remainder.
- Upgrade costs: `UPGRADE_COSTS`. Mine and array can be at most **hall level + 1**. Start balance is 150 stone / 100 qi / 0 wen.
- Goals: limited to `GOAL_LIMITS`; changes take effect **tomorrow** (`effectiveDate = today + 1`).
- Decorations: bamboo 20, peach 50, peony 80, spring 120 wen. There are 6 slots and one item per slot. Cosmetic only.
- Leaderboard points: each wellness category gives ≤10 points/day (≤50 total), and study gives ≤10/day, by % of the personal goal. The week runs Monday 00:00 → Sunday in `LEADERBOARD_TZ = America/Detroit`. Sect points are a snapshot: `(sum of levels − 3) × 20 + placed decorations × 5`.
- Realm titles (cosmetic) come from lifetime points: 练气 0 · 筑基 300 · 金丹 1000 · 元婴 2500 · 化神 5000. The fox has one tail per realm.

## 5. How to add a feature (the pattern)

1. **Rules first:** add constants or pure functions to `src/game/rules.ts` and unit tests to `tests/rules.test.ts`.
2. **Backend op:** add the method to the `Backend` interface, implement it in `LocalBackend` inside `this.mutate(requestId, (db, user) => …)` for writes, and throw `GameError(code)` for rule violations (add the code to `ErrorCode` **and** `ERRORS` in `i18n.ts`). Test it in `tests/localBackend.test.ts`.
3. **UI:** call it through `run(() => backend.x(...), successMessage)`. Strings go in `i18n.ts` as `{zh, en}`.
4. **Check mobile** (≤390 px wide): no horizontal scroll, tap targets ≥44 px.
5. `npm test && npm run build`, then update this file's status log.

## 6. Collaboration protocol (Claude ⇄ Codex)

1. **Pull first — every task starts from a fresh `main`.** Run `git checkout main && git pull` and branch from there. A branch made from an old `main` (e.g. `codex/art-pet-evolutions`) causes merge conflicts in HANDOFF and the art guide.
2. **Claim a task** by putting your name next to it in [§8 Task board](#8-task-board) and pushing that change first (small commit: `docs: claim <task>`). Don't work on a task someone else has claimed.
3. **Branch per task:** `claude/<short-name>` or `codex/<short-name>`. Keep changes focused and avoid drive-by refactors in files the other agent is likely to touch.
4. **Commit messages:** `feat: …`, `fix: …`, `docs: …`, `test: …`, `refactor: …`.
5. **Before pushing:** `npm test && npm run build` must pass. Add tests for every new rule.
6. **Merge:** open a PR into `main` (or fast-forward if the owner prefers). CI must be green. If both agents touched the same file, the second to merge rebases and re-runs tests.
7. **Leave notes:** add a dated entry to [§11 Status log](#11-status-log) with what changed, what's next, and any gotchas.
8. **Never:** add API keys or secrets, add paid or external services (C1), commit `node_modules/` or `dist/`, or rewrite `main` history.

## 7. Acceptance checklist (original §8) → where it's covered

| Requirement | Covered by |
|---|---|
| Two users register/login, data isolated, persists after reload | `localBackend.test.ts › accounts` + e2e |
| Six quick inputs; goals editable, effective next day | Practice page; `goal changes take effect tomorrow` |
| 10→20 min pays only the delta; repeat save pays nothing | `10 → 20 minutes pays only the delta…` |
| Diet/sleep reward once, not by amount | `diet and sleep reward once…` |
| Stone/qi to buildings, wen to wallet; unclaimed can't be spent | `stone/qi go to building storage…` |
| Concurrent tabs: no double claim / negative balance | `concurrent claims from two tabs pay once`, `never goes negative…` |
| Upgrades only affect future rewards | `upgrades only boost future rewards…` |
| Fox reflects the day, never punishes | `fox mood follows the day…`, Pet page copy |
| Decoration costs wen; one per slot; layout persists | `garden` test |
| Friend requests; leaderboard shows only game points | `friends and leaderboard` (checks no raw data in payload) |
| Desktop + mobile usable; works with no records | manual / Playwright pass, 390 px no horizontal scroll |

## 8. Task board

Put your name (`claude` / `codex`) in **Owner** when you start, and record it in the status log when you finish. Details and acceptance criteria for every V-task are in [`docs/proposal-v2.md`](docs/proposal-v2.md) (section numbers in brackets).

### Proposal v2: P1 structure (Claude, using the current SVG art as placeholders)

| ID | Task | Size | Owner |
|---|---|---|---|
| V1 | **English (中文) labels (complete)** via one `<L>` component (`src/components/L.tsx`) + `label()` helper; `tests/i18n.test.ts` [§1] | S | claude |
| V2 | **Art pipeline (complete)** `src/art/catalog.json`, automatic WebP detection and SVG fallbacks, and `npm run art:optimize` (local `sharp`, PNG → WebP, chroma-key) [§9, art-guide §1, §3] | M | claude |
| V3 | **Opening flow (complete)**: Title (Begin 启程, once per tab) → Prologue (3 panels, once per browser, replayable) → sign-up = Founding step 1 → Founding steps 2–4 (sect name, fox name, first goals effective today) → 5-step TutorialGuide that advances from game state (Training Grounds → log → claim → upgrade → +30 gift) → Dawn Bell once per local day. New ops `completeFounding`, `advanceTutorial`, `claimWelcomeGift`, `ringDawnBell`; optional user fields with read-time defaults (no DB version bump; pre-V3 accounts count as founded + done). Uses `title/*`, `prologue/*`, `dawn/bell` art when present [§2, §6] | L | claude |
| V4 | **Explorable world map (complete)**: `src/components/map/` — drag/pinch/wheel/keys, momentum, camera memory, Places list; 17 places (3 cloud-locked until Hall Lv2/3/4) laid out in `layout.ts`; code-drawn cartoon terrain (cliffs, hall terrace, spire, pillar, knoll, moat + bridges, plaza, stream + waterfall, paths, trees); painted art (`buildings/*`, `places/*`, `decorations/*`, `map/island-base`) replaces placeholders automatically; habit places open Practice focused on that habit; `tests/map.test.ts` [§3.1, §3.3] | L | claude |
| V5 | **Place pages + HUD + Quick Log (complete)**: every place opens `#/place/<id>` (17 pages from the `SCENES` table in `map/places.ts`) with `scenes/*` art or the still map zoomed on the place, a name plaque, a paper-scroll panel and a cloud wipe; the floating `GameHud` replaces the header and tab bar; the Quick Log talisman logs any habit from anywhere; v1 pages became place content (Training Grounds = all habits, each habit place = its card + tip, Sect Hall = rank + realm + all buildings + unlocks, Mine/Array = claim/upgrade + what fills it, Pier = friends, Stele = leaderboard); old routes redirect; the tutorial runs through place pages [§3.2, §3.4, §7] | L | claude |
| V6 | **Game feel (complete)**: "+N" floats on logging, reward wisps along arcs to the Mine/Array on the map, claim bursts into rolling HUD counters, upgrade reveal with the A3 scaffold (Hall: new rank, cap, unlocked places), goal-met shimmer + sparkles, all-six-done petals/fireflies, cranes, seasonal snow/petals/leaves/fireflies, opt-in Web Audio sound + vibration; reduced-motion fallbacks everywhere. Not done: the companion walking between places (backlog) [§4] | M | claude |

### Proposal v2: P2 art (Codex)

| ID | Task | Size | Owner |
|---|---|---|---|
| A1 | **References (complete)** Autumn Lantern fox and hall, plus the turtle, fox, horse and rabbit evolution sheets (cut automatically into `companions/<id>-1..5`, used by the companion feature) [art-guide §7, §10] | S | codex |
| A2 | **Screens + map (8 of 8 complete)**. Approved landscape and mobile titles, three prologue panels, Dawn Bell, Honey Stone island base, and clouds for locked map areas. See art-guide §§5–6. | M | codex |
| A3 | **Buildings + construction overlay (complete, 12 of 12)** | M | codex |
| A4 | **Places (14 of 14 complete)** | M | codex |
| A5 | Fox poses + tail + wardrobe (11) | M | codex |
| A6 | **Scene backgrounds (complete, 17 of 17)**, including `scenes/summit-pagoda` | L | codex |
| A7 | **30 of 45 complete** · Quick Log talisman, 9 icons, 16 Book of Fate seals, 4 garden plants | L | codex |
| A8 | **Living-map disciples (complete, 11 of 11)** · seven daytime walkers and four lantern carriers in the map and Art Gallery | M | codex |

Save source PNGs in `art-src/`, run `npm run art:optimize`, and tick the art-guide checklist. Commit the optimized WebPs in `src/assets/art/`, where the game detects them automatically.

### Proposal v2: P3 new functions (claim one at a time)

| ID | Task | Size | Owner |
|---|---|---|---|
| F1 | **Seclusion Timer (闭关修炼) (complete)** at the Scripture Pavilion: 15/25/50 min; the session is stored in the backend (`startSeclusion` / `finishSeclusion` / `cancelSeclusion`), so it survives a refresh; minutes are logged through the same `applyRecord` as manual study (same caps); leaving early logs whole minutes ≥ 5; finishes by itself anywhere; `seclusionDone` counts full sessions (for F2) [§5.1] | M | claude |
| F2 | **Book of Fate (仙缘录) (complete)** at the Treasure Pavilion (Hall Lv2): 16 seals judged on days/actions only (C5), computed from the player's own data and saved with the date once earned (`user.achievements`); toast on each new seal; `setTitle()` shows one as a title on the stele, friend visits and the Sect Hall; painted `achievements/<id>` replaces the drawn cinnabar seal automatically [§5.2] | M | claude |
| F3 | **Sect Missions (宗门任务) (complete)**: 3 missions a week per player from a pool of 10 (days/actions only, C5), +10 Scholar's Heart each via `claimMission`, capped at 30 a week; board at Lotus Lake (Sect Hall before Hall Lv3); a toast when one is done; unfinished missions just end on Sunday [§5.3] | M | claude |
| F4 | **Companion growth (complete)** at the Companion Lodge, for all four companions: Wardrobe (Red Scarf 40, Paper Lantern 60, Straw Hat 80 Scholar's Heart; buy once, wear any combination; shown on the map, in the bubble, tutorial, Dawn Bell, Seclusion and to visiting friends), growing ceremony when the realm brings a new form, petting with an affection counter, rename [§5.4] | M | claude |
| F5 | **Festivals** with a date table and one free gift decoration per year each [§5.5] — **deferred by the owner (2026-12-07): not now.** Don't start it, and don't make the 8 festival plant images (A7) until it's back on the board | M | — |
| F6 | **Sect Chronicle (宗门志) (complete)** in the Sect Hall: founding, first log, tutorial, building levels (cheat marked), clouds parting, realms + companion forms, seals, plants, friends, missions, Seclusion sessions; milestones only. Upgrades now log `level:<b>`; old saves are inferred from `upgrade:<b>`; accepted friendships store `respondedAt` [§5.6] | S | claude |
| F7 | **Backup import (complete)**: Settings → Import backup → strict check (`parseBackup`, same in UI and backend) → preview (sect, companion, realm, levels, days, seals) → confirm → `importBackup` replaces this account's sect, keeps the login, leaves friends behind; exports now carry `format`/`version`; old exports still load [§5.7] | M | claude |
| F8 | **Friend visits (complete)**: Sky Ferry Pier → ⛵ Visit → ferry voyage → full-screen `#/visit/<userId>` (read-only island you can pan: buildings, garden, companion + outfit, rank, realm, title, cranes received today) → **Send a paper crane** (today's blessing, once a day) flies across their island to their Companion Lodge and perches there; your own map shows the cranes friends sent you today; "← Back to the Pier" [§5.8] | M | claude |
| F9 | **E2E tests (complete)** with Playwright (`npm run e2e`, `e2e/`): 7 tests, 3 of them also at phone size (10 runs, ~30 s); separate `e2e` job in CI | M | claude |

### Owner requests

| ID | Task | Size | Owner |
|---|---|---|---|
| R1 | **Cheat mode (complete)**: ⚡ Cheat (作弊) button in the upper right under the resources, on every screen → sheet with "Max out every building", "Reset all to Lv.1" and each building's level path to tap any level; free, uses `backend.demo.setBuildingLevels` (validated by `validLevels`, auto-adjusted by `cheatLevels` so Mine/Array ≤ Hall + 1), logged as `cheat:<building>` in the ledger; level-based seals count. **+ Companion form:** tap any of the five forms to jump to its realm (`demo.setCompanionForm`, a lifetime-points offset `user.cheatPoints` on top of real practice, logged `cheat:realm`), with the growing ceremony; "Back to real progress" removes the offset | S | claude |
| R2 | **Building level preview (complete)**: a *Level Path (升级之路)* card on the Sect Hall, Mine and Qi Array pages shows all four sprites like the companion's evolution path — reached levels in colour, the current one ringed, later ones grey and locked, with the rank (Hall) or reward bonus (Mine/Array) under each | S | claude |

### P4 polish (either agent)
PWA install · sound pack · text-size and contrast options · photo mode at the Summit Pagoda · language-order toggle · cross-device friend “visiting cards” (名帖: a code with only the public sect + weekly points) · Lighthouse mobile performance ≥ 85.

## 9. Idea backlog (unscheduled — pick, discuss, or drop)

Ideas must respect C1–C5.

- **九尾 milestone:** realms beyond 化神 that unlock the 6th–9th fox tails, plus a fox-outfit wardrobe (scarf, lantern, hat) bought with wen.
- **宗门任务 weekly quests:** gentle opt-in quests (“read on 3 different days this week”) with a small capped wen bonus. No penalties for missing them.
- **结伴修行 co-op goal:** friends' combined weekly points light up a shared 仙桥 bridge decoration in each friend's sect.
- **节日 festival events:** 春节 lanterns, 中秋 moon-cake stall, 端午 dragon boat on the spring pond. Each is a free one-time decoration on that date.
- **古琴 ambience:** optional calm background tones synthesized with the Web Audio API (no audio files, no network).
- **Building interiors:** tapping the hall shows a small interior scene that changes by level (scrolls, a 宗门 history of your upgrades from the ledger).
- **History heatmap:** a month view of seals; tap a day to see that day's game points (not raw data to others).
- **Ink-wash theme:** a monochrome 水墨 skin toggle; true dark mode.
- **Fox reactions on the map:** the fox walks between buildings on the sect map after you log (a simple path animation).
- **Habit insight (private):** “you tend to log water in the afternoon”. Computed locally and shown only to the user.

## 10. Known limitations

- Single-device data (by design, C1). This is also true on the public website: each visitor's data lives only in their own browser. Friends must share the browser unless T6 is built.
- `localStorage` limit is ~5 MB; the ledger and idempotency tables are capped to stay small.
- Solar-term dates are fixed approximations (±1 day).
- The leaderboard week is computed in `America/Detroit`. Records use each user's own timezone for “today”.

## 11. Status log

Newest first. Format: `YYYY-MM-DD · agent · summary · next`.

- **2026-12-08 · claude** · Reviewed and merged Codex's **PR #9** (`scenes/summit-pagoda` + living-map QA report) and **PR #10** (A8: 11 painted disciples, 146 KB). Both look great: the summit balcony reads in every crop, and the disciples are one consistent design that sits well next to the buildings. **Fixed everything the QA found (my code):** Mine glints now follow each level's crystals (`MINE_CRYSTALS`, Lv1–4); the Qi light follows the painted rune ring of each Array level and hides behind the pillars standing over it (`QI_RING`, an SVG mask per level); a place's own light (`PlaceGlow`: stove fire, well, crystals, Qi ring) is now drawn *with the place* by day, so disciples walking in front cover it, and above the night shade at night; the south walker stops before the Heaven Ranking Stele's name plaque (`upTo`); walkers stop and restart when reduced motion is switched while the map is open; the painted lanterns get a soft halo instead of a hot spot over the face; toasts no longer take taps and keep clear of the map's zoom buttons on phones. The level diamonds by the Array were already in the right order (the disciple walks in front of them). Art: 118/144, 9.3 MB of 12 MB. 117 unit tests, 16 e2e runs. **Next:** nothing queued for Codex; optional leftovers stay as listed (app icon, wardrobe shop icons).

- **2026-12-07 · codex** · Completed A8, with seven daytime walkers and four lantern carriers. Verified both walking directions, path contact and lantern glow at noon and 22:00 on desktop and phone, and all 11 images in the Art Gallery. Evidence in [map views](docs/qa/a8-map.webp), [path and lantern closeups](docs/qa/a8-paths.webp), and [the A8 gallery](docs/qa/a8-gallery.webp). **Next** · Review the map QA findings in the PRs.

- **2026-12-07 · codex** · Added the A6 Summit Pagoda scene and checked the default and View scene at 390 × 844, 375 × 667 and 1280 × 800. Tested the living map at Hall Lv1 and Lv4, at noon and 22:00, on desktop and phone. Findings on mine glints, the Qi ring, map plaque and phone control overlaps, and live reduced-motion switching are in the PR. Evidence in [Summit views](docs/qa/summit-views.webp), [map matrix](docs/qa/living-map-matrix.webp), [walker routes](docs/qa/living-map-routes.webp), and [effect closeups](docs/qa/living-map-effects.webp). **Next** · A8 painted disciples.

- **2026-12-07 · claude** · Owner decision for Codex's next batch: `scenes/summit-pagoda`, a QA pass on the living map, then **A8 painted disciples**. Prepared A8: 11 new catalog slots (`map/disciple-1..7`, `map/disciple-night-1..4`, 256 px, ≤ 40 KB, group A8 in the Art Gallery), art-guide §6 *Disciples on the paths* (the rules the code depends on + one prompt per disciple) and §13 checklist. `MapLife.tsx` draws a painted disciple when its file exists (88 units wide, standing on its bottom centre, flipped when walking left, with the shadow) and keeps the SVG chibi as the fallback; night glows move to the painted lantern (75 % across, 50 % down). Checked with temporary placeholder images (removed): feet on the paths, flipping, night glow position. Not doing for now (owner): the other A7 decorations/UI kit, the app icon, the A5 fox poses and wardrobe icons. 117 unit tests. **Next for Codex:** `scenes/summit-pagoda` + the living-map QA report, then A8.

- **2026-12-07 · claude** · Owner request: **the living map** (make the overall look more active). New `map/MapLife.tsx` + CSS in `index.css`. **Disciples** — seven little chibi disciples in sect robes (scroll, bucket, broom…) stroll back and forth along the painted stone paths and pause at each end; each one is depth-sorted with the places (a `WALKS` entry gives its path and draw depth), so the pier path goes *behind* the Cloud-Viewing Terrace and the kitchen path into the back of the Spirit Kitchen instead of over the roofs. At night four of them carry lanterns whose light shines through the night shade. One `requestAnimationFrame` per walker writes its transform (no React re-renders). **Place effects:** steam from the kitchen pot and a flickering stove fire, incense smoke at the Training Grounds, light and sparkles on the Jade Spring Well with a dripping spout, glinting crystals at the Mine (matched to the Lv1–2 and Lv3–4 art), light flowing round the Qi Array's rune circle with rising motes, ripples on Lotus Lake (once unlocked), falling-water streaks and soft mist at the waterfall, butterflies at the Spirit Garden by day; night lanterns flicker. Light sources are drawn above the night shade so the island glows at night. **Companion** wanders to its lodge door and back (16 s loop). **Floating island:** the map is now two SVGs — the sky stays still while the island SVG gently bobs (composited CSS transform). None of it runs on still scene backdrops or while placing garden plants; reduced motion stops it all (walkers stand on their paths). Checked desktop + phone, day + night; 59 fps on a 4× throttled phone CPU. 117 unit tests, 16 e2e runs. **Next:** nothing pending for this; Codex optional art (`scenes/summit-pagoda`, `icons/app`) unchanged.

- **2026-12-07 · claude** · Owner-approved polish. **Tab icon + link previews:** `index.html` now has a description, a fox-face tab icon (`public/favicon.png`, cropped from `companions/fox-1`; swap in Codex's `icons/app` later) and Open Graph / Twitter tags with `public/og-image.jpg` (1200×630, a real capture of the map with the title plaque) so the link previews nicely in Canvas, Slack, iMessage and the class showcase. `og:url`/`og:image` are absolute (GitHub Pages URL) — update them if the site moves. **No more "coming soon":** the Lotus Lake festivals line is gone (F5 deferred), and the **Summit Pagoda** (Hall Lv4) is now *The View from the Summit*: the whole island to pan around plus *Your Sect's Journey* (days of practice, lifetime points, realm, sect rank, companion form, seals, garden spots, Seclusion sessions). New scene slot `scenes/summit-pagoda` in the catalog + art-guide §9 prompt (map backdrop until painted); `GameState.daysLogged`; `SoonContent` and the "soon" scene kind removed. 117 unit tests, 16 e2e runs. **Next for Codex (optional):** `scenes/summit-pagoda`, `icons/app`.

- **2026-12-07 · claude** · Reviewed and merged Codex's **PR #8** (A7 batch 1: 9 icons, 16 Book of Fate seals, 4 garden plants; 466 KB). Checked the HUD, Quick Log and habit cards (desktop, phone, night), earned vs locked seals on the Treasure Pavilion (locked ones read by shape in greyscale), the garden shop and all six garden spots on the map — all good. **Follow-up on my side:** resource emoji (💎 ✨ 📜) left in my own screens now use the painted icons through a new `ResIcon` (ui.tsx): claim panels, upgrade costs, habit cards and tips, missions, wardrobe, garden shop, sign-in screen, and the map's `+N` reward badges (SVG `<image>`). Art: 106/132, 9.1 MB of 12 MB. 117 unit tests, 16 e2e runs. **Next for Codex:** what's left in the catalog is optional — UI kit pieces (panel, frame, button, plaque, badge, seal stamp), the app icon, the A5 fox poses and wardrobe icons; the 8 festival plants stay deferred with F5.

- **2026-12-07 · codex** · **A7 batch 1 complete** with 9 icons derived from the approved jade stone, 16 Book of Fate seals with a shared rim, and 4 garden sprites (466 KiB combined). Checked the HUD, Quick Log, Training Grounds, earned and locked seals, title selection, the shop, all six garden spots, and the Art Gallery at 1280 px and 390 px by day and night. The browser console showed no errors. **Next** · Review the single A7 batch 1 PR.

- **2026-12-07 · claude** · Owner decision: **F5 Festivals deferred** (not now). With F1–F4 and F6–F9 done, the P3 function list is complete for this project. Lotus Lake keeps its "Festivals are coming soon" line under the Sect Missions board. **Next:** Codex A7 batch 1 (icons, Book of Fate seals, 4 garden plants — no festival plants); remaining options for Claude are P4 polish (e.g. photo mode at the Summit Pagoda, the last place that still says "coming soon").

- **2026-12-07 · claude** · **F8 complete: friend visits by flying boat.** ⛵ Visit at the Sky Ferry Pier now opens `#/visit/<userId>` (replacing the old pop-up): a ferry sails across a sea of clouds (`BoatVoyage`, instant with reduced motion), then the friend's island fills the screen — pannable, read-only — with a card for their sect, rank, realm and title, their companion (in its outfit) greeting you, and **Send a paper crane**: the existing daily blessing, now shown as an origami crane flying from their pier to their Companion Lodge (`CraneFlight`) where it perches (`PerchedCranes`, up to three). Your own map shows the cranes friends sent you today. The HUD's return button reads "← Back to the Pier" while visiting. Backend: `PublicSect.blessedByMeToday`. New WorldMap props `cranes` and `overlay`, plus `companionSpot()`. Non-friends / bad links go back to the pier with a message. 117 unit tests; e2e 16 runs (new @phone visit test). **Next:** F5 festivals (the last P3 function); Codex A7 batch 1.

- **2026-12-07 · claude** · **F7 complete: backup import.** Settings (tap the sect name, or Sect Hall → Profile & settings) → **Import backup**: pick the JSON from Export → `parseBackupText()` (`src/game/backup.ts`, pure) checks size, JSON, format/version and every field against the game's rules (balances, building levels incl. Mine/Array ≤ Hall + 1, garden slots, record values within each habit's max, known seals/missions/wardrobe ids; odd ledger rows dropped; **daily scores recomputed** from records + goals, never taken from the file) → a preview card (sect, username, companion, realm, levels, days logged, seals, export date) with a warning → **Replace with this backup** → backend `importBackup()` runs the same check, replaces the account's sect and history (keeps login and timezone; friends and a running Seclusion session are not imported) and writes `import:backup` (chronicle: "restored from a backup"). Exports now include `format: "immortal-life-backup", version: 1`; older exports still import. New error `backup_invalid`. 116 unit tests (two-browser round trip, idempotency, tampered/damaged files); e2e 14 runs (new @phone test: download export in one browser, refuse a damaged file, import in another). **Next:** F5 festivals (needs Codex's festival plants) or F8 friend visits; Codex A7 batch 1.

- **2026-12-07 · claude** · Owner request: **companion form in cheat mode.** The ⚡ Cheat sheet now has a *Companion form* row: tap any of the five forms to jump to that realm (the growing ceremony plays when it goes up), or "Back to real progress". Implemented as a lifetime-points offset (`user.cheatPoints`, optional): `lifetimePoints()` = real daily scores + offset, so real practice keeps adding on top; realm-based seals (Golden Core) count; the chronicle marks it "(cheat mode)". `GameState.realmCheated`. 112 tests. **Next:** F7 backup import.

- **2026-12-07 · claude** · **F4 complete: companion growth** (rewritten for the four companions). **Wardrobe** at the Companion Lodge: Red Scarf 40, Paper Lantern 60, Straw Hat 80 Scholar's Heart (`WARDROBE` in rules.ts) — bought once (`buyWardrobe`), worn in any combination (`setWorn`), purely cosmetic. Worn items are drawn in SVG (`WardrobeArt.tsx`) and placed on each of the 20 painted forms from measured anchors (`companionAnchors.ts`), so they appear everywhere the companion does: the map, the bubble, place pages, tutorial, Dawn Bell, Seclusion, and friends' visits (`PublicSect.worn`). **Growing ceremony** (`CompanionEvolution.tsx`): when a log raises the realm, the old form shakes, light bursts and the new form appears (never on reload). **Petting** floats a heart and counts affection (`petCompanion`; a counter only). **Rename** (`renameCompanion`, same name rules as founding). New chronicle line for wardrobe purchases; new error `already_owned`; optional user fields `wardrobe`, `affection`. 111 unit tests; e2e now 12 runs (new @phone companion test). The painted `fox/wardrobe-*` icons (A5) are now just shop icons — see art-guide §10. **Next:** Claude F7 backup import or F5 festivals; Codex A7 batch 1.

- **2026-12-07 · claude** · **F9 complete: end-to-end tests.** `npm run e2e` builds, serves `dist/` and plays the real game in Chromium with `@playwright/test` (pinned to 1.63.0): founding + the five-step tutorial through the place pages, the Dawn Bell + old links, Quick Log → claim → upgrade reveal, buying and placing a plant, two accounts befriending and blessing each other with the stele, cheat mode → Lotus Lake missions → Book of Fate title → chronicle, and the Seclusion Timer surviving a reload. Tests tagged `@phone` also run on a Pixel-7-sized screen (and check for sideways scrolling). 10 runs in ~30 s; stable under `--repeat-each=3 --workers=4`. CI has a new `e2e` job (Deploy is unchanged). **Next:** Codex A7 batch 1; Claude F4 companion growth (wardrobe) or F7 backup import.

- **2026-12-07 · claude** · **F6 complete: Sect Chronicle (宗门志).** A timeline card at the bottom of the Sect Hall (newest day first, "Show older") tells the sect's story from data the game already keeps: founded, first day of practice, tutorial gift, every building level (cheat-mode changes marked), the clouds parting over each place, realms reached with the companion's new form, seals, plants, friends, missions and Seclusion sessions — milestones only, never health numbers. `buildChronicle()` / `chronicleText()` in `src/game/chronicle.ts` (pure, tested); backend `getChronicle()` (read-only). Upgrades now also write a `level:<building>` ledger row; older saves are reconstructed by counting `upgrade:` rows (one per request). Accepting a friend stores `respondedAt` (optional). Also fixed English articles everywhere ("an Immortal Sect", "over Lotus Lake") via `withA()` / `withThe()` in i18n. Note: the ledger keeps the last 3,000 rows across all accounts in this browser, so very old milestones can drop out of the chronicle. 106 tests; Playwright desktop + phone. **Next:** Claude F9 E2E tests (`npm run e2e`); Codex A7 batch 1.

- **2026-12-07 · claude** · **F3 complete: Sect Missions (宗门任务).** Each player gets three missions a week, picked deterministically from a pool of 10 (`missionsForWeek(userId, weekStart)` in `src/game/missions.ts`): study on 3 days, outdoors on 2, water on 4, exercise on 3, sleep on 4, meals on 5, one complete day, buy a plant, finish a Seclusion session, collect rewards twice — days and actions only (C5). The backend counts this week's facts from records and the dated ledger (finished Seclusion sessions now write `seclusion:done`), and `claimMission` pays +10 Scholar's Heart (`MISSION_REWARD_WEN`, cap `MISSION_WEEK_CAP_WEN` = 30), stored per week in `user.missionClaims` (optional, last 8 weeks). The board lives at Lotus Lake, and in the Sect Hall until Lotus Lake's clouds part (Hall Lv3); a toast says when a mission is done and where to collect it. New errors `mission_not_ready`, `mission_claimed`. 100 tests; Playwright desktop + phone (seeded week, in-app completion toast, collect, 30/30 cap, board moves to the lake, no overflow). **Next:** Claude F6 Sect Chronicle or F9 E2E tests; Codex A7 batch 1.

- **2026-12-07 · claude** · Owner requests **R1 Cheat mode** and **R2 Building level preview** (task board → Owner requests). ⚡ Cheat (作弊) sits under the resources in the upper right on every screen; its sheet maxes out or resets all buildings, or sets any level from each building's level path (`BuildingPath`), keeping Mine/Array ≤ Hall + 1 (`cheatLevels`, `validLevels` in rules.ts; `demo.setBuildingLevels` in the backend, logged as `cheat:*`). The Sect Hall, Mine and Array pages now show a *Level Path* card like the companion's evolution path. 94 tests; Playwright at 1280/390/360 px: set single levels, max all (clouds part, Immortal Sect seal), reset, no overflow. **Next:** Claude F3 Sect Missions; Codex A7 batch 1 (icons, seals, garden plants).

- **2026-12-07 · claude** · Reviewed and merged Codex's **PR #5** (A4 places), **PR #6** (A6, all 16 scene backgrounds) and **PR #7** (Quick Log talisman), resolving the HANDOFF conflicts (every entry kept). Scenes checked at 390 × 844, 375 × 667 and 1280 × 800 in both the default view and View scene: every subject sits in the crop-guide box above the plaque on phones, desktop shows the full top band, and the paintings are finished under the panel; Summit keeps the map backdrop; the talisman opens Quick Log by click and keyboard; all 78 gallery images load. Art budget now 8.6 MB of 12 MB with A5 + A7 (56 images) still to come — keep those small. **Fixed (my code, reported by Codex):** at ≤ 390 px the Mine, Qi Array and Companion Lodge panels overflowed — the long "Nothing yet — go log practice" claim label couldn't wrap (`Button` is nowrap) and the five-form evolution row was wider than a phone. The claim button now wraps, place-page grids let items shrink (`[&>*]:min-w-0`), and `EvolutionPath` uses equal columns with wrapping labels (smaller sprites ≤ 430 px). A bounds check (every element inside the panel, not just page scroll) passes on all 17 pages at 360/375/390 px, Hall Lv1 and Lv4. **Also fixed:** during tutorial step 2 the talisman lost its fixed position (`.tutorial-target` sets `position: relative`); the ring is now on an inner element. 91 tests. **Next:** Codex the rest of A7 (decorations, icons, Book of Fate seals) and/or A5 companion poses; Claude F3 Sect Missions or F6 Sect Chronicle.

- **2026-12-07 · codex** · Added the approved **Cloud charm** for the Quick Log talisman (A7). The game loads the transparent 256 × 256 WebP automatically. Checked the button at 1280 px and 390 px, confirmed a sample log survived reload, and verified the art gallery entry. **Next** · Review the Quick Log PR.

- **2026-12-07 · codex** · **A6 complete** with 16 approved Style B backgrounds (2,791 KiB combined). Verified all place routes, View scene and Back at 1280 px and 390 px, Escape on desktop, all 16 gallery images, and the map backdrop at Summit Pagoda. The Mine, Array and Companion Lodge panels have the same horizontal overflow at 390 px on `main` and with the painted backgrounds. **Next** · Review the A6 PR.

- **2026-12-07 · codex** · Finished A4 with the approved A artwork for all 14 places. Saved the transparent PNGs, optimized the WebPs, and updated the art checklist. Inset the Training Grounds props into the painted plaza and verified all 14 sprites on the sect map, their place pages, and the art gallery. Checked the locked places and the map at desktop and phone widths. **Next** · Review the A4 PR and draft A6 scene backgrounds from art-guide §9.

- **2026-12-07 · claude** · Reviewed Codex's **PR #5** (A4, 14 painted places) in the game: day/night, Hall Lv1/Lv4, all 14 close-ups, phone; every sprite sits on its anchor and matches the buildings — approved (waiting for the owner to merge). Fixes on my side: removed the code-drawn sect gate (Scenery) that stood in front of the painted Heaven Ranking Stele. **For A6:** measured the real crop of place pages at 375–1920 px and drew **`docs/scene-crop-guide.png`** (exact overlay for a 1536 × 1024 scene; art-guide §9 rewritten with the numbers: main subject inside x 531–1005, y 60–318, the only box every phone shows). Added **View scene (观景)** on place pages with a painting: the plaque and panel slide away to show the whole scene (Back / Escape returns). 91 tests. **Next:** owner merges PR #5; Codex A6 using the crop guide.

- **2026-12-02 · claude** · **F2 complete: Book of Fate (仙缘录)** at the Treasure Pavilion (opens at Sect Hall Lv2). 16 seals (First Step, Stone Gatherer, Builder, Full Day, Seven Seals, Bookworm, Sunseeker, Well Rested, Hydrated Immortal, Gardener, Collector, Kind Heart, Fellow Travelers, Golden Core, Immortal Sect, Deep Focus) defined in `src/game/achievements.ts`; the backend computes `AchievementFacts` (days, actions, levels — never amounts) and after every action saves newly earned seals with the date (`user.achievements`, optional field), so a seal stays earned. New-seal toasts (+ chime). Pick an earned seal as your **title**: shown on the Heaven Ranking Stele, on friend visits and in the Sect Hall (`setTitle`, `GameState.title`, `LeaderboardRow.title`, `PublicSect.title`). Seals use painted `achievements/<id>` when Codex adds them (A7), else a drawn cinnabar seal. `sealTier` moved into rules.ts. 91 tests (backend: earning, persistence, days-not-amounts, Full Day, Seven Seals, titles + friends, old saves); Playwright desktop + phone. **Next:** Codex A4 places (then A6 scenes; A7 seals/UI whenever); Claude F3 Sect Missions or F6 Sect Chronicle.

- **2026-12-02 · claude** · **F1 complete: Seclusion Timer (闭关修炼)** at the Scripture Pavilion. Pick 15/25/50 min → a calm candle view (burning candle, incense, progress ring, your companion resting; keeps the screen awake where allowed) with Hide and Leave early. A chip under the HUD shows the time left anywhere. The session lives in the backend (`user.seclusion`, optional field, no DB bump), so it survives a reload or another tab; when the time is up it finishes by itself and logs the minutes as ordinary study through the new private `applyRecord()` (shared with `saveDailyRecord`, so caps and rewards are identical). Leaving early offers "Log the N minutes you studied?" from 5 minutes up. New rules `SECLUSION_MINUTES`, `SECLUSION_MIN_LOG`, `seclusionMinutes()`; `GameState.seclusion`, `serverNow`, `seclusionDone`; error `seclusion_active`. 83 tests; Playwright desktop + phone (start, hide, reload, leave early, auto-finish on the map, too short). **Next:** F2 Book of Fate.

- **2026-12-02 · claude** · Reviewed and merged Codex's **PR #4** (A3: 12 building sprites + construction scaffold). Checked all four tiers on the map (desktop, phone, night, zoomed out), claim/upgrade on the place pages and the gallery — sprites sit on their anchors and the Hall Lv4 halo clears the Summit plaque. **V6 complete: game feel** (new `src/fx/`): logging pops a "+N" float from the tapped button (study's Scholar's Heart flies into the HUD), and Mine/Array rewards travel as **glowing wisps on the map** from the habit's place (played when you return, or right after closing the Quick Log); claims burst into the HUD counter, which rolls up; upgrades open **`UpgradeReveal`** (old sprite → bamboo scaffold + dust → light burst → new level; the Hall adds its new rank, the new cap and any place whose clouds part); places whose goal is met glow and sparkle; all six logged = petals by day / fireflies at night and a gold "Today complete (圆满)" chip; cranes cross the sky; seasonal snow / petals / leaves / fireflies from the solar term. **Sound & vibration** toggle in Settings (Web Audio synth, no files; off by default; no AudioContext until it's on). `habitDone()` in rules is now the one goal-met rule. Every effect has a reduced-motion version. 78 tests; Playwright: tutorial, wisps, claim burst, both reveals, all-six-done, sound toggle, reduced motion, phone, no console errors. **Next for Codex:** **A4 places (14 sprites)** — the map is the hub and the code-drawn places now stand next to painted buildings — then A6 scenes; `ui/talisman-quicklog` (A7) is used automatically if it arrives early. **Next for Claude:** a P3 function (F-tasks), e.g. the Seclusion Timer or the Book of Fate.

- **2026-12-01 · codex** · Finished A3 with the approved Mine Lv.4 (A) and Array Lv.4 (A). Optimized all 12 approved sprites and checked them off in the art guide. Played all nine upgrades through the V5 place pages, verified the final tiers and Hall Lv.4 halo spacing on the sect map at phone width, and confirmed all 12 art gallery entries load. **Next** · Review the A3 PR. The scaffold art is ready for the V6 upgrade reveal.

- **2026-12-01 · claude** · Reviewed and merged Codex's **PR #3** (A2 screens + cloud fog; checked in the real game at desktop and phone width). **V5 complete: place pages, game HUD, Quick Log.** No more tab bar: the map is full-screen with a floating HUD (profile chip → settings, resources), season/today/Places chips, the companion bubble and the **Quick Log talisman (符)** bottom-right (uses `ui/talisman-quicklog` when it exists). Every place opens **`#/place/<id>`**: `ScenePage` shows `scenes/<id>` full-screen when painted, otherwise the map held still and zoomed on the place; plaque + scroll panel + peeking companion + cloud wipe. Content per place comes from the `SCENES` table (`src/components/map/places.ts`). New: Sect Hall overview with **sect ranks** (Humble Hermitage → Rising Sect → Renowned Sect → Immortal Sect), habit tips, "what fills it" on Mine/Array. `BuildingModal` → `BuildingPanel`; `useSaveRecord()` shared by every logging surface. Return to Sect lands with the place you left in view. Tutorial step 1 completes on the Training Grounds or any habit place; step 3 at the building says "Tap Claim". `NAV` removed. 71 tests; Playwright: full tutorial through place pages, all 17 places from the Places list, Quick Log, Jade Well logging, garden buy + place, sample friend on Pier/Stele, old links redirect, phone 390 px with no horizontal scroll, no console errors. **Art note for Codex (A6):** art-guide §9 now says where the panel sits (subject in the upper-middle third; phones show only the middle third of the width). **Next:** Codex A3 buildings, then A6 scenes; Claude V6 (juice).

- **2026-12-01 · codex** · Integrated the approved Sect Hall Lv.4 (A), Spirit Stone Mine Lv.3 (A), and Qi Gathering Array Lv.3 (B). Verified that the map switches sprites at those levels and that all three load in the gallery. The Hall Lv.4 export now has transparent padding to clear the Summit Pagoda nameplate. **Next** · Review the options for Mine Lv.4 and Array Lv.4, then verify the full art set and open the A3 PR.

- **2026-12-01 · codex** · Integrated the approved Sect Hall Lv.3 (A), Spirit Stone Mine Lv.2 (B), and Qi Gathering Array Lv.2 (B). Verified that upgrading each building shows the corresponding sprite on the sect map and that all three WebPs load in the art gallery. **Next** · Review the options for Hall Lv.4, Mine Lv.3, and Array Lv.3.

- **2026-12-01 · codex** · Integrated the approved A3 sprites for Sect Hall Lv.2 (A), Spirit Stone Mine Lv.1 (B), Qi Gathering Array Lv.1 (B), and the construction overlay (A). Verified the new buildings on the sect map and all four sprites in the art gallery. V6 will use the scaffold for the upgrade reveal. **Next** · Review the options for Hall Lv.3, Mine Lv.2, and Array Lv.2.

- **2026-11-30 · codex** · Finished A2 with the approved B artwork. Optimized the landscape and mobile title, three prologue panels, Dawn Bell, and cloud fog. Verified the art in the opening flow and Art Gallery, and confirmed that tapping the painted fog shows the existing lock notice. **Next** · Review A3 building art on its own branch.

- **2026-12-01 · claude** · Merged Codex's **PR #2** (Honey Stone `map/island-base`) and **`codex/art-pet-evolutions`** (4 companion evolution sheets) into `main`, resolving HANDOFF conflicts (kept every entry). **Island:** `art:optimize` now removes the painting's own sky (flood fill from the border + a hazy-sky pass in the top half; pond and waterfall untouched) and the map feathers its edges and matches the daytime sky, so there's no square edge by day or night. **Companions (owner's choice):** founding step 3 is now *Choose your companion* (Sea Guardian Turtle, Autumn Lantern Fox, Cloud-Striding Horse, Moon Palace Rabbit) + name with per-companion suggestions; `art:optimize` cuts each sheet into `companions/<id>-1..5` (column gaps, or connected blobs where forms overlap); `<Companion>` shows the form for the player's realm on the map beside the renamed **Companion Lodge (灵宠居)**, in the bubble, Dawn Bell, tutorial, Settings and friend visits; the **Companion (灵宠)** page shows the 5-form evolution path. `GameState.foxName` → `companionName` (still stored as `foxName`); pre-companion accounts keep the fox. 62 tests; Playwright: all four companions, legacy account, night/day zoom-out, phone. **Next for Codex:** pull `main`, then A2 screens and A3 buildings (optional later: dedicated sprites for any `companions/<id>-<n>`).

- **2026-11-30 · codex** · Added the approved Honey Stone `map/island-base` WebP. Verified that it renders on the sect map and in the Art Gallery. The existing place anchors sit on the reserved clearings. At full zoom-out the opaque background's sky edge is visible against the map sky. **Next** · Review the title art, prologue, Dawn Bell, and cloud fog previews.

- **2026-12-01 · claude** · **V3 complete: opening flow.** Title → story → found your sect (name sect + fox, first goals today) → guided first loop (tap Training Grounds → log water → claim → upgrade → +30 Scholar's Heart gift → Garden) → Dawn Bell each new day (solar term, fortune slip, yesterday's seal, blessings, gentle "welcome back" after 3+ days; no streaks). Map got `still`, `highlight` (ring + arrow; `tall` per place) and `flyTo`. Sect/fox names shown on the map chip, fox bubble, Pet page, Settings, friend visits. **Important for both agents:** `localBackend.load()` discards a DB whose `version` isn't 1 — never bump it; add optional fields with defaults instead (see `onboardingOf`). 55 tests; Playwright flow (fresh, skip-everything, next-day Dawn Bell, legacy account, phone) passes. **Next:** Codex A2 art lands → check title/prologue/dawn screens; Claude V5 (HUD + scene pages) or V6 (juice).

- **2026-12-01 · claude** · **V4 complete: explorable world map** in the owner's chosen style (cozy cartoon floating island, bold outlines). New `src/components/map/` (WorldMap, layout, Terrain, PlaceArt, Scenery, buildings); the Sect page is now a full-screen map with season/progress chips, a fox bubble and a Places list; Garden placement, friend visits and the sign-in preview use the same map. Habit places open Practice scrolled to that habit; the stele opens the leaderboard. Night darkens the whole scene with the moon/stars on top. Generated **`docs/map-layout-reference.png`** (1536×1024, exactly the `map/island-base` frame) and rewrote the art guide's style blocks to the cartoon look plus the island-base prompt around that reference. Removed the old fixed `SectScene`. 48 tests; full Playwright playthrough passes. **Next:** Codex A2 (island base + screens) and A3 (buildings); Claude V5 (HUD + scene pages) or V3 (title → prologue → founding → tutorial).

- **2026-11-30 · codex** · Added the approved turtle, fox, horse, and rabbit evolution sheets to the Art Gallery references. Each covers five cultivation realms, with one through five tails on the fox. Optimized the transparent WebPs and checked off all four in the art guide. **Next** · Use the sheets as references for individual companion sprites.

- **2026-12-01 · claude** · **V1 complete: English (中文) everywhere.** New `<L>` component + `label()`; converted nav, map plaques, all pages, modals, toasts, errors, settings; units now `min`/`mL`/`h`; demo friends have English names; `<html lang="en">`. Kept decorative Chinese on purpose: the 仙 emblem, the hall's in-world sign, and the seal-stamp characters (with English meaning). Added `tests/i18n.test.ts` and `tests/docs.test.ts` (fails if a key doc is emptied or loses its sections, after my V2 commit accidentally emptied this file; thanks Codex for restoring it and for fixing the art test to accept ticked boxes). 42 tests. Playwright playthrough passes at 390/768/1280 px. **Next:** Codex A2 (screens + map); Claude V3 (title → prologue → founding → tutorial) or V4 (explorable map).

- **2026-11-30 · codex** · Completed A1 with the approved Autumn Lantern references. Saved the source PNGs under `art-src/`, optimized both WebPs, and checked off `fox/sheet` and `buildings/hall-1` in the art guide. The catalog test now includes completed checklist entries. Restored the handoff from Git history and updated the V2 art workflow. **Next** · Use the approved art as references for A2 (screens and map).

- **2026-12-01 · claude** · Wrote **Proposal v2** (`docs/proposal-v2.md`): English-first labels, title → prologue → founding → tutorial → Dawn Bell, an explorable sect map where every function is a place (Training Grounds hub + 6 habit places + 8 more, 3 unlocked by Hall level), scene pages, juice, and new functions (Seclusion Timer, achievements, missions, fox wardrobe, festivals, chronicle, import, friend visits). Wrote `docs/art-guide.md` with style blocks, specs and prompts for about 108 images, for Codex. Replaced the task board with V/A/F tasks and changed C3 to English (中文). No code changes. **Next:** Claude starts V1–V2; Codex starts A1 (fox sheet + hall-1) as soon as possible.

- **2026-11-30 · claude** · Added GitHub Pages deployment (`deploy.yml`, auto on push to `main`), the play-online link and publishing steps in README, and constraint C6 (manual input only — owner decided against Apple Watch/Health sync). **Next:** owner makes the repo public and sets Pages source to GitHub Actions; then T1/T7 remain the most valuable tasks.

- **2026-11-30 · claude** · Built the full MVP from scratch: rules + LocalBackend + 27 tests; isometric SVG sect (5 hotspots, level-based art, 6 slots, day/dusk/night sky, peach petals); Practice (6 quick cards, goal editor, seal journal); Fox page (4 moods, tails by realm, daily fortune, breathing exercise); Garden (shop + placement on the map); Friends (search, requests, blessings, weekly board, visit sect); Settings (realm, demo tools, export, delete). Dropped the planned Supabase layer per the owner's no-API constraint. Verified in Chromium at desktop and iPhone sizes. **Next:** see the task board; T1 (import) and T7 (e2e) are the most valuable.
