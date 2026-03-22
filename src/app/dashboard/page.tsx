import Link from "next/link"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SessionList } from "@/components/dashboard/session-list"
import { getAllSessions } from "@/lib/db/queries"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const sessions = await getAllSessions()

  const totalSessions = sessions.length
  const totalConcepts = sessions.reduce((sum, s) => sum + s.conceptsAssessed, 0)
  const totalWeak = sessions.reduce((sum, s) => sum + s.weakCount, 0)
  const totalNeedsReview = sessions.reduce((sum, s) => sum + s.needsReviewCount, 0)

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Button className="gap-1.5" render={<Link href="/" />}>
          <Plus className="size-4" />
          New Session
        </Button>
      </div>

      {/* Quick stats row */}
      <div className="text-muted-foreground mb-6 flex gap-6 text-sm">
        <span>
          <strong className="text-foreground">{totalSessions}</strong> sessions
        </span>
        <span>
          <strong className="text-foreground">{totalConcepts}</strong> concepts
          assessed
        </span>
        <span>
          <strong className="text-red-600 dark:text-red-400">
            {totalWeak}
          </strong>{" "}
          weak
        </span>
        {totalNeedsReview > 0 && (
          <span>
            <strong className="text-purple-600 dark:text-purple-400">
              {totalNeedsReview}
            </strong>{" "}
            to review
          </span>
        )}
      </div>

      {/* Session list */}
      <SessionList sessions={sessions} />
    </div>
  )
}
