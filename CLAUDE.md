@AGENTS.md

# Gadfly — AI Diagnostic Study Tool

## Project Overview

Voice-based AI study assistant that conducts Socratic dialogues with students, probes their understanding of course material, and generates Gap Maps showing knowledge gaps with per-claim detail and targeted review recommendations.

**Course:** LAS 211H | **Team:** Kevin Aoun, Cynthia Aoun, Thea Baz

## Tech Stack

- **Framework:** Next.js (App Router, TypeScript, Tailwind CSS v4)
- **UI Components:** shadcn/ui (base-ui, NOT radix) + ElevenLabs UI (https://ui.elevenlabs.io/)
- **TTS:** ElevenLabs (eleven_flash_v2_5, voice hA4zGnmTwX2NQiTRMt7o)
- **STT:** Deepgram (nova-2, WebSocket)
- **Agent:** LangGraph ReAct agent via `createReactAgent` with MemorySaver
- **LLM Provider:** OpenRouter (OpenAI-compatible API via @langchain/openai)
- **Grading LLM:** google/gemini-2.5-flash-lite (cheap/fast, configurable via GRADER_MODEL)
- **DB:** SQLite (better-sqlite3 + Drizzle ORM, WAL mode)
- **Tracing:** LangSmith (opt-in via env vars)

## Architecture

### Pages
- `/` — Setup (topic, file upload, soul picker, hyperparameters)
- `/session` — Voice session (Orb, transcript, mic selector, timer)
- `/results/[id]` — Gap Map (per-claim results, grader reasoning, recommendations, transcript with system events)
- `/dashboard` — Session history with rename/delete, progress stats

### Key Directories
- `src/components/ui/` — shadcn + ElevenLabs UI primitives (do NOT edit directly)
- `src/components/setup/` — Setup page (soul-picker, file-upload, hyperparam-controls)
- `src/components/session/` — Voice session (voice-orb, transcript)
- `src/components/results/` — Gap Map (concept-card, chapter-section, transcript-view)
- `src/components/dashboard/` — Session list, progress chart
- `src/lib/session/` — Agent state, tools, grader, transcript events
- `src/lib/skills/` — All prompts as .md files (personas, grading, rubric, session rules)
- `src/lib/rubric/` — Rubric generation + types
- `src/lib/ingest/` — File parsing (officeparser)
- `src/lib/db/` — Schema, queries, connection

## Key Files to Modify

### Prompts (tune behavior without code changes)
| File | Purpose |
|------|---------|
| `src/lib/skills/personas/soul.md` | Default Gadfly personality (Socratic) |
| `src/lib/skills/session/probing-rules.md` | When to hint, grade, explain answers, transition topics |
| `src/lib/skills/grading/grader-v4.md` | Boolean claims grading prompt (production) |
| `src/lib/skills/rubric/rubric-tier2.md` | Rubric generation from uploaded material |
| `src/lib/skills/rubric/rubric-tier3.md` | Rubric generation from topic name only |
| `src/components/setup/soul-picker.tsx` | All 5 personality presets + CORE_RULES |

### Agent & Orchestration
| File | Purpose |
|------|---------|
| `src/app/api/chat/route.ts` | ReAct agent loop, system prompt assembly, message trimming |
| `src/lib/session/tools.ts` | `give_hint` + `grade_checklist` tool definitions |
| `src/lib/session/grader.ts` | Shared grading function (LLM call + score computation) |
| `src/lib/session/state.ts` | In-memory session state, batch loading, scratchpad |

### Data & Results
| File | Purpose |
|------|---------|
| `src/lib/db/schema.ts` | SQLite schema (sessions, checklists, transcripts, souls) |
| `src/lib/db/queries.ts` | getSessionDetail, getAllSessions, mapChecklist |
| `src/lib/rubric/generate.ts` | 3-tier rubric generation with Bloom's taxonomy |
| `src/app/api/session/start/route.ts` | Session init: parse files → generate rubric → persist |

### Evaluation
| File | Purpose |
|------|---------|
| `evals/eval-grader.ts` | Score-based (v1-v3) and subclaims (v4) grading evals |
| `evals/eval-consistency.ts` | Multi-run consistency testing |
| `evals/eval-rubric.ts` | Rubric generation quality (precision/recall) |
| `evals/fixtures/ground-truth.ts` | 20 items, 3 synthetic students, hand-labeled claims |
| `docs/eval-changelog.md` | Full prompt evolution, results, and production decision |

## Conventions

- shadcn/ui uses base-ui (NOT radix): `render` prop instead of `asChild`, `defaultValue={[val]}` for Accordion
- `cn()` from `@/lib/utils` for conditional class names
- Dark mode via `next-themes` with `class` strategy
- All prompts as .md in `src/lib/skills/`, loaded via `loadSkill("path/name")`
- Package manager: npm (pnpm not installed)

## Development

```bash
npm run dev          # Start dev server (Turbopack)
npm run build        # Production build
npm run lint         # ESLint
npm run eval:grader  # Run grading accuracy eval
npm run eval:consistency  # Run consistency eval
npm run eval:rubric  # Run rubric generation eval
```

## Voice Pipeline

```
Mic → Deepgram WebSocket (STT, nova-2, 2000ms utterance_end) → transcript text
  → /api/chat (ReAct agent + OpenRouter) → LLM response text
  → /api/tts (ElevenLabs, flash_v2_5, 1.12x speed, stability 0.4) → audio playback
```
- Interruption: Deepgram VAD detects speech during TTS → TTS stops immediately
- Full transcript persisted to SQLite on each turn (student, AI, and system events)

## LLM Architecture

### ReAct Agent
- `createReactAgent` from `@langchain/langgraph/prebuilt` with MemorySaver checkpointer
- Dynamic system prompt rebuilt each turn: soul prompt + student context + active checklist item + probing rules + scratchpad summaries
- 15-message sliding window (trimMessages), full history in checkpointer
- Model configurable via `LLM_MODEL` env var, default: `anthropic/claude-sonnet-4`

### Agent Tools
- **`give_hint`** — Track-only tool. Called each time agent provides a hint. Decrements hint counter, returns remaining. When exhausted, agent must explain and move on.
- **`grade_checklist`** — Decision-point tool. Agent supplies full conversation history for the topic (not fetched from DB). Calls grader LLM → scores per-claim → writes to DB → advances to next item → returns results + next topic.

## Soul System (Personality)

- 5 presets: Socratic (default), Jarvis, Sergeant, Study Buddy, House
- Each has hint count (1-5) and distinct style (questioning approach, tone, encouragement level)
- CORE_RULES block shared across all: one question at a time, 1-2 sentences max, give answer when asked, explain what was missed after grading
- Study Buddy specifically has positive acknowledgement style (encouragement, celebration)
- Custom personality option with configurable hint count and full prompt editor
- Opening: when checklist is loaded, agent introduces topic in character then starts first question (never "What should we explore?")

## Evaluation Architecture

### Rubric Generation (3-tier)
1. **Tier 1:** Instructor rubric uploaded → LLM parses into checklist items
2. **Tier 2:** Material uploaded → LLM extracts concepts + Bloom's taxonomy → checklist
3. **Tier 3:** Topic name only → LLM generates Bloom's scaffold
- Each item: `{ id, concept, claim, claims: string[], bloomLevel, source }`
- `claims`: 3-5 boolean sub-claims per item, each a single factual assertion

### Boolean Claims Grading
- Agent decides when to grade (mastered / gave_up / hints_exhausted)
- Agent passes full topic conversation to `grade_checklist` tool
- Grader LLM (gemini-2.5-flash-lite) checks each sub-claim as met/unmet
- Score: ≥85% met → strong, ≥50% → partial, <50% → weak
- Evaluates ENTIRE conversation — credits claims demonstrated before gave_up
- Results stored in DB: per-claim booleans + grader reasoning

### Mastery Categories (5 levels)
- **Strong** (status=1): ≥85% claims met
- **In Progress** (status=0.5): ≥50% claims met
- **Weak** (status=0): <50% claims met
- **Needs Review** (needsReview=true): Student gave up — review recommended
- **Ungraded** (status=-1): Not reached during session

### Eval Results (documented in docs/eval-changelog.md)
- **Grading prompt evolution:** v0→v1→v2→v3→v4, each tested against 60 evaluations (3 students × 20 items)
- **Production choice:** v4 (boolean sub-claims) + gemini-2.5-flash-lite → 90.3% per-claim accuracy, 95% consistency
- **Key finding:** v4 subclaims outperforms all score-based prompts; v3 few-shot paradoxically worse than v2
- **Model comparison:** gemini-2.5-flash-lite (90.3%) > mercury-2 (87.7%) for grading

## Design Decisions

### Architecture
- **ReAct agent with explicit tools** instead of single-node LLM wrapper — makes hint/grade decisions visible in code, enables tool-level logging
- **Agent supplies conversation history** to grader instead of DB fetch — agent knows exact topic boundaries, no context window issues
- **Boolean claims** instead of subjective scoring — atomic fact-checking is more reliable than asking LLM to make aggregate judgments (90.3% vs 83.3%)
- **In-memory state + SQLite** — fast reads for active sessions, durable storage for results
- **Batch loading (5 items)** — prevents overwhelming LLM context with full 50-item checklist
- **Scratchpad summaries** — compact memory of previous items without replaying full transcript

### Prompting
- **Prompts as .md files** — version-controllable, grep-able, no code changes for prompt tuning
- **CORE_RULES shared across personalities** — consistent behavior regardless of soul
- **Probing rules separate from soul** — questioning strategy independent of personality
- **"Explain what was missed" after grading** — agent tells student what they got right/wrong before transitioning (teaching moment, not just scoring)
- **"Vary your questions"** rule — prevents agent from asking same question rephrased multiple times
- **Opening introduces topic in character** — never generic "what should we explore?" when checklist exists

### Grading
- **Grader uses cheap model** (gemini-2.5-flash-lite) — grading doesn't need reasoning power, just claim-checking
- **Full conversation credited** — gave_up doesn't zero out claims demonstrated earlier
- **needsReview flag** — distinguishes "student was wrong" from "student gave up" in results

### Voice Pipeline
- **Deepgram (nova-2)** for STT — low-latency WebSocket streaming, 2000ms utterance_end for natural turn-taking. WER eval pending (plan: labeled transcript dataset → compare against Deepgram output)
- **ElevenLabs (eleven_flash_v2_5)** for TTS — flash model prioritizes latency, configurable speed/stability. MOS eval pending (plan: listener panel rates naturalness on 1-5 scale)
- **Interruption via Deepgram VAD** — speech detected during TTS playback → immediate stop. No echo cancellation needed since VAD handles it

### UI/UX
- **Gap Map shows per-claim results** — student sees exactly which sub-claims they met/missed (not just a mastery badge)
- **Ungraded items show raw claims** — student knows what they need to study even if not assessed
- **Transcript with system events** — hints, grading results, topic transitions shown inline with toggle
- **Fullscreen transcript** — maximize button for detailed review
- **Dashboard rename/delete** — session management without DB access

## Session Data Flow

```
Setup → /api/session/start (parse files, generate rubric, persist to SQLite)
  → /session (voice loop):
      Student speaks → Deepgram STT → /api/chat (ReAct agent)
        Agent thinks → calls give_hint or grade_checklist tools
        → responds with question / hint / grading feedback
      → /api/tts (ElevenLabs) → audio playback
  → /api/session/end (mark ungraded items as weak)
  → /results/[id] (Gap Map, transcript with events, recommendations)
```

## Report Reference

- Project proposal: `docs/Las211_project_proposal_final.docx`
- Report guidelines: `docs/final-report-guidelines.md`
- Eval changelog (prompt evolution + results): `docs/eval-changelog.md`
- Ground truth dataset: `evals/fixtures/ground-truth.ts`
