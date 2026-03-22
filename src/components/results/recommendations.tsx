import { AlertTriangle, BookOpen } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Concept } from "@/lib/types"

interface RecommendationsProps {
  concepts: Concept[]
}

const priorityOrder = { weak: 0, "needs-review": 1, "in-progress": 2, ungraded: 3, strong: 4 }

export function Recommendations({ concepts }: RecommendationsProps) {
  const toReview = concepts
    .filter((c) => c.masteryLevel !== "strong")
    .sort((a, b) => priorityOrder[a.masteryLevel] - priorityOrder[b.masteryLevel])

  if (toReview.length === 0) {
    return (
      <Card>
        <CardContent className="flex items-center gap-3 p-6">
          <BookOpen className="size-5 text-emerald-600" />
          <p className="text-sm">
            Great job! You demonstrated strong understanding across all assessed
            concepts.
          </p>
        </CardContent>
      </Card>
    )
  }

  const labelMap = {
    weak: { text: "Needs work", className: "text-red-600 dark:text-red-400" },
    "needs-review": { text: "Review answer", className: "text-purple-600 dark:text-purple-400" },
    "in-progress": { text: "Revisit", className: "text-amber-600 dark:text-amber-400" },
    ungraded: { text: "Not covered", className: "text-zinc-500" },
    strong: { text: "", className: "" },
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <AlertTriangle className="size-4 text-amber-500" />
          Priority Review
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {toReview.map((concept, i) => {
          const label = labelMap[concept.masteryLevel]
          return (
            <div
              key={concept.id}
              className="flex items-start gap-3 text-sm"
            >
              <span className="text-muted-foreground mt-0.5 font-mono text-xs">
                {i + 1}.
              </span>
              <div className="flex-1">
                <p className="font-medium">{concept.name}</p>
                {concept.sourceReference && (
                  <p className="text-muted-foreground text-xs">
                    Review: {concept.sourceReference}
                  </p>
                )}
              </div>
              <span className={`text-xs font-medium ${label.className}`}>
                {label.text}
              </span>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
