---
name: teaguard-video-director
description: Content-driven video storyboard & Remotion editing skill for TeaGuard tutorials (EP 00 – EP 05). Combines Mo.D's 5-dimension empirical editing parameters (Editing Style, Pacing, Fonts/Colors, Zooms, SFX + Grill-Me pre-edit questions + Dated Learned Rules) with Gucha's single-style lock and 2-level Content-to-Stage judgment.
---

# TeaGuard Video Director Skill

Before writing or editing any video timeline in `video-studio/`, read `video-studio/VIDEO-DESIGN-SYSTEM.md` (v2.6) and enforce **both** engines below:

## Engine A · What Stage to Show (2-Level Content-Driven Judgment)
1. **Episode Archetype Lock (Pick Only 2–3 Primary Stages, Suspend the Rest)**:
   - **Overview / Product Tour (`EP 00`)**: `MobileSimulatorStage` + `UiSpotlightMask` + `IdeZoomStage` / `GuardrailSplitStage` / `ReuseShowcaseStage` / `TerminalCliStage` / `PerspectiveFlowCanvas` (strictly zero unrelated opening B-roll).
   - **Visual Design & UI Rules (`EP 02`, `EP 03`)**: `MobileSimulatorStage` (`interactive` or `compare` A/B mode) + `UiSpotlightMask` + `IdeZoomStage`. Suspend terminal animations and 4-column TOC grids.
   - **Engineering, Guardrails & Deployment (`EP 01`, `EP 04`, `EP 05`)**: `TerminalCliStage` + `IdeZoomStage` + live verification capture. Suspend opening B-roll, 2D flow diagrams, and 4-column TOC grids.
2. **Segment Content-to-Stage Routing**:
   - CLI / Offline Eval / Git / Deploy → `TerminalCliStage`
   - App User Flow / Scroll / Tap / A-B UI Compare → `MobileSimulatorStage`
   - 1–2 local details on a dense static screen → `UiSpotlightMask`
   - Source code or Markdown rules → `IdeZoomStage`
   - External web tool live workflow (Stitch, Vercel) → Clean native screen capture (`>= 65%` practical visuals across the episode)
   - Safety guardrails / deterministic rules (real consequence × source code) → `GuardrailSplitStage` (Obsidian dual-card: mobile red-shield intercept × highlighted code + red console log; replace plain text quotes)
   - Cross-domain reuse / skin-swapped multi-app showcase → `ReuseShowcaseStage` (two complete `9:19.5` high-fidelity mobile mockups entering on spoken keywords)
   - Abstract takeaway / structure → `SingleFocusQuote` (1 thesis) | `ProgressiveSpotlightList` (3–4 points) | `PerspectiveFlowCanvas` (cross-file pipeline) | `ChapterDirectoryGrid` (long-video TOC)

## Engine B · How to Edit It (Mo.D 5-Dimension Empirical Parameters)
Once a stage is chosen, apply the measured 5-dimension craft from Gary Chen, PAPAYA, and Mark Tech Workshop (adapted to TeaGuard's brand palette):
1. **Editing Style**: Calm continuous stage (`>= 65%` practical screens), 2D minimalist tech-studio aesthetic (Studio White × Deep Obsidian alternating contrast, zero pure `#000000`, zero glassmorphism / 3D tilt).
2. **Pacing**:
   - **Mark & Gary Crisp Tech Cadence**: Start speaking at `0.15s` directly with product proof (no sluggish silent logo intros or unrelated nature B-roll); speak at **`240–260 chars/min`** with tight **`0.20s – 0.28s`** intra-stage pauses (`0.40s` at stage switches) and snappy **`340–360ms`** `EXPO_OUT` transitions.
   - **Atomic-Beat Audio-Visual Lock**: Break narration into **3–6s atomic beat WAVs** (`b01`, `b02`...) so every spoken clause triggers its exact matching visual card, spotlight jump, directory column, terminal line, or code box on the exact frame. Never lump multiple visual cues inside one 20s audio file.
   - **Plain Human Mandarin (Zero AI Slop Copy)**: Strictly ban AI/marketing clichés (e.g., 扎心, 保姆级, 环环相扣, 秘诀藏在, 赋能, 惊艳). Write crisp, direct developer speech matching Mark Tech Workshop and Gary Chen.
   - **Dry Voice + Crisp SFX for Tech Walkthroughs**: Skip sleepy background music during technical walkthroughs; rely on crystal-clear dry voice + frame-synced `pop_crisp` / `focus_tick` / `whoosh_air`.
   - **Anti-Fatigue Visual Variety (`visualVarietyMaxHoldSec: 6.0s`)**: Keep knowledge density high without holding a single layout for 15–20s; rotate 1–2 distinct visual views every 4–6s in dense explanations (e.g., checklist item → code/rule close-up → device comparison) to give viewers a 0.5–1s cognitive breather.
   - **Product-Native Canvas Breathers (`brollBreatherSec: [1.5, 2.5]`)**: Never insert unrelated scenic/desk video B-roll; use only product-native canvas breathers (e.g., Stitch 8-screen horizontal pan) capped at **1.5–2.5s** before cutting straight back to core UI, code, or thesis points.
   - **Content-Matched Beat Length & Visual Outro Continuity**: Size every beat strictly to its spoken content (3–4s when crisp, never padded to 6–7s with filler); skip jarring scenic video cutaways in tight technical walkthroughs, and keep the outro canvas color-coherent with the preceding dark obsidian grid (avoid abrupt full-screen green flashes).
   - **Verbatim Subtitles & `cueNote` Syllable Locking**: `subtitleChunks` must match spoken `text` verbatim (zero paraphrasing, `8–16` chars per line); annotate every mid-beat action with `cueNote` and bind via `cueFrame(beat, keyword)`. Reuse existing WAVs when spoken `text` is unchanged.
   - **Post-Interaction Static Hold (`0.75–0.85s / ~24 frames`)**: Delay final tap/action to the end of the spoken keyword, then hold completely static for `0.75–0.85s` (`pauseAfterSec: 0.80`) before cutting to the next screen — never cut mid-sentence.
   - **Actionable Proof Cards & High-Fidelity `9:19.5` Mockups**: Pop a lower-center `JetBrains Mono` share-link card (`bottom >= 132px`, clear of subtitles) with `Copy / Duplicate` highlight whenever mentioning public links/remixable assets; render reusable app mockups inside full `9:19.5` phones (status bar, brand workbench card, 1 solid CTA, bottom nav, home indicator) with staggered speech-synced entrances.
3. **Fonts & Colors**:
   - High-contrast Tech Studio 3-tone alternating backgrounds (do NOT lock the video to TeaGuard's pale sage/beige UI palette, which causes viewer fatigue): `#F8FAFC` / `#F1F5F9` Studio White (bright opener, mobile simulator, light IDE), `#12161E` Deep Obsidian (CLI terminal, high-contrast thesis pivots, architecture focus — crisp alternating contrast, never flat pure `#000000`), and `#1E4629` TeaGuard accent used sparingly (`10–15%`) for brand/CTA moments. Highlight **at most 1 short keyword** per headline — never paint an entire sentence in accent color; semantic `#D97706` (spotlight frame only) & `#DC2626` (guardrail block / red code line only).
   - `LXGW WenKai` (`52–64px`) headlines, sans-serif (`22–28px`, dim completed items to `0.35`), `JetBrains Mono` (`22–24px` high-legibility light code/terminal), single-line bottom caption pill (`36px`, `8–16` chars, `>= 115px` bottom safe zone).
4. **The Zooms (`EXPO_OUT` `cubic-bezier(0.16, 1, 0.3, 1)` & `CALM_SPRING` `damping: 22, stiffness: 170`)**:
   - Code / Rule key line: **`1.00x → 1.42x`** push-in (`340–360ms`), hold `2.2s – 3.8s` with `2x` cursor + `2.5px` red box, pull back (`340–360ms`), auto-hide top-left breadcrumb during close-up.
   - 2D Flow canvas: **`1.00x → 1.08x`** gentle 2D pan, zero 3D tilt.
   - Dense UI / Scrolling Simulator: Lock outer camera at **`1.00x`** (use `50%` spotlight mask or inner scroll only; never stack outer zoom on inner scroll).
5. **Sound Effects**:
   - Dry voice `-14 LUFS` (zero sleepy BGM for tech walkthroughs) + frame-synced micro-SFX (`chime_soft` `-14 dB` intro/outro CTA only; `pop_crisp` `-16 dB` card/red-box pop, 2D flow, or showcase entries; `focus_tick` `-18 dB` spotlight/tap/PASS; `whoosh_air` `-18 dB` only on `>= 1.35x` zoom or screen slide — never on static/2D entrances; `>= 1.2s` between SFX). Use `BEAT_SFX_OFFSET_MAP` to sync mid-beat `whoosh_air` / `focus_tick` directly to `cueFrame` triggers.

## Workflow Safeguards (Mo.D Loop)
1. **Grill Me, Don't Guess**: Before coding an episode timeline, check for 2–4 high-impact visual choices and ask the user via `ask_question`, then present pure-text `STORYBOARD.md` for approval.
2. **Safe-Box Check & Surgical Fixes**: Render verification stills (`0 Safe-Box Violations`); apply user's timestamped notes surgically to only the affected shots.
3. **Dated Learned Rules**: Append every new user editing correction with a `[YYYY-MM-DD]` prefix to Section 四 of `video-studio/VIDEO-DESIGN-SYSTEM.md` so the mistake is never repeated.
