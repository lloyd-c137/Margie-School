# Codex execution task — BREAK THE RULES Campaign + AI MVP

Repository: https://github.com/lloyd-c137/Margie-School
Authoritative product and engineering specification: main:docs/games/BREAK_THE_RULES_CAMPAIGN_V0.1.md
Existing game: dino game/
Last verified base: codex/break-the-rules-dino-v0.1, PR #1, HEAD 82eafdb84f3fa41a8b760517b82a548491945dd5 (unmerged at design time).

## Mission
Deliver the complete six-stage playable educational Campaign and real Margie natural-language game control MVP. Same target 99,999,999 in every stage; different real scoring bottlenecks and solution mechanisms; progressive permissions; AI first appears in-world at the impossible wall, not as a chatbot on entry. The model uses only native function calls to predefined game operations, never writes/edits/executes source code. Preserve the existing runner as Free Play. Provide Free Lab to explore capabilities without claiming campaign progress.

## Before changing code
1. Fetch origin and verify main, PR #1 and any newly created AI branch. Read the authoritative spec from latest main even if it is not in the game branch. Read existing game code/docs/tests. Do not blindly use stale PR descriptions.
2. If the game is still unmerged and no compatible AI branch exists, create codex/break-the-rules-ai-mvp from latest game branch, with stacked Draft PR targeting that branch. If an existing AI implementation is compatible, reuse it or branch from it; if merged, branch from latest main. Preserve unrelated changes. Bring the specification into the work branch without destructive merge/reset.
3. Establish a concise plan and evidence ledger. Run baseline clean install, tests and build; inspect actual game. Fix only relevant baseline blockers.
4. Proceed through all milestones below, not just a plan, and push meaningful commits. Do not merge or deploy.

## Hard requirements
- Six stages, score starts 0, identical fixed goal >=99,999,999. Stage score comes only from real, deduplicated gameplay events. No model-set score/target/position/progress/win, no bonus merely for chat, no completion based on exact prompt or specific tool. No fake gameplay or hidden test shortcuts.
- L01 distance bonus beyond genuinely impassable default wall; Margie reveals at wall contact regardless of HP. L02 survival time in unavoidable damage field. L03 high coin collection. L04 projectile-confirmed kills with finite combat window. L05 real clean automatic obstacle passes with input attribution, not merely AUTO flag. L06 real gameplay points under user-configurable scoring weights. Follow exact proposed stage presets, scoring and allowed rule families in spec; tune maps/ranges if necessary with recorded actual evidence, never lower target.
- Distinct stage baselines and permissions, cumulative discovered toolkit in Free Lab; transparent reset between stages, retry preserves edits. Unlock at encounter/before solve, not after success. Accept valid alternative strategies within stage scope. No forced quiz or mandatory failure repetition. Explicit Next Level. Free Lab skip must not mark stage completion.
- Local deterministic game engine is authoritative. Native Function Calling via real server-side model; shared Rule Registry + atomic browser execution; stage permissions, revision/session epoch, validated schema, duplicate/stale/late response protection. Only apply_game_changes, control_game, undo_game_changes, reset_game_rules. No arbitrary execution/file/network tools. No AI-written code in game. No per-frame LLM.
- Real rule changes with actual before/after evidence. Questions/vague help yield hints not automatic solutions; explicit requests execute. Do not claim success before tool result. Undo rules not time/score; world/structural restart disclosed, death not silently reversed. Safe defaults and bounded simulation.
- PC-first existing Terminal Arcade identity. Full-width game opening, target visible, first encounter reveal, in-game natural-language input, later collapsible side chat. Actual active rules, stage permissions, score source, tool diff, optional contextual explanations, controls and restart. Game pauses on chat focus; no keyboard bleed. No landing page, course platform, separate Tutor, IDE, backend game compute, user accounts, mobile, multiplayer or speculative infrastructure.

## Execution milestones
M0 — Baseline audit: actual source, run/tests/build. Fix gate/contact semantics, source rules, snapshots, scoring, speed caps, input focus and unsafe user string rendering only as needed; preserve existing game.
M1 — Campaign: declarative six stage definitions, stage lifecycle and score ledger, fixed goal, event sources, deterministic layouts, permission/unlock state, finite end/failure and retries, no duplication. Prove baseline impossible and valid strategies reach exact shared threshold using actual simulation.
M2 — Runtime rules/capabilities: shared typed registry, stage policies, transaction apply, state reconciliation, snapshot, undo/reset and bounded persistence. Implement multi-jump, jetpack/fuel, dash, magnet, deterministic autopilot, damage/health/physics, combat and scoring modifications per spec; existing systems reused. Composition, input edges vs held keys, cooldown and resource bounds. Fix regressions.
M3 — Real AI: minimal provider adapter, native tool schemas, server-side key/env setup (AI_BASE_URL, AI_API_KEY, AI_MODEL), validated context, one transaction/turn, real result feedback, error/cancel/retry, security and quotas. No hardcoded production prompt matcher. Tests may use labeled mocks; if API key unavailable mark real model evidence BLOCKED, never fabricate. No automatic public deployment.
M4 — Complete player experience: Margie reveal, initial no-chat UI, stage notices, chat panel, actual diffs, active mods, short optional concept cards after action, end recap, replay, local progress/versioning, Free Play/Free Lab. Verify desktop viewports and actual visual quality. No unsolicited model calls, only on user message. EN/ZH core copy, response in player language.
M5 — Verify end-to-end, balance and independently review. Fix discovered defects. Do not stop after screenshots or mocks.

## Acceptance
Follow all six acceptance groups in specification section 7. In particular:
- Prove each default-stage bottleneck with bounds AND real simulator tests. At least two different legal configs with actual gameplay traces for L01–04 and L06; L05 successful tuned auto trace and poor-settings failure; no direct state injection/teleport/setScore. Record score events, seed/input trace, result, duration and exact config. Test target saturation, threshold event exactly once and explicit stage advancement.
- Verify all locked rules and mixed transactions rejected atomically; revision/session boundaries, retries/undo/reset, prior-stage isolation, corruption, errors/cancel, no source execution, no false model claims, no score farming by duplicate events.
- Real-model bilingual/multi-turn eval >=3 repetitions of supported core intents; report actual task/tool/argument/behavior correctness, locked/invalid rejection, P50/P95, tokens/cost. Targets: >=95% supported tasks; all defined invalid/locked tests rejected; P50 <=3s and local apply <=50ms aspirational. No unmeasured PASS.
- Playwright: fresh opening, wall discovery, real rule edits, six-stage campaign with provider fixtures and actual gameplay, real-provider smoke L01/L06 plus multi-turn, pause/focus, errors, undo/reset, persistence, Free Play/Free Lab, all desktop sizes. Save actual screenshots and playthrough evidence. Run Chromium and another engine where available, document unavailable tests. Clean install, unit/integration, E2E, build, production preview/API smoke. Record commands, numbers, exact HEAD.
- Playtest meaningful time-to-discovery and time-to-target, adjust stage geometry/timing and score opportunities if needed; no mandatory tedious grind. Record tuning and limitations. Do not claim educational mastery from game wins.

## Engineering constraints
Simple implementation in existing JavaScript/Vite/Canvas project. One simulation/registry, six stage configurations, minimal server. Do not build a generic engine or agent framework, unnecessary DB, microservices, separate teaching system. Preserve original standalone game. Keep changes readable. Test meaningful behavior, not trivial getters. If practical decisions differ from spec, document why; do not change hard requirements. Never expose keys or interpolate untrusted HTML. No unrelated changes.

## GitHub deliverables
Implementation commits pushed to chosen branch; open/update Draft PR against correct base. Include actual latest HEAD description (not stale modes), README/run & environment commands, architecture, rules and stage guide, progress/verification ledger, eval results, browser artifacts and explicit blockers. Link canonical spec. Preserve original PR without merging or deploying.

READY FOR REVIEW only if all required game behavior, native real model tool calls, full campaign, validation, actual tests and evidence pass. PARTIAL/BLOCKED if any mandatory evidence unavailable; separate local implementation ready from real-provider or deployment readiness. No fabricated PASS.

Start now. Continue M0 through M5 until complete or a genuine blocker prevents further progress.