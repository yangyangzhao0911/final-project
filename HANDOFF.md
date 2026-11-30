# HANDOFF — 万道仙宗 · Immortal Life

**Audience:** the AI coding assistants on this project (Claude Code and OpenAI Codex) and any human teammate.
**Read this file before you change anything.** Update the [Status log](#9-status-log) at the end of every working session.

---

## 0. TL;DR

- A **static, local-first** React + TypeScript web game. **No backend, no external APIs, no paid services, no API keys** (this is a hard constraint from the project owner).
- All persistence goes through **one interface** (`src/api/backend.ts`), implemented by `LocalBackend` (`src/api/localBackend.ts`) on top of `localStorage`.
- All game numbers and formulas live in **one pure module**: `src/game/rules.ts`. UI code never does reward math itself.
- The **full MVP from the original requirements is implemented**, and `npm test` (27 tests) plus `npm run build` both pass.
- Before you push: `npm test && npm run build` must pass.

## 1. Project constraints (from the owner — do not break)

| # | Constraint |
|---|---|
| C1 | **No external APIs or paid services.** No Supabase/Firebase/OpenAI/etc. Everything runs as code in the browser. Don't add network calls, CDN scripts or web fonts at runtime. |
| C2 | Development is done by **Claude Code and Codex collaborating through GitHub** (this repo). |
| C3 | UI is **bilingual: Chinese first, English beside or under it**. Every new label needs both (`src/i18n.ts` or inline `{zh, en}`). |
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

Node 18+ (CI uses Node 20). `npm run preview` serves the production build at http://localhost:4173.
CI (`.github/workflows/ci.yml`) runs typecheck, tests and build on every push and PR.

**Live site:** https://yangyangzhao0911.github.io/final-project/ — `.github/workflows/deploy.yml` publishes it to GitHub Pages on every push to `main`. **Merging to `main` = deploying to players**, so only merge green, finished work. The build must keep working from a sub-path: keep `base: "./"` in `vite.config.ts` and the `HashRouter` in `App.tsx` (no server rewrites on Pages).

## 3. Architecture

```
src/
  main.tsx               creates LocalBackend → <GameProvider> → <App>
  App.tsx                auth gate + HashRouter with 5 routes
  api/
    backend.ts           Backend interface (every server-side operation), GameError codes, newRequestId()
    localBackend.ts      localStorage implementation: locking, idempotency, all mutations
  game/
    rules.ts             ALL constants & formulas (pure, unit-tested)
    types.ts             shared types (GameState, records, leaderboard rows…)
    time.ts              timezone-aware dates, Monday weeks, LEADERBOARD_TZ
    solarTerms.ts        24 solar terms (节气) table
  state/GameContext.tsx  React context: state snapshot, refresh(), run() wrapper, toasts
  components/
    SectScene.tsx        the isometric sect map (inline SVG), hotspots, slots, badges
    iso.tsx              iso projection helpers (Box, HipRoof, IsoEllipse)
    Decorations.tsx      SVG art for the 4 garden items
    Fox.tsx              SVG spirit fox (4 moods, 1–5 tails)
    BuildingModal.tsx    claim / upgrade dialog
    SealJournal.tsx      weekly seal (印章) journal
    SettingsSheet.tsx    profile, realm, demo tools, export, delete account, sign out
    Layout.tsx, ui.tsx   shell, nav, buttons, cards, modal, toasts
  pages/                 Auth, Sect (仙府), Practice (每日修行), Pet (灵宠), Garden (灵植园), Friends (仙友)
  i18n.ts                all bilingual strings, error messages, fox lines, proverbs
  hooks.ts               useMediaQuery, useHour, pickByDate
tests/
  rules.test.ts          formula/edge-case tests
  localBackend.test.ts   end-to-end rule tests against LocalBackend with an in-memory store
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

1. **Pull first.** Run `git pull` on `main` before starting work.
2. **Claim a task** by putting your name next to it in [§8 Task board](#8-task-board) and pushing that change first (small commit: `docs: claim <task>`). Don't work on a task someone else has claimed.
3. **Branch per task:** `claude/<short-name>` or `codex/<short-name>`. Keep changes focused and avoid drive-by refactors in files the other agent is likely to touch.
4. **Commit messages:** `feat: …`, `fix: …`, `docs: …`, `test: …`, `refactor: …`.
5. **Before pushing:** `npm test && npm run build` must pass. Add tests for every new rule.
6. **Merge:** open a PR into `main` (or fast-forward if the owner prefers). CI must be green. If both agents touched the same file, the second to merge rebases and re-runs tests.
7. **Leave notes:** add a dated entry to [§9 Status log](#9-status-log): what changed, what's next, any gotchas.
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

Put your name (`claude` / `codex`) in **Owner** when you start, and move the row to *Done* in the status log when you finish.

| ID | Task | Size | Owner |
|---|---|---|---|
| T1 | **Backup import** (pairs with Export): import the JSON backup to restore or move to another browser. Validate the shape and merge carefully. | M | |
| T2 | **闭关 Focus timer** on the study card: a 25-min Pomodoro that logs study minutes through `saveDailyRecord` when it finishes. Must survive a tab refresh (store the start time). | M | |
| T3 | **PWA**: `manifest.webmanifest` + a small service worker so it installs on phones and works offline (no external hosts). | M | |
| T4 | **仙缘图鉴 Achievements**: computed badges (first log, first upgrade, hall Lv4, all 4 decorations, first friend, 7 seals in a week). Derive from existing data where possible. | M | |
| T5 | **Seasonal sect skins** from `solarTermFor()`: snow on roofs in winter, lotus in the spring pond in summer, maple leaves in autumn. | S–M | |
| T6 | **Cross-device friend cards (名帖)**: since there's no server, let a player export a short code / QR (public sect + weekly points only) that a friend can paste in to show them on their leaderboard as a read-only “visiting card”. | L | |
| T7 | **E2E tests** with Playwright (`npm run e2e`): sign up two users → log → claim → upgrade → garden → friends. A dev dependency only. | M | |
| T8 | **Week recap card**: draw the week's seals + sect onto a `<canvas>` and offer “save as PNG” for sharing (no raw health data). | M | |
| T9 | **Accessibility pass**: font-size toggle, high-contrast mode, screen-reader text for the SVG map state. | S | |
| T10 | **Gentle return**: if the last log was ≥3 days ago, the fox says “welcome back” (no guilt, no lost progress). | S | |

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

- **2026-11-30 · claude** · Added GitHub Pages deployment (`deploy.yml`, auto on push to `main`), the play-online link and publishing steps in README, and constraint C6 (manual input only — owner decided against Apple Watch/Health sync). **Next:** owner makes the repo public and sets Pages source to GitHub Actions; then T1/T7 remain the most valuable tasks.

- **2026-11-30 · claude** · Built the full MVP from scratch: rules + LocalBackend + 27 tests; isometric SVG sect (5 hotspots, level-based art, 6 slots, day/dusk/night sky, peach petals); Practice (6 quick cards, goal editor, seal journal); Fox page (4 moods, tails by realm, daily fortune, breathing exercise); Garden (shop + placement on the map); Friends (search, requests, blessings, weekly board, visit sect); Settings (realm, demo tools, export, delete). Dropped the planned Supabase layer per the owner's no-API constraint. Verified in Chromium at desktop and iPhone sizes. **Next:** see the task board; T1 (import) and T7 (e2e) are the most valuable.
