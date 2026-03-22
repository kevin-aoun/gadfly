"use client"

import { Mic, MicOff, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface SessionControlsProps {
  elapsed: number
  muted: boolean
  onToggleMute: () => void
  onEndSession: () => void
  className?: string
}

function formatElapsed(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
}

export function SessionControls({
  elapsed,
  muted,
  onToggleMute,
  onEndSession,
  className,
}: SessionControlsProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center gap-4",
        className
      )}
    >
      <Button
        variant={muted ? "destructive" : "outline"}
        size="icon"
        className="size-12 rounded-full"
        onClick={onToggleMute}
      >
        {muted ? <MicOff className="size-5" /> : <Mic className="size-5" />}
      </Button>

      <div className="bg-muted rounded-full px-4 py-2 font-mono text-sm tabular-nums">
        {formatElapsed(elapsed)}
      </div>

      <Button
        variant="destructive"
        size="icon"
        className="size-12 rounded-full"
        onClick={onEndSession}
      >
        <Square className="size-5" />
      </Button>
    </div>
  )
}
