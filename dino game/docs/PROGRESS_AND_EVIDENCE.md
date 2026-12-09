# Implementation Progress & Verification Evidence

> Branch: `codex/break-the-rules-ai-mvp` · Base: `codex/break-the-rules-dino-v0.1` · Date: 2026-12-08

## Milestone Status

- **M0 — Baseline Audit & Input Isolation**: Complete. Added `<input>`/`<textarea>` hotkey isolation, `jumpEdge` vs hold, `Shift` dash edge, and `SNAPSHOT_VERSION = 3`.
- **M1 — Campaign Engine & Six Stages**: Complete. Implemented deduplicated `ScoreLedger` (fixed `99,999,999` target), `L01`–`L06` stage definitions, `FREE PLAY`, and `FREE LAB` isolation.
- **M2 — Runtime Rule Registry & Abilities**: Complete. Canonical `RULE_REGISTRY` (41 rules), atomic validation (`validateAtomicChanges`), undo/reset stack, multi-jump, jetpack, dash, autopilot, shield/damage multiplier, and projectile size.
- **M3 — Server-Side AI Adapter & Native Function Calling**: Complete. `/api/margie/chat` & `/api/health` middleware (`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`), 4 native tools (`apply_game_changes`, `control_game`, `undo_game_changes`, `reset_game_rules`), rate limiting, timeout, and client-side stale `revision`/`sessionEpoch` protection.
- **M4 — Margie UI & Narrative Flow**: Complete. Full-width `L01` opening without chat, `115 px` wall reveal of Margie (`65% / 35%` split), EN/ZH toggle, rule diff chips, undo/reset buttons, optional concept cards, and localStorage persistence.
- **M5 — Automated Verification & Real-Model Evaluation**:
  - **Unit & Simulation Tests (`vitest`)**: 7 files, 29/29 tests passing (including default-failure and dual-strategy proofs for `L01`–`L06`).
  - **Production Build (`vite build`)**: Passing (`dist/` built cleanly).
  - **Playwright Chromium E2E (`npm run test:e2e`)**: Passing (`1/1` with 0 console/page errors, using deterministic mocked `/api/margie/chat` fixture and `1440×900`, `1280×720`, `1920×1080` viewports).
  - **Server Middleware Smoke Check**: `/api/health` (`200`, `aiConfigured: false`) and `/api/margie/chat` (`503 AI_UNAVAILABLE`) verified on `vite preview`.
  - **Real-Model Evaluation (Live Provider)**: **BLOCKED** — `AI_API_KEY` is not configured in this environment, so live LLM tool-calling latency, token usage, and bilingual prompt evaluation could not be executed. Fixture/mock E2E results do not substitute for live provider evaluation.

## Screenshots Verified (`1440×900`)

- `docs/screenshots/01-campaign-opening.png` — Fresh `L01` full-width opening without Margie chat.
- `docs/screenshots/02-wall-reveal.png` — `L01` `115 px` wall stop & Margie panel reveal.
- `docs/screenshots/03-first-rule-edit.png` — `jumpPower: 540 -> 800` diff chip + concept card.
- `docs/screenshots/04-l01-complete.png` — `L01` target `99,999,999` reached.
- `docs/screenshots/05-l02-ready.png` — `L02` stage isolation with `L01 ✓` and clean stage rules.
- `docs/screenshots/06-free-lab.png` — `FREE LAB` with 41 unlocked rules & `DESERT`/`MOON` toggle.

## Known Limitations

- **Real-Model Eval Blocked**: Requires setting `AI_API_KEY` on the server to run live EN/ZH natural-language evaluation against an OpenAI-compatible provider.
- Desktop-first V0.1 (`1440×900` primary, `1280×720` and `1920×1080` verified); mobile touch controls are out of scope.
- Browser E2E executed on desktop Chromium; WebKit/Firefox were not separately run.
