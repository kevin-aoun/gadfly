"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Check, X, Lightbulb, ArrowRight, Trophy, Maximize2, Minimize2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { TranscriptMessage } from "@/lib/types"

function formatTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

type SystemEvent = {
  event: string
  concept?: string
  score?: number
  scoreLabel?: string
  claimsMet?: number
  claimsTotal?: number
  claimResults?: { claim: string; met: boolean }[]
  reason?: string
  graderReason?: string
  hintsUsed?: number
  hintsRemaining?: number
  exhausted?: boolean
  from?: string
  to?: string
  remaining?: number
  lastConcept?: string
}

function SystemEventCard({ data, time }: { data: SystemEvent; time: string }) {
  switch (data.event) {
    case "hint": {
      const total = (data.hintsUsed ?? 0) + (data.hintsRemaining ?? 0)
      return (
        <div className="flex items-center gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 px-4 py-2.5">
          <Lightbulb className="size-4 shrink-0 text-amber-500" />
          <div className="flex-1">
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
              {data.exhausted ? "Hints exhausted" : `Hint ${data.hintsUsed}/${total}`}
            </span>
            <span className="text-muted-foreground ml-2 text-[11px]">{data.concept}</span>
          </div>
          <span className="text-muted-foreground/40 text-[10px] tabular-nums">{time}</span>
        </div>
      )
    }

    case "grade": {
      const borderColor = data.scoreLabel === "strong"
        ? "border-emerald-500/20"
        : data.scoreLabel === "partial"
          ? "border-amber-500/20"
          : "border-red-500/20"
      const bgColor = data.scoreLabel === "strong"
        ? "bg-emerald-500/5"
        : data.scoreLabel === "partial"
          ? "bg-amber-500/5"
          : "bg-red-500/5"
      const titleColor = data.scoreLabel === "strong"
        ? "text-emerald-700 dark:text-emerald-400"
        : data.scoreLabel === "partial"
          ? "text-amber-700 dark:text-amber-400"
          : "text-red-700 dark:text-red-400"

      return (
        <div className={cn("rounded-lg border px-4 py-3 space-y-2.5", borderColor, bgColor)}>
          <div className="flex items-center gap-3">
            {data.scoreLabel === "strong" ? (
              <Trophy className="size-4 shrink-0 text-emerald-500" />
            ) : data.scoreLabel === "partial" ? (
              <div className="mt-px size-4 shrink-0 rounded-full border-2 border-amber-500" />
            ) : (
              <X className="size-4 shrink-0 text-red-500" />
            )}
            <div className="flex-1">
              <span className={cn("text-xs font-semibold", titleColor)}>{data.concept}</span>
              <span className="text-muted-foreground ml-2 text-[11px]">
                {data.claimsMet}/{data.claimsTotal} — {data.scoreLabel}
              </span>
            </div>
            <span className="text-muted-foreground/40 text-[10px] tabular-nums">{time}</span>
          </div>

          {data.claimResults && (
            <div className="grid gap-1 pl-7">
              {data.claimResults.map((cr, i) => (
                <div key={i} className="flex items-start gap-2 text-[11px] leading-relaxed">
                  {cr.met ? (
                    <Check className="mt-0.5 size-3 shrink-0 text-emerald-500" />
                  ) : (
                    <X className="mt-0.5 size-3 shrink-0 text-red-400" />
                  )}
                  <span className={cr.met ? "text-muted-foreground" : "text-foreground/80"}>
                    {cr.claim}
                  </span>
                </div>
              ))}
            </div>
          )}

          {data.graderReason && (
            <p className="text-muted-foreground/60 pl-7 text-[11px] italic">{data.graderReason}</p>
          )}
        </div>
      )
    }

    case "topic_change":
      return (
        <div className="flex items-center justify-center gap-2 py-1">
          <div className="bg-border h-px flex-1" />
          <div className="flex items-center gap-1.5 text-[11px]">
            <ArrowRight className="size-3 text-blue-500" />
            <span className="text-muted-foreground font-medium">{data.to}</span>
            <span className="text-muted-foreground/40">({data.remaining} left)</span>
          </div>
          <div className="bg-border h-px flex-1" />
        </div>
      )

    case "session_complete":
      return (
        <div className="flex items-center justify-center gap-2 py-1">
          <div className="bg-border h-px flex-1" />
          <div className="flex items-center gap-1.5 text-[11px]">
            <Trophy className="size-3 text-emerald-500" />
            <span className="text-muted-foreground font-medium">Session complete</span>
          </div>
          <div className="bg-border h-px flex-1" />
        </div>
      )

    default:
      return null
  }
}

interface TranscriptViewProps {
  messages: TranscriptMessage[]
}

export function TranscriptView({ messages }: TranscriptViewProps) {
  const [showEvents, setShowEvents] = useState(true)
  const [fullscreen, setFullscreen] = useState(false)

  if (messages.length === 0) {
    return (
      <Card>
        <div className="text-muted-foreground p-6 text-center text-sm">
          No transcript available for this session.
        </div>
      </Card>
    )
  }

  const startTime = messages[0]?.timestamp ?? 0
  const filtered = showEvents ? messages : messages.filter((m) => m.role !== "system")

  const content = (
    <>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-5 py-3">
        <div className="flex items-center gap-2.5">
          <label htmlFor="show-events" className="text-muted-foreground cursor-pointer select-none text-xs">
            System events
          </label>
          <Switch
            id="show-events"
            size="sm"
            checked={showEvents}
            onCheckedChange={setShowEvents}
          />
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground size-7 p-0"
          onClick={() => setFullscreen(!fullscreen)}
        >
          {fullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
        </Button>
      </div>

      {/* Transcript body */}
      <div className={cn(
        "overflow-y-auto px-5 pb-5",
        fullscreen ? "h-[calc(100vh-52px)]" : "max-h-[600px]"
      )}>
        <div className="space-y-4">
          {filtered.map((msg, i) => {
            const time = formatTime(msg.timestamp - startTime)

            if (msg.role === "system") {
              let data: SystemEvent
              try {
                data = JSON.parse(msg.content)
              } catch {
                return null
              }
              return (
                <div key={i}>
                  <SystemEventCard data={data} time={time} />
                </div>
              )
            }

            const isAI = msg.role === "ai"

            return (
              <div key={i} className="flex gap-3">
                {/* Left accent */}
                <div className="flex flex-col items-center pt-1">
                  <div className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                    isAI
                      ? "bg-primary/10 text-primary ring-1 ring-primary/20"
                      : "bg-muted text-muted-foreground ring-1 ring-border"
                  )}>
                    {isAI ? "G" : "Y"}
                  </div>
                </div>

                {/* Message */}
                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex items-baseline gap-2 mb-0.5">
                    <span className={cn(
                      "text-[11px] font-semibold",
                      isAI ? "text-primary" : "text-muted-foreground"
                    )}>
                      {isAI ? "Gadfly" : "You"}
                    </span>
                    <span className="text-muted-foreground/30 text-[10px] tabular-nums">{time}</span>
                  </div>
                  <p className={cn(
                    "text-[13px] leading-relaxed",
                    isAI ? "text-foreground" : "text-foreground/80"
                  )}>
                    {msg.content}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )

  if (fullscreen) {
    return (
      <div className="bg-background fixed inset-0 z-50 flex flex-col">
        {content}
      </div>
    )
  }

  return (
    <Card className="overflow-hidden">
      {content}
    </Card>
  )
}
