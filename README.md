# Gadfly — AI Diagnostic Study Tool

A voice-based AI study assistant that conducts Socratic dialogues with students, probes understanding of course material through boolean claims, and generates Gap Maps showing knowledge gaps with targeted review recommendations.

**Course:** LAS 211H &middot; **Team:** Kevin Aoun, Cynthia Aoun, Thea Baz

## How It Works

1. **Setup** — Student enters a topic, optionally uploads course material (.docx, .pptx, .pdf) and/or an instructor rubric
2. **Rubric Generation** — LLM generates a checklist of concepts to probe, each with 3–5 boolean sub-claims, aligned to Bloom's taxonomy
3. **Voice Session** — Student converses with an AI tutor via voice; the tutor asks Socratic questions, gives hints, and grades understanding in real-time
4. **Gap Map** — After the session, a detailed report shows per-concept mastery, graded claims, and review recommendations linked to source files

## Architecture

```mermaid
flowchart TD
    A[Student speaks] --> B[Deepgram STT]
    B --> C["/api/chat"]
    C --> D[ReAct Agent]
    D --> E{Decision}
    E -->|Student struggling| F[give_hint tool]
    E -->|Student mastered / gave up / hints exhausted| G[grade_checklist tool]
    E -->|Continue probing| H[Respond to student]
    F --> H
    G --> I[Grader LLM checks boolean claims]
    I --> J[Write score to DB + advance to next item]
    J --> H
    H --> K[ElevenLabs TTS]
    K --> A
```

### Voice Pipeline

```text
Mic --> MediaRecorder (250ms chunks) --> Deepgram WebSocket (STT) --> transcript
Transcript --> /api/chat (ReAct Agent + OpenRouter) --> LLM response
LLM response --> /api/tts (ElevenLabs) --> audio playback
```

Interruption detection: if Deepgram detects speech while TTS is playing, playback stops immediately.

### ReAct Agent

The chat endpoint uses a LangGraph `createReactAgent` with two tools:

| Tool | Purpose |
|------|---------|
| `give_hint` | Tracks hint usage per item. Returns remaining count. Agent calls this each time it gives a hint. |
| `grade_checklist` | Grades the current item via a background grader LLM, writes results to DB, advances to the next concept. Called when student masters the topic, gives up, or exhausts hints. |

The agent rebuilds its system prompt each turn with the current checklist context and a scratchpad of summaries from completed items (context isolation).

### Rubric Tiers

| Tier | Input | Strategy |
|------|-------|----------|
| 1 | Instructor rubric + material | Parse rubric into structured checklist, cross-reference with material |
| 2 | Material only | Extract key concepts + Bloom's levels from uploaded files |
| 3 | Topic name only | Generate Bloom's taxonomy scaffold from topic |

### Boolean Claims Grading

Each checklist item has 3–5 boolean sub-claims (e.g., "Student identified that prompt engineering involves crafting inputs for AI"). A cheap/fast grader LLM checks each claim as true/false against the conversation transcript.

Score thresholds: ≥85% claims met → **Strong** (1), ≥50% → **Partial** (0.5), <50% → **Weak** (0).

The grader also detects "gave up" signals (student says "just tell me" / "I don't know") and flags items for review.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| UI | shadcn/ui (base-ui) + ElevenLabs UI |
| LLM Provider | OpenRouter (supports Claude, Gemini, etc.) |
| Orchestration | LangGraph (ReAct agent) |
| STT | Deepgram (nova-2, WebSocket) |
| TTS | ElevenLabs (eleven_flash_v2_5) |
| Database | SQLite (better-sqlite3 + Drizzle ORM) |
| File Parsing | officeparser (.docx, .pptx, .pdf) |

## Project Structure

```text
src/
├── app/
│   ├── page.tsx                    # Setup page (topic, files, personality)
│   ├── session/page.tsx            # Voice session (Orb, transcript)
│   ├── results/[id]/page.tsx       # Gap Map (per-session results)
│   ├── dashboard/page.tsx          # Session history + progress
│   └── api/
│       ├── chat/route.ts           # ReAct agent endpoint
│       ├── grade/route.ts          # Standalone grading endpoint
│       ├── session/start/route.ts  # Session init (parse files → generate rubric → persist)
│       ├── session/end/route.ts    # Mark session complete
│       ├── stt-token/route.ts      # Deepgram auth token
│       ├── tts/route.ts            # ElevenLabs TTS proxy
│       └── ingest/route.ts         # File parsing endpoint
├── lib/
│   ├── db/                         # SQLite schema + queries (Drizzle)
│   ├── rubric/                     # Checklist generation (3-tier)
│   ├── session/
│   │   ├── state.ts                # In-memory session state manager
│   │   ├── grader.ts               # Shared grading logic (boolean claims)
│   │   └── tools.ts                # Agent tools (give_hint, grade_checklist)
│   ├── skills/                     # All LLM prompts (markdown)
│   │   ├── personas/               # soul.md, user.md
│   │   ├── grading/                # grader-claims.md, versioned prompts
│   │   ├── rubric/                 # rubric-tier1/2/3.md
│   │   └── session/                # probing-rules.md
│   ├── ingest/extract.ts           # File text extraction
│   ├── stt/                        # Deepgram client
│   └── tts/                        # ElevenLabs client
├── components/
│   ├── ui/                         # shadcn + ElevenLabs primitives
│   ├── setup/                      # Landing page components
│   ├── session/                    # Voice session components
│   ├── results/                    # Gap Map components
│   └── dashboard/                  # Dashboard components
evals/
├── fixtures/ground-truth.ts        # 20 benchmark items + 3 synthetic students
├── eval-grader.ts                  # Grader accuracy eval
├── eval-consistency.ts             # Grading consistency eval (N runs)
├── eval-rubric.ts                  # Rubric generation eval
├── run-all.ts                      # Run all evals
└── results/                        # JSON eval outputs
```

## Environment Variables

Create `.env.local`:

```env
OPENROUTER_API_KEY=          # Required — LLM provider for chat + rubric generation
DEEPGRAM_API_KEY=            # Required — speech-to-text
ELEVENLABS_API_KEY=          # Required — text-to-speech

LLM_MODEL=                   # Optional — default: anthropic/claude-sonnet-4
GRADER_MODEL=                # Optional — default: google/gemini-2.0-flash-001
```

## Development

```bash
npm install
npm run dev          # Start dev server (Turbopack)
npm run build        # Production build
npm run lint         # ESLint
```

### Eval Harness

```bash
npm run eval              # Run all evals
npm run eval:grader       # Grader accuracy (boolean claims)
npm run eval:consistency  # Consistency (same input, N runs)
npm run eval:rubric       # Rubric generation quality
```

Eval results are saved as JSON in `evals/results/`. Prompt changes and eval results are tracked in `docs/eval-changelog.md`.

## Personality System

Five preset personas control the tutor's tone and hint budget:

| Persona | Hints | Style |
|---------|-------|-------|
| Socratic | 3 | Probing questions, never gives answers directly |
| Jarvis | 3 | Efficient, formal, slightly dry wit |
| Sergeant | 1 | Demanding, pushes hard, minimal hand-holding |
| Study Buddy | 5 | Friendly, encouraging, patient |
| House | 2 | Blunt, sarcastic, but ultimately helpful |

Custom personalities are also supported with configurable hint counts (1–5).

## Database

SQLite via Drizzle ORM. Tables: `sessions`, `checklists`, `transcripts`, `souls`.

Checklist items store `claims` (JSON array of boolean sub-claims), `claim_results` (per-claim grading output), and `grade_reason` (1-sentence grader explanation) for the Gap Map.

The DB file (`gadfly.db`) is auto-created on first run. Delete it to reset all data.
