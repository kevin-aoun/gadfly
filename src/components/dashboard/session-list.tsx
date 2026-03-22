"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronRight, Pencil, Trash2, Check, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { SessionSummary } from "@/lib/types"

interface SessionListProps {
  sessions: SessionSummary[]
}

export function SessionList({ sessions }: SessionListProps) {
  const router = useRouter()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState("")
  const [deletingId, setDeletingId] = useState<string | null>(null)

  if (sessions.length === 0) {
    return (
      <div className="text-muted-foreground py-12 text-center text-sm">
        No sessions yet. Start one to see your results here.
      </div>
    )
  }

  const handleRename = async (id: string) => {
    if (!editValue.trim()) return
    await fetch("/api/session/rename", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: id, topic: editValue }),
    })
    setEditingId(null)
    router.refresh()
  }

  const handleDelete = async (id: string) => {
    await fetch("/api/session/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: id }),
    })
    setDeletingId(null)
    router.refresh()
  }

  return (
    <div className="divide-border divide-y rounded-lg border">
      {sessions.map((session) => {
        const total = session.conceptsAssessed || 1
        const strongPct = Math.round((session.strongCount / total) * 100)
        const isEditing = editingId === session.id
        const isDeleting = deletingId === session.id

        return (
          <div
            key={session.id}
            className="group relative flex items-center gap-4 px-4 py-3"
          >
            {/* Color dot */}
            <div
              className={cn(
                "size-2.5 shrink-0 rounded-full",
                strongPct >= 70
                  ? "bg-emerald-500"
                  : strongPct >= 40
                    ? "bg-amber-500"
                    : "bg-red-500"
              )}
            />

            {/* Content */}
            <div className="min-w-0 flex-1">
              {isEditing ? (
                <form
                  className="flex items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleRename(session.id)
                  }}
                >
                  <Input
                    autoFocus
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="h-7 text-sm"
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setEditingId(null)
                    }}
                  />
                  <Button
                    type="submit"
                    variant="ghost"
                    size="sm"
                    className="size-7 shrink-0 p-0"
                  >
                    <Check className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="size-7 shrink-0 p-0"
                    onClick={() => setEditingId(null)}
                  >
                    <X className="size-3.5" />
                  </Button>
                </form>
              ) : isDeleting ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-red-600 dark:text-red-400">
                    Delete &quot;{session.topic}&quot;?
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive h-7 text-xs"
                    onClick={() => handleDelete(session.id)}
                  >
                    Yes, delete
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => setDeletingId(null)}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <Link
                  href={`/results/${session.id}`}
                  className="hover:underline"
                >
                  <p className="truncate text-sm font-medium">
                    {session.topic}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {session.date} &middot; {session.duration} min &middot;{" "}
                    {session.conceptsAssessed} concepts
                  </p>
                </Link>
              )}
            </div>

            {/* Badges */}
            {!isEditing && !isDeleting && (
              <div className="hidden items-center gap-1.5 sm:flex">
                {session.weakCount > 0 && (
                  <Badge
                    variant="outline"
                    className="border-red-500/20 bg-red-500/10 text-[10px] text-red-700 dark:text-red-400"
                  >
                    {session.weakCount}
                  </Badge>
                )}
                {session.needsReviewCount > 0 && (
                  <Badge
                    variant="outline"
                    className="border-purple-500/20 bg-purple-500/10 text-[10px] text-purple-700 dark:text-purple-400"
                  >
                    {session.needsReviewCount}
                  </Badge>
                )}
                {session.inProgressCount > 0 && (
                  <Badge
                    variant="outline"
                    className="border-amber-500/20 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-400"
                  >
                    {session.inProgressCount}
                  </Badge>
                )}
                <Badge
                  variant="outline"
                  className="border-emerald-500/20 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-400"
                >
                  {session.strongCount}
                </Badge>
              </div>
            )}

            {/* Score + actions */}
            {!isEditing && !isDeleting && (
              <>
                <span className="text-muted-foreground w-12 text-right font-mono text-xs tabular-nums">
                  {strongPct}%
                </span>

                {/* Actions — visible on hover */}
                <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="size-7 p-0"
                    onClick={(e) => {
                      e.preventDefault()
                      setEditValue(session.topic)
                      setEditingId(session.id)
                      setDeletingId(null)
                    }}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive size-7 p-0"
                    onClick={(e) => {
                      e.preventDefault()
                      setDeletingId(session.id)
                      setEditingId(null)
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>

                <Link href={`/results/${session.id}`}>
                  <ChevronRight className="text-muted-foreground/50 size-4 shrink-0" />
                </Link>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
