# 万道仙宗 · Immortal Life

A xianxia-themed (国风修仙) habit game for the web. Log six everyday habits — meals, exercise, time outdoors, sleep, water and study/reading — and they become Spirit Stones, Qi and Scholar's Heart. Explore your floating-island sect, where every function is a place: claim rewards at the Mine, upgrade the Sect Hall, plant a garden, raise your spirit companion, and compare weekly points with friends.

### ▶ Play online: **https://yangyangzhao0911.github.io/final-project/**

Open it in any phone or computer browser — nothing to install.

> **No servers, no API keys, nothing to pay for.** The whole app is static HTML/JS. Accounts and records are saved in your browser's `localStorage`.

## What you need

| Tool | Version | Check with |
|---|---|---|
| [Node.js](https://nodejs.org/) (includes `npm`) | 18 or newer (20 or 22 recommended) | `node -v` |
| Git | any | `git --version` |

That's all. No database, no accounts on any service.

## Run it

```bash
git clone https://github.com/yangyangzhao0911/final-project.git
```

```bash
cd final-project
```

```bash
npm install
```

```bash
npm run dev
```

Then open the address it prints (usually **http://localhost:5173**) in your browser. Stop the server with `Ctrl+C`.

## Other commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server with hot reload |
| `npm test` | Run the unit tests (game rules + storage/backend logic) |
| `npm run typecheck` | Type-check all TypeScript |
| `npm run build` | Type-check and build the production site into `dist/` |
| `npm run preview` | Serve the built `dist/` folder at http://localhost:4173 |
| `npm run art:optimize` | Convert new images in `art-src/` into game-ready WebP in `src/assets/art/` (see `docs/art-guide.md`) |
| `npm run art:check` | Show which catalog images exist and their total size |
| `npm run e2e` | End-to-end tests: builds the game and plays it in a real browser (desktop and phone size). The first time, run `npx playwright install chromium` |

The built `dist/` folder is plain static files that work from any static host (it uses hash URLs like `/#/place/garden`, so no server rewrites are needed).

## Try the full demo in 2 minutes

1. Tap **Begin (启程)** on the title screen, watch (or skip) the 3-panel story, and **sign up** as `alice` (any password of 6+ characters). Name your sect, **choose your companion** (turtle, fox, horse or rabbit — it grows through five forms as your realm rises) and name it, set your goals, and follow its 5-step tutorial (it ends with a 30 Scholar's Heart welcome gift) — or tap *Skip tutorial*.
2. The sect is a floating island you can **drag around and zoom** (pinch, mouse wheel or the +/− buttons). **Every place is tappable and opens its own page**; **Places (地点)** lists them all and **← Return to Sect (回宗门)** brings you back Each page has its own painted scene; tap **👁 View scene (观景)** to see the whole painting.
3. Log habits: tap the **Training Grounds (修炼场)** for all six, a habit's own place (e.g. the **Jade Spring Well (玉泉井)** for water), or the **Quick Log talisman (符)** in the bottom-right corner from anywhere. At the **Scripture Pavilion (藏经阁)** you can start a **Seclusion Timer (闭关修炼)**: study for 15, 25 or 50 minutes by candlelight and the time is logged for you.
4. Rewards from exercise and water wait at the **Spirit Stone Mine**; meals, sleep and outdoors at the **Qi Gathering Array**. Open one → **Claim** → **Upgrade**. The **Sect Hall** shows your sect's rank, every building and which clouded areas it unlocks, its **Sect Chronicle (宗门志)** (your sect's history, milestone by milestone), plus this week's three **Sect Missions (宗门任务)**: finish one for +10 Scholar's Heart (the board moves to **Lotus Lake** once its clouds part at Hall Lv.3). At Hall Lv.2 the clouds part over the **Treasure Pavilion (珍宝阁)**: its **Book of Fate (仙缘录)** collects 16 seals for things you keep doing, and you can show one as your title to friends. At Hall Lv.4 you can climb the **Summit Pagoda (凌霄塔)** for a view over your whole sect and its journey so far.
5. Open the **Spirit Garden (灵植园)**, buy Green Bamboo (20 📜), then tap a numbered spot on the map to place it.
6. **Your companion:** at the **Companion Lodge (灵宠居)** tap it to pet it, rename it, and buy clothes in its **Wardrobe (衣橱)** (scarf, paper lantern, straw hat) with Scholar's Heart; it wears them everywhere, and it grows into a new form (with a little ceremony) as your realm rises.
7. **Cheat mode:** tap **⚡ Cheat (作弊)** in the upper right to max out every building at once, set any building's level from its level path, or jump your companion to any of its five forms (and back to your real progress) — handy for demos. The Sect Hall, Mine and Array pages show each building's *Level Path* with all four looks.
8. Tap your sect name (top left on the map) for settings: turn on **Sound & vibration (声音与振动)** if you like (off by default; sounds are made in the browser), or use the **Demo tools**:
   - **Sample friend** adds a bot friend so the leaderboard has someone on it.
   - **Next day** moves the simulated clock forward, so you can test “goals start tomorrow” and daily limits.
9. For two real accounts: sign out, sign up as `bob`, search for `alice` at the **Sky Ferry Pier (仙舟渡)** and send a request; sign back in as alice and accept it. The weekly ranking is on the **Heaven Ranking Stele (天榜碑)**. Tap **⛵ Visit** to sail to a friend's sect and **send a paper crane** (once a day) — it flies to their Companion Lodge, and cranes friends send you perch beside yours. (Demo tools → *Sample friend* gives you someone to visit right away.)

## Publishing (GitHub Pages)

The site is published automatically by `.github/workflows/deploy.yml` every time something is pushed to `main` (tests and build must pass first). It takes about a minute, then the link above shows the new version.

One-time setup (only needed once):

1. **Settings → General → Danger Zone → Change visibility → Public** (GitHub Pages is free only for public repos).
2. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. **Actions → Deploy → Run workflow** (or push any commit to `main`).

## Good to know

- **A living map.** Little disciples walk the stone paths, your companion wanders by its lodge, the island floats gently, and the places have small effects (kitchen steam, a sparkling well, a swirling Qi array, glinting crystals, lake ripples, waterfall mist; lanterns at night). If your device is set to *reduce motion*, all of it stays still.
- **Data stays on this device — even on the public website.** Each visitor's browser keeps its own data; nothing is sent anywhere. Friends have to be accounts created in the same browser, and clearing site data erases everything. Tap your sect name → **Export** to download a JSON backup, and **Import backup** to restore it — that's how you move a sect to another phone or computer (sign up there first; friends stay in the old browser).
- **Not secure storage.** Passwords are salted and hashed, but anyone with access to the browser can edit `localStorage`. This is a class project, not a medical or production app.
- **Not health advice.** Goals and rewards are game settings. Rewards are capped and never encourage extremes (more water, sleep or sun beyond your goal earns nothing extra).

## Project docs

- [`HANDOFF.md`](HANDOFF.md) — architecture, game rules, how to add features, idea backlog, and the working agreement for AI coding assistants (Claude Code and Codex).
- [`docs/proposal-v2.md`](docs/proposal-v2.md) — **next version**: title screen, explorable sect map, places, new functions.
- [`docs/art-guide.md`](docs/art-guide.md) — art style guide and image prompts (for generating the game's pictures with Codex).
- [`docs/original-handoff-v1.md`](docs/original-handoff-v1.md) — the original product requirements (Chinese).

## Tech

React 18 · TypeScript · Vite · Tailwind CSS · Vitest. Painted WebP art (made with Codex, optimized locally by `npm run art:optimize`) with hand-drawn inline SVG fallbacks; no external fonts, CDNs or services.
