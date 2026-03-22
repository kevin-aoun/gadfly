"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { SessionSummary } from "@/lib/types"

interface ProgressChartProps {
  sessions: SessionSummary[]
}

export function ProgressChart({ sessions }: ProgressChartProps) {
  const topicGroups = sessions.reduce(
    (acc, session) => {
      const baseTopicMatch = session.topic.match(/^(.+?)(?:\s*[—\-]\s*|$)/)
      const baseTopic = baseTopicMatch ? baseTopicMatch[1].trim() : session.topic
      if (!acc[baseTopic]) acc[baseTopic] = []
      acc[baseTopic].push(session)
      return acc
    },
    {} as Record<string, SessionSummary[]>
  )

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Progress by Topic</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {Object.entries(topicGroups).map(([topic, topicSessions]) => {
          const sorted = topicSessions.sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
          )

          return (
            <div key={topic} className="space-y-2">
              <p className="text-sm font-medium">{topic}</p>
              <div className="flex items-end gap-2">
                {sorted.map((session, i) => {
                  const total = session.conceptsAssessed || 1
                  const strongPct = Math.round((session.strongCount / total) * 100)
                  const inProgressPct = Math.round((session.inProgressCount / total) * 100)
                  const weakPct = Math.round((session.weakCount / total) * 100)

                  return (
                    <div key={session.id} className="flex flex-1 flex-col items-center gap-1">
                      <div className="flex h-24 w-full flex-col justify-end gap-0.5 overflow-hidden rounded">
                        <div
                          className="bg-emerald-500/80 w-full rounded-t transition-all"
                          style={{ height: `${strongPct}%` }}
                        />
                        <div
                          className="bg-amber-500/80 w-full transition-all"
                          style={{ height: `${inProgressPct}%` }}
                        />
                        <div
                          className={cn("bg-red-500/80 w-full rounded-b transition-all")}
                          style={{ height: `${weakPct}%` }}
                        />
                      </div>
                      <span className="text-muted-foreground text-[10px]">
                        {i === 0 ? session.date : `#${i + 1}`}
                      </span>
                    </div>
                  )
                })}
              </div>
              <div className="flex gap-4 text-[10px]">
                <span className="flex items-center gap-1">
                  <span className="size-2 rounded-full bg-emerald-500" />
                  Strong
                </span>
                <span className="flex items-center gap-1">
                  <span className="size-2 rounded-full bg-amber-500" />
                  In Progress
                </span>
                <span className="flex items-center gap-1">
                  <span className="size-2 rounded-full bg-red-500" />
                  Weak
                </span>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
