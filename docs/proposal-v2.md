# Immortal Life (万道仙宗): Proposal v2, “Make it feel like a real game”

**Version:** v2.0 · 2026-12-01
**Status:** design only. Nothing in this document is built yet.
**Builds on:** the live MVP (see [`HANDOFF.md`](../HANDOFF.md)) and the original requirements ([`original-handoff-v1.md`](original-handoff-v1.md)).
**Art:** every image is specified in [`art-guide.md`](art-guide.md), with ready-to-use prompts for Codex.

> **One-page summary.** You open a beautiful title screen and tap **Begin (启程)**. You land on a large, explorable floating sect that you drag around like a real game map. Every function is a *place* you tap: the Training Grounds for daily habits, the Mine and the Qi Array for rewards, the Fox Den, the Garden, the Sky Ferry Pier for friends, and so on. Each place opens its own illustrated scene. Logging a habit sends glowing rewards flying into your buildings. Upgrades visibly transform them. As your Sect Hall grows, the clouds part and reveal new areas. The rules from v1 stay the same: real-life logging only, capped rewards, no gacha or combat, no external services.

---

## 0. What stays the same (constraints C1–C6)

| # | Constraint | Effect on v2 |
|---|---|---|
| C1 | No external APIs or paid services; everything runs in the browser | Art is static image files in the repo. Sound is synthesized in the browser. No CDNs or web fonts. |
| C2 | Claude Code and Codex collaborate through GitHub | §9 splits the work: Claude does flow and code, Codex does art and its integration |
| C3 | Bilingual UI | **Changed in v2: `English (中文)`.** English comes first and Chinese follows in parentheses |
| C4 | No gacha, disciples, equipment, PvE/PvP, war or idle production | All new features are cosmetic, reflective or social |
| C5 | Health-safe: rewards capped by personal goals; raw data never shared | Missions and achievements count *days logged*, never bigger amounts |
| C6 | Manual input only (no wearables) | The focus timer is a manual helper; the player starts it |

The game economy from v1 (`src/game/rules.ts`) is **unchanged**: the six habits, caps, building bonuses, upgrade costs and leaderboard points all stay. v2 adds a few small, capped extras (§6).

---

## 1. Language: “English (中文)”

- Every label is **English first, Chinese in parentheses**, e.g. *Spirit Stone Mine (灵石矿)*, *Begin (启程)*, *Return to Sect (回宗门)*.
- Visual style: English in normal weight; the parentheses and Chinese are slightly smaller and lighter, so the line still reads as English.
- Long sentences (fox lines, tips) are written in English, with the Chinese on a second, lighter line when it adds flavor (fortune slips, solar terms).
- Implementation: `i18n.ts` keeps `{ en, zh }` pairs; a single `<L t={…}/>` component and `label()` helper decide the order. That makes it easy to add a language toggle later (Settings → Language: English-first / 中文优先).

---

## 2. The player journey

```
 ┌─────────────┐   tap Begin   ┌──────────────┐  first time  ┌────────────┐   ┌──────────────┐
 │ Title screen│ ────────────▶ │ Signed in?   │ ───────────▶ │ Prologue   │──▶│ Founding     │
 └─────────────┘               └──────┬───────┘              │ (3 panels) │   │ (account,    │
                                      │ returning            └────────────┘   │ sect, fox,   │
                                      ▼                                       │ goals)       │
                              ┌──────────────┐ first open     ┌────────────┐  └──────┬───────┘
                              │ Dawn Bell    │ of the day     │ Tutorial   │◀────────┘
                              │ (daily card) │                │ (first     │
                              └──────┬───────┘                │ loop)      │
                                     ▼                        └─────┬──────┘
                              ┌──────────────────────────────────────▼──┐
                              │      MAIN SECT MAP (hub)                 │
                              │  tap a place ─▶ Scene page ─▶ Return     │
                              └──────────────────────────────────────────┘
```

### 2.1 Title screen
- Full-screen key art: a floating sect on a sea of clouds at dawn, cranes, and the fox sitting on a cliff edge (`title/key-art`, with a phone crop).
- Logo: **Immortal Life** with **万道仙宗** underneath (drawn as styled text, not baked into the image).
- A glowing **Begin (启程)** button that slowly “breathes”. Mist drifts and petals fall.
- Small corner controls: sound on/off, and *Continue as alice* when a session already exists.
- Shown every time the app opens; one tap continues.

### 2.2 Prologue (first time only, skippable)
Three illustrated panels with one or two lines each. A tap advances the text with a soft brush-stroke reveal.
1. **The quiet sect** (`prologue/1-ruins`): *“High above the clouds stands an old sect. Its halls have long been quiet.”* *(云海之上，有一座沉睡已久的仙宗。)*
2. **The fox** (`prologue/2-fox-finds-you`): *“A little fox spirit finds you. ‘Every day you care for yourself, the sect wakes a little more.’”*
3. **The awakening** (`prologue/3-sect-awakens`): *“A single lantern glows. Your journey begins.”*

### 2.3 Founding (account creation as a ceremony)
One screen styled as a scroll, with four short steps and a progress line at the top:
1. **Your name (道号):** username and password. The existing sign-up rules apply.
2. **Name your sect:** a free text field with suggestions (*Azure Cloud Sect (青云宗)*, *Peach Spring Sect (桃源宗)*, *Moonlit Pine Sect (月松宗)*).
3. **Name your fox:** suggestions (*Mochi*, *Tangyuan (汤圆)*, *Ember (小焰)*).
4. **Set your goals with the fox:** friendly sliders for exercise, outdoors, water and study. The text says it's not medical advice and the goals can be changed later. **These first goals apply today.** Later changes still start tomorrow (anti-farming rule).

### 2.4 Tutorial: the first loop (about 60 seconds)
The fox guides with a pointing paw and a dimmed overlay. The player can skip at any step.
1. *“This is your sect! Let's train.”* → highlight **Training Grounds** → the player logs any habit.
2. Glowing stones or qi fly along the path into the **Mine** or **Array** → *“Rewards wait in your buildings. Tap to collect!”* → the player claims.
3. *“Let's make the mine stronger.”* → highlight Upgrade. The start balance of 150 stones covers a mine upgrade (100).
4. **Welcome gift:** +30 Scholar's Heart (once per account) → *“Study earns Scholar's Heart. Let's plant something!”* → the Garden opens with Bamboo affordable. The tutorial ends.

### 2.5 Every later visit: the Dawn Bell (晨钟)
On the first open of each day (in the player's timezone):
- a bell rings (if sound is on), and a card shows the **solar term** (节气) with its tip, the **fortune slip** (灵签), blessings received yesterday, and yesterday's seal being stamped;
- one button, **Enter the Sect (入宗)**;
- there are **no streak counters and no guilt**: after a gap the fox just says *“Welcome back! The sect kept your place warm.”*

---

## 3. The main page: an explorable sect map

### 3.1 Map behaviour
- **World size:** 3072 × 2048 world units. The background art (`map/island-base`) is generated at 1536 × 1024 and displayed at 2×. Buildings are separate crisp sprites on top.
- **Pan:** drag with one finger or the mouse. **Zoom:** pinch, the scroll wheel or +/− buttons, from 0.6× to 1.6×. Gentle inertia, with soft limits at the cloud edge.
- **Camera:** on first load it's centered on the Sect Hall. On return from a place it's centered on that place. Double-tap zooms in.
- **Paths** between places are drawn by code (stone paths in SVG), so they always line up with the sprites.
- **Accessibility:** a **Places (地点)** button opens a plain list of all places (also keyboard-navigable), so the map is never the only way in.
- **Performance:** sprites are lazy-loaded WebP, with an art budget of about 12 MB total. Animations are CSS transforms only. Motion follows `prefers-reduced-motion`.

### 3.2 HUD (always on top of the map)

> **Built (V5).** `src/components/GameHud.tsx` and `src/components/QuickLog.tsx`. The Places list is a chip under the season chip; the zoom buttons sit above the talisman.
```
┌──────────────────────────────────────────────────────────────┐
│ (avatar) alice · Foundation (筑基)       💎 185  ✨ 155  📜 30 │
│          Azure Cloud Sect (青云宗)          [☀ Minor Snow 小雪] │
│                                                              │
│                    … explorable map …                        │
│                                                              │
│ (fox) “Water's waiting at the                [Places 地点]   │
│        Jade Well!”                            (符 Quick Log) │
└──────────────────────────────────────────────────────────────┘
```
- **Quick Log talisman (符):** opens a bottom sheet with all six habits as compact rows (the same quick buttons as now), so logging takes two taps from anywhere.
- **Fox bubble:** a short contextual line, such as a gentle reminder of one unlogged habit, a celebration, or “rewards ready at the Mine”. Tapping the fox opens the Fox Den.
- **Badges on places:** 🔴 a number = rewards to claim, ⬆ = can upgrade now, a faint ✦ = a habit place not yet logged today (never red, never alarming).

### 3.3 Places on the map

> **Built (V4).** The exact positions now live in `src/components/map/layout.ts` (the single source of truth); the table below is the original plan. The island's look follows the owner's reference style (cozy cartoon floating island) and is shown in [`map-layout-reference.png`](map-layout-reference.png).

| # | Place | Approx. position (world x, y) | Opens | Notes |
|---|---|---|---|---|
| 1 | **Sect Hall (宗门大殿)** | 1536, 620 | Sect overview: sect name and rank, all building levels, realm progress, **Sect Chronicle**, profile and settings | Upgradable Lv1–4; sets the sect rank and the map unlocks |
| 2 | **Training Grounds (修炼场)**, hub | 1536, 1080 | All six habits on one board, today's points, the **seal journal**, personal goals | Central plaza; the tutorial starts here |
| 3 | **Spirit Stone Mine (灵石矿)** | 880, 960 | Claim and upgrade; storage shown as a pile of crystals | Upgradable; a mine cart rolls on claim |
| 4 | **Qi Gathering Array (聚灵阵)** | 2190, 960 | Claim and upgrade | Upgradable; rune rings spin faster at higher levels |
| 5 | **Spirit Kitchen (灵膳房)** | 1120, 1380 | Meals: *“I ate well today”* + a note that meals are never scored by amount | Steam rises after logging |
| 6 | **Jade Spring Well (玉泉井)** | 1360, 1560 | Water: +250/+500 mL, a progress gourd that fills | Water shimmers when the goal is met |
| 7 | **Martial Plaza (演武场)** | 1900, 1420 | Exercise: +5/+10/+30 min, optional activity type | Training dummies, a flag |
| 8 | **Cloud-Viewing Terrace (观云台)** | 2620, 1400 | Outdoors and daylight: +5/+10/+15 min, a sun-safety tip | On the island's eastern edge |
| 9 | **Moonrest Pavilion (栖月阁)** | 540, 1300 | Sleep: pick last night's hours | Lanterns glow at night |
| 10 | **Scripture Pavilion (藏经阁)** | 2050, 560 | Study and reading: +15/+30 min and the **Seclusion Timer** (§5.1) | Candle-lit windows |
| 11 | **Fox Den (灵狐居)** | 1050, 600 | The fox: mood, name, tails, **wardrobe**, fortune slip, breathing exercise | The fox sleeps here at night |
| 12 | **Spirit Garden (灵植园)** | 1900, 1780 | Shop + **Arrange mode** (back to the map with the 6 slots glowing) | Moon gate entrance |
| 13 | **Sky Ferry Pier (仙舟渡)** | 2850, 1050 | Friends: search, requests, blessings, **visit a friend's sect** | A flying boat is moored here |
| 14 | **Heaven Ranking Stele (天榜碑)** | 1536, 1880 | Weekly friend leaderboard | Names glow on the stone |
| 15 | *Treasure Pavilion (珍宝阁)* | 420, 760 | **Book of Fate** achievements | Unlocks at **Hall Lv2** (clouds part) |
| 16 | *Lotus Lake (莲湖)* | 2650, 560 | Festivals and **Sect Missions** | Unlocks at **Hall Lv3** |
| 17 | *Summit Pagoda (凌霄塔)* | 1536, 240 | Panorama and **photo mode** (save a PNG of your sect) | Unlocks at **Hall Lv4** |
| — | Decoration slots 1–6 | around plazas 2, 12 and 14 | Garden items | The same 6 slots as v1, now in world coordinates |

**All six habits work from day one**, through the Training Grounds, the Quick Log and their own places. Locked areas only hold extras.

**Sect rank by Hall level** (shown on the Sect Hall and to friends): Lv1 *Humble Hermitage (草庐)* → Lv2 *Rising Sect (新兴之宗)* → Lv3 *Renowned Sect (名门)* → Lv4 *Immortal Sect (仙门)*.

### 3.4 Scene pages (what opens when you tap a place)

> **Built (V5).** `src/components/ScenePage.tsx` + the `SCENES` table in `src/components/map/places.ts`. Until a `scenes/*` painting exists, the page shows the map zoomed onto the place. Arrival uses a cloud wipe (clouds part); there is no exit animation.
```
┌──────────────────────────────────────────────┐
│ ← Return to Sect (回宗门)      💎 185 ✨ 155 📜 30 │
│                                              │
│   [ full-bleed illustrated scene background ]│
│   ┌────────────────────────────┐             │
│   │  Jade Spring Well (玉泉井)   │  (fox peeks │
│   │  Water today: 1500/2000 mL  │   from edge)│
│   │  [ +250 mL ] [ +500 mL ]    │             │
│   │  ◔ Edit today's total        │             │
│   └────────────────────────────┘             │
└──────────────────────────────────────────────┘
```
- **Transition:** the camera zooms toward the place, clouds sweep across, and the scene fades in (about 450 ms). Returning reverses it.
- The panel is a paper-scroll card (`ui/panel-scroll`). On phones it's a bottom sheet over the scene, and the scene art stays visible at the top.
- Each scene background has a **calm, low-detail center or bottom area** reserved for the panel (part of the art spec).
- URL routes: `#/` = map, `#/place/<id>` = scene. Reload, back and forward all work.

---

## 4. Game feel (“juice”)

> **Built (V6).** `src/fx/` (floats, flights, wisp queue, Web Audio), `map/Wisps.tsx`, `UpgradeReveal.tsx`, `<Drift>`. Still open: the fox walking between places.

| Moment | Feedback |
|---|---|
| Log a habit | The button presses in like a stamp; a “+20 Qi (灵气)” float; glowing **wisps fly along the path** from the habit's place to the Array or Mine; the storage badge pulses; the fox reacts |
| Claim | The building flashes; **stones burst out and fly into the HUD counter**, which rolls up; a short chime and vibration (if allowed) |
| Upgrade | Scaffolding and clouds cover the building (`buildings/construction-overlay`), a light burst, a reveal of the new level art, a bell; the camera stays on it for a moment |
| Goal met for a habit | The place gets a small permanent glow for the rest of the day (e.g. the well shimmers) |
| All six logged | Fireflies or petals across the whole map, the fox goes to sleep content, and the seal journal stamps 圆满 |
| Ambient | Cranes fly overhead now and then; the fox walks between places; mist drifts; the sky follows the time of day; seasonal skin from the solar term (snow on roofs in winter, lotus in summer, maple in autumn, peach in spring) |
| Sound (opt-in) | Synthesized in the browser (Web Audio): guqin-like plucks for buttons, a wind chime for claims, a temple bell for the Dawn Bell and upgrades. No audio files |

Every animation has a reduced-motion version (fade instead of fly) and never blocks input.

---

## 5. New functions

### Group A — needed for the new experience (P1)
Title, prologue, founding, tutorial, Dawn Bell, explorable map, HUD with Quick Log, scene pages, transitions, juice, English-first labels, and the art manifest with SVG fallback.

### Group B — new gameplay (P3), all within C1–C6

**5.1 Seclusion Timer (闭关修炼), at the Scripture Pavilion**
- Choose 25 or 50 minutes (or 15 for a short session) → the screen shows a calm candle and incense animation with the remaining time.
- On completion it **logs the minutes as study** through the normal `saveDailyRecord` (same caps; it's a helper, not a bonus).
- Survives a refresh (start time stored). Stopping early offers *“Log the 18 minutes you studied?”* (only if ≥ 5).
- Optional “Do not disturb” look: the rest of the UI dims.

**5.2 Book of Fate (仙缘录): achievements, at the Treasure Pavilion**
Collectible seals, each with a small painted badge. They're cosmetic and unlock a title you can show to friends. Examples (16):

| Seal | Condition |
|---|---|
| First Step (初入仙途) | Log your first habit |
| Stone Gatherer (聚石) | Claim from the Mine for the first time |
| Builder (筑基) | First upgrade |
| Full Day (圆满一日) | Log all six habits in one day |
| Seven Seals (七印) | Earn a seal on all 7 days of one week |
| Bookworm (书虫) | Study on 10 different days |
| Sunseeker (逐光) | Log outdoors on 10 different days |
| Well Rested (安眠) | Log sleep on 14 different days |
| Hydrated Immortal (饮泉) | Meet your water goal on 10 days |
| Gardener (园丁) | Place 6 decorations |
| Collector (藏家) | Own all garden items |
| Kind Heart (善缘) | Send 10 blessings |
| Fellow Travelers (同道) | Have 3 friends |
| Golden Core (金丹) | Reach the Golden Core realm |
| Immortal Sect (仙门) | Hall Lv4 |
| Deep Focus (入定) | Finish 10 Seclusion sessions |

All of these count **days or actions, never bigger amounts** (C5).

**5.3 Sect Missions (宗门任务), at Lotus Lake (or on the Sect Hall board before it unlocks)**
- **Three gentle missions per week**, picked from a pool, e.g. *Read on 3 different days*, *Step outside on 2 days*, *Visit the Fox Den*, *Send a blessing*, *Place a decoration*, *Log water on 4 days*.
- Each pays **+10 Scholar's Heart**, capped at **+30 per week**. Missions are opt-in and simply roll over on Monday, with no penalty.

**5.4 Fox growth**
- A **name** (from Founding) used in every line: *“Mochi is proud of you!”*
- **Tails by realm** (already built, 1–5); a short tail-growing ceremony when the realm rises.
- A **wardrobe** bought with Scholar's Heart: *Red Scarf (红围巾) 40*, *Paper Lantern (纸灯笼) 60*, *Straw Hat (斗笠) 80*. Purely cosmetic; friends see it when they visit.
- **Affection:** petting the fox in the Den makes hearts float. It's tracked only as a cute counter, never needed for anything.

**5.5 Festivals (节庆)**
In the festival week, a free one-time decoration appears at Lotus Lake (or as a gift pop-up), and the map gets a light seasonal touch.

| Festival | 2026 | 2027 | 2028 | Gift |
|---|---|---|---|---|
| Spring Festival (春节) | Feb 17 | Feb 6 | Jan 26 | Red lantern pair (红灯笼) |
| Qingming (清明) | Apr 5 | Apr 5 | Apr 4 | Willow tree (柳) |
| Dragon Boat (端午) | Jun 19 | Jun 9 | May 28 | Small dragon boat on the lake |
| Mid-Autumn (中秋) | Sep 25 | Sep 15 | Oct 3 | Moon-viewing stand (赏月台) |
| Winter Solstice (冬至) | Dec 21 | Dec 22 | Dec 21 | Snow-plum tree (腊梅) |

(Dates come from a table in code. The lunar festivals don't follow a simple rule.)

**5.6 Sect Chronicle (宗门志), in the Sect Hall**
A vertical scroll timeline written from the existing ledger: *“Dec 1: Azure Cloud Sect was founded.” “Dec 3: The Spirit Stone Mine reached Lv2.” “Dec 9: Mochi grew a second tail.”* No raw health numbers.

**5.7 Backup & restore**
Export already exists; this adds **Import** (Sect Hall → Settings) to move a sect to another browser or phone. It validates the file, previews it, then replaces the data after confirmation.

**5.8 Friend visits**
At the Sky Ferry Pier, choose a friend → the boat flies across → you see their sect read-only (buildings, decorations, fox outfit, sect rank). You can leave a **paper-crane blessing** that flies to their Fox Den.

### Group C — polish (P4)
PWA install (home-screen icon, offline), a sound pack (more synthesized tones), text size and high-contrast options, photo mode at the Summit Pagoda (save a PNG of your sect with a seal stamp), and a language-order toggle.

---

## 6. Data and rule changes (for the implementer)

The game economy in `src/game/rules.ts` stays the same. The additions are:

```ts
// rules.ts additions (with tests)
WELCOME_GIFT_WEN = 30                       // once per account, end of tutorial
MISSION_REWARD_WEN = 10; MISSION_WEEKLY_CAP = 30
WARDROBE = [{ id: "scarf", cost: 40 }, { id: "lantern", cost: 60 }, { id: "straw_hat", cost: 80 }]
SECT_RANKS = ["hermitage", "rising", "renowned", "immortal"]   // by hall level
MAP_UNLOCKS = { treasure: 2, lotus: 3, summit: 4 }             // hall level
FOCUS_DURATIONS = [15, 25, 50]; FOCUS_MIN_PARTIAL = 5
ACHIEVEMENTS = [...]   // id + pure predicate over (records, scores, buildings, counters)
FESTIVALS = [...]      // id + date windows per year + gift decoration id
```

LocalBackend DB **v1 → v2 migration** (keep all existing data; new fields get defaults):

| New field | Purpose |
|---|---|
| `user.sectName`, `user.foxName` | Founding |
| `user.onboarding = { prologueSeen, founded, tutorialStep, welcomeGiftClaimed }` | First-run flow |
| `user.lastDawnBell` (date) | Show the Dawn Bell once per day |
| `user.settings = { sound, reducedMotion, textSize, labelOrder }` | Preferences |
| `user.focus = { startedAt, minutes } \| null` | Seclusion Timer survives a refresh |
| `achievements[userId] = { [id]: date }` | Book of Fate |
| `missions[userId][weekStart] = { picks, progress, claimed }` | Sect Missions |
| `wardrobe[userId] = { owned: [], equipped: id \| null }` | Fox outfits |
| `festivalGifts[userId] = [festivalId-year]` | One gift per festival per year |
| `counters[userId] = { blessingsSent, focusSessions, petCount }` | Achievement conditions |

New backend operations (in the `Backend` interface, each with tests): `completeFounding`, `advanceTutorial`, `claimWelcomeGift`, `ringDawnBell`, `startFocus` / `finishFocus` / `cancelFocus`, `listAchievements`, `getMissions` / `claimMission`, `buyWardrobe` / `equipWardrobe`, `claimFestivalGift`, `getChronicle`, `importBackup`, `updateSettings`.

---

## 7. Screens to build (P1 checklist)

| Screen / component | Acceptance |
|---|---|
| `TitleScreen` | Key art (SVG placeholder until the art exists), Begin, sound toggle; 1 tap to continue |
| `Prologue` | 3 panels, tap to advance, Skip; shown once |
| `Founding` | 4 steps; creates the account, sect, fox and first goals (effective today) |
| `Tutorial` overlay | Spotlight + fox pointer; completes the log → claim → upgrade → gift loop; skippable |
| `DawnBell` | Once per local day; solar term, fortune, yesterday's seal; no streaks |
| `WorldMap` | Pan, zoom, inertia; 14 places + 3 locked; badges; **Places** list; camera memory |
| `Hud` + `QuickLogSheet` | Resources, realm, fox bubble; all six habits in two taps |
| `ScenePage` frame + 14 place panels | Background art, panel, Return; routes `#/place/<id>` |
| `Juice` layer | Reward flights, claim burst, upgrade reveal; reduced-motion fallbacks |
| `L` label component | English (中文) everywhere; Chinese styled lighter |
| Art pipeline (**done, V2**) | `src/art/catalog.json` + `src/art/index.tsx`: an image is used automatically when `src/assets/art/<key>.webp` exists, otherwise the existing SVG; `npm run art:optimize` / `art:check`; Art Gallery page at `#/art` |

The v1 pages are reused inside the scene panels (Practice → Training Grounds plus the six habit places; Garden; Friends → Sky Ferry Pier plus the Ranking Stele; Pet → Fox Den). No game logic is rewritten.

---

## 8. Ideas for later (parked)
- **Fox errands:** the fox brings back a small cosmetic trinket the morning after an all-six day.
- **Seasonal events with a story:** a short three-day storyline at each festival, told through fox dialogue.
- **Lantern of intentions (心灯):** write one private sentence for the week; it floats up from Lotus Lake. Private journaling, never shared.
- **Shared friend garden:** friends' blessings plant a shared “friendship tree” in both sects.
- **Weather moods:** rain on the map on rainy-season solar terms, with a cozy indoor tip.
- **Language toggle:** 中文优先 mode.

---

## 9. Delivery plan (Claude ⇄ Codex)

| Phase | Owner | Content | Done when |
|---|---|---|---|
| **P1 Structure** | Claude | §7 checklist using the **current SVG art as placeholders**; the art manifest; an `npm run art:optimize` script (local `sharp`, converts PNG → WebP, optional chroma-key) | The whole flow is playable on phone and desktop, all v1 tests pass, and new flow tests are added |
| **P2 Art** | Codex | Generate every asset in [`art-guide.md`](art-guide.md), run `npm run art:optimize` (writes `src/assets/art/…`), tick the checklist | Every checklist box is ticked and the art budget is ≤ 12 MB |
| **P3 Functions** | Split (claim on the HANDOFF task board) | Group B (5.1–5.8) | Each has tests + UI |
| **P4 Polish** | Either | Group C, performance pass, accessibility pass | Lighthouse performance ≥ 85 on mobile; keyboard and screen-reader paths work |

P1 and P2 can run **at the same time**: Claude builds with placeholders while Codex makes art, and each image appears in the game as soon as its WebP file is added.
