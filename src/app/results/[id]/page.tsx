import Link from "next/link"
import {
  ArrowLeft,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Eye,
  HelpCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { GapMap } from "@/components/results/gap-map"
import { Recommendations } from "@/components/results/recommendations"
import { TranscriptView } from "@/components/results/transcript-view"
import { getSessionDetail } from "@/lib/db/queries"

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await getSessionDetail(id)

  if (!session) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Session not found.</p>
        <Button variant="outline" render={<Link href="/dashboard" />}>
          Back to Dashboard
        </Button>
      </div>
    )
  }

  const statCards = [
    {
      label: "Strong",
      count: session.strongCount,
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      label: "In Progress",
      count: session.inProgressCount,
      icon: AlertCircle,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-500/10",
    },
    {
      label: "Weak",
      count: session.weakCount,
      icon: XCircle,
      color: "text-red-600 dark:text-red-400",
      bg: "bg-red-500/10",
    },
    {
      label: "Needs Review",
      count: session.needsReviewCount,
      icon: Eye,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-500/10",
    },
    {
      label: "Ungraded",
      count: session.ungradedCount,
      icon: HelpCircle,
      color: "text-zinc-500 dark:text-zinc-400",
      bg: "bg-zinc-500/10",
    },
  ]

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-8">
        <Button
          variant="ghost"
          size="sm"
          className="mb-4 gap-1.5"
          render={<Link href="/dashboard" />}
        >
          <ArrowLeft className="size-4" />
          Dashboard
        </Button>
        <h1 className="text-2xl font-bold">{session.topic}</h1>
        <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-4 text-sm">
          <span className="flex items-center gap-1">
            <Calendar className="size-3.5" />
            {session.date}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="size-3.5" />
            {session.duration} min
          </span>
          <span>{session.conceptsAssessed} concepts assessed</span>
        </div>
      </div>

      {/* Stats */}
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {statCards.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="flex items-center gap-3 p-4">
              <div
                className={`flex size-10 items-center justify-center rounded-lg ${stat.bg}`}
              >
                <stat.icon className={`size-5 ${stat.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold">{stat.count}</p>
                <p className="text-muted-foreground text-xs">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="gap-map">
        <TabsList className="mb-4">
          <TabsTrigger value="gap-map">Gap Map</TabsTrigger>
          <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
          <TabsTrigger value="transcript">Transcript</TabsTrigger>
        </TabsList>

        <TabsContent value="gap-map">
          <GapMap concepts={session.concepts} />
        </TabsContent>

        <TabsContent value="recommendations">
          <Recommendations concepts={session.concepts} />
        </TabsContent>

        <TabsContent value="transcript">
          <TranscriptView messages={session.transcript} />
        </TabsContent>
      </Tabs>

      {/* Actions */}
      <div className="mt-8 flex justify-center gap-3">
        <Button variant="outline" render={<Link href="/dashboard" />}>
          Back to Dashboard
        </Button>
        <Button render={<Link href="/" />}>
          Start New Session
        </Button>
      </div>
    </div>
  )
}
