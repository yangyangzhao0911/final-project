# CLAUDE.md (read automatically by Claude Code)

Read **[HANDOFF.md](HANDOFF.md)** first. It is the single source of truth for architecture, rules, the task board and the collaboration protocol with Codex.

Key rules:

- **No external APIs, backends, paid services, API keys, CDNs or web fonts.** Everything runs in the browser; data goes through `src/api/backend.ts` → `LocalBackend`.
- Game numbers and formulas only in `src/game/rules.ts`, with tests.
- All UI text is bilingual `{ zh, en }` (Chinese first).
- Before pushing: `npm test && npm run build`.
- Work on a branch `claude/<task>`, claim the task in HANDOFF §8, and add a dated entry to HANDOFF §11 (Status log) when done.
