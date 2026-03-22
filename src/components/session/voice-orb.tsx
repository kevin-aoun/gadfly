"use client"

import { Suspense, memo } from "react"
import dynamic from "next/dynamic"
import { cn } from "@/lib/utils"

const Orb = dynamic(
  () => import("@/components/ui/orb").then((mod) => mod.Orb),
  { ssr: false, loading: () => <OrbFallback /> }
)

type AgentState = "listening" | "thinking" | "talking" | null

interface VoiceOrbProps {
  agentState: AgentState
  colors?: [string, string]
  className?: string
}

function OrbFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="bg-primary/20 size-32 animate-pulse rounded-full" />
    </div>
  )
}

const MemoizedOrb = memo(function MemoizedOrb({
  agentState,
  colors,
}: {
  agentState: AgentState
  colors: [string, string]
}) {
  return (
    <Suspense fallback={<OrbFallback />}>
      <Orb
        agentState={agentState}
        colors={colors}
        seed={42}
      />
    </Suspense>
  )
})

export function VoiceOrb({ agentState, colors = ["#6366f1", "#8b5cf6"], className }: VoiceOrbProps) {
  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      <div className="h-[280px] w-[280px] overflow-hidden rounded-full sm:h-[340px] sm:w-[340px]">
        <MemoizedOrb agentState={agentState} colors={colors} />
      </div>
      {agentState && (
        <p className="text-muted-foreground text-sm capitalize">
          {agentState === "listening"
            ? "Listening..."
            : agentState === "thinking"
              ? "Thinking..."
              : "Speaking..."}
        </p>
      )}
    </div>
  )
}
