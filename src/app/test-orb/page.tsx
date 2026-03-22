"use client"

import { useState } from "react"
import { VoiceOrb } from "@/components/session/voice-orb"

type AgentState = "listening" | "thinking" | "talking" | null

const states: AgentState[] = [null, "listening", "thinking", "talking"]

export default function TestOrbPage() {
  const [stateIdx, setStateIdx] = useState(1)

  return (
    <div className="flex flex-col items-center gap-8 p-8">
      <h1 className="text-xl font-bold">Orb Test Page</h1>

      <div className="flex gap-2">
        {states.map((state, i) => (
          <button
            key={String(state)}
            onClick={() => setStateIdx(i)}
            className={`rounded px-3 py-1 text-sm ${
              i === stateIdx
                ? "bg-primary text-primary-foreground"
                : "bg-muted"
            }`}
          >
            {state ?? "idle"}
          </button>
        ))}
      </div>

      <VoiceOrb agentState={states[stateIdx]} />
    </div>
  )
}
