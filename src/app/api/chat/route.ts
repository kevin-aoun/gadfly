import { ChatOpenAI } from "@langchain/openai"
import { MemorySaver } from "@langchain/langgraph"
import { createReactAgent } from "@langchain/langgraph/prebuilt"
import {
  SystemMessage,
  HumanMessage,
  type BaseMessageLike,
} from "@langchain/core/messages"
import { NextResponse } from "next/server"
import { loadSkill } from "@/lib/skills"
import {
  getSessionState,
  getActiveItem,
  formatChecklistContext,
} from "@/lib/session/state"
import { giveHintTool, gradeChecklistTool } from "@/lib/session/tools"
import { db } from "@/lib/db"
import { transcripts as transcriptsTable } from "@/lib/db/schema"

const MAX_HISTORY = 15

const model = new ChatOpenAI({
  modelName: process.env.LLM_MODEL ?? "anthropic/claude-sonnet-4",
  temperature: 0.7,
  maxTokens: 300,
  configuration: {
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
  },
})

const checkpointer = new MemorySaver()

async function saveTranscriptTurn(sessionId: string, role: string, content: string) {
  try {
    await db.insert(transcriptsTable).values({
      sessionId,
      role,
      content,
      timestamp: new Date(),
    })
  } catch {
    // Session may not exist in DB yet (e.g. no files uploaded, tier 3)
  }
}

export async function POST(req: Request) {
  const openrouterKey = process.env.OPENROUTER_API_KEY
  if (!openrouterKey) {
    return NextResponse.json(
      { error: "OPENROUTER_API_KEY not configured" },
      { status: 500 }
    )
  }

  const { message, topic, soul: customSoul, sessionId } = await req.json()

  if (!topic || !sessionId) {
    return NextResponse.json(
      { error: "Missing 'topic' or 'sessionId'" },
      { status: 400 }
    )
  }

  const soulPrompt = customSoul?.trim() || loadSkill("personas/soul")
  const probingRules = loadSkill("session/probing-rules")
  const studentContent = message ?? `I want to study: ${topic}`

  // Persist student message to DB
  await saveTranscriptTurn(sessionId, "student", studentContent)
  console.log(`[CHAT] Student: "${studentContent.slice(0, 80)}..."`)

  try {
    // Pre-load session state (async) BEFORE agent creation
    const sessionState = await getSessionState(sessionId)

    // Build system prompt: soul + rules + checklist + scratchpad
    const parts = [soulPrompt, probingRules]

    if (sessionState) {
      parts.push(formatChecklistContext(sessionState))
      const active = getActiveItem(sessionState)
      if (active) {
        parts.push(`SESSION_ID: ${sessionId}\nACTIVE_ITEM_ID: ${active.id}`)
      }
      if (sessionState.summaries.length) {
        parts.push(`PREVIOUS ITEMS:\n${sessionState.summaries.map((s, i) => `${i + 1}. ${s}`).join("\n")}`)
      }
    }

    const systemPrompt = parts.join("\n\n")

    // Debug logging
    if (sessionState) {
      const active = getActiveItem(sessionState)
      console.log(`[SESSION] ${sessionState.batch.length} items, ${sessionState.summaries.length} summaries, active: "${active?.concept}"`)
    }
    console.log(`[PROMPT] ${systemPrompt.length} chars, has checklist: ${!!sessionState}`)

    // Build the ReAct agent — prompt is a SYNC function (no async)
    const agent = createReactAgent({
      llm: model,
      tools: [giveHintTool, gradeChecklistTool],
      prompt: (state) => {
        // Sync trim: keep last MAX_HISTORY messages, starting on a human message
        let msgs = state.messages.filter(
          (m) => m._getType() !== "system"
        )
        if (msgs.length > MAX_HISTORY) {
          msgs = msgs.slice(-MAX_HISTORY)
          // Ensure we start on a human message
          const firstHuman = msgs.findIndex((m) => m._getType() === "human")
          if (firstHuman > 0) msgs = msgs.slice(firstHuman)
        }

        return [
          new SystemMessage(systemPrompt),
          ...msgs,
        ] as BaseMessageLike[]
      },
      checkpointer,
    })

    const result = await agent.invoke(
      { messages: [new HumanMessage(studentContent)] },
      { configurable: { thread_id: sessionId } }
    )

    // Extract the final AI message (last non-tool message)
    const messages = result.messages
    let text = ""
    for (let i = messages.length - 1; i >= 0; i--) {
      const msg = messages[i]
      if (msg._getType() === "ai" && !("tool_calls" in msg && (msg as { tool_calls?: unknown[] }).tool_calls?.length)) {
        if (typeof msg.content === "string") {
          text = msg.content
        } else if (Array.isArray(msg.content)) {
          text = msg.content
            .map((block: { type?: string; text?: string }) =>
              block.type === "text" ? block.text ?? "" : ""
            )
            .join("")
        }
        break
      }
    }

    // Fallback: if no non-tool AI message found, try the last AI message regardless
    if (!text) {
      for (let i = messages.length - 1; i >= 0; i--) {
        const msg = messages[i]
        if (msg._getType() === "ai") {
          if (typeof msg.content === "string" && msg.content) {
            text = msg.content
          } else if (Array.isArray(msg.content)) {
            text = msg.content
              .map((block: { type?: string; text?: string }) =>
                block.type === "text" ? block.text ?? "" : ""
              )
              .join("")
          }
          if (text) break
        }
      }
    }

    if (!text) {
      console.error("[CHAT] Empty response. Messages:", messages.map(m => ({
        type: m._getType(),
        content: typeof m.content === "string" ? m.content.slice(0, 100) : JSON.stringify(m.content).slice(0, 200),
      })))
      return NextResponse.json(
        { error: "LLM returned empty response" },
        { status: 502 }
      )
    }

    // Persist AI response to DB
    await saveTranscriptTurn(sessionId, "ai", text)
    console.log(`[CHAT] AI: "${text.slice(0, 80)}..."`)

    return NextResponse.json({ response: text })
  } catch (err) {
    const errMsg =
      err instanceof Error ? err.message : "LLM request failed"
    console.error("[CHAT] Error:", err)
    return NextResponse.json({ error: errMsg }, { status: 500 })
  }
}
