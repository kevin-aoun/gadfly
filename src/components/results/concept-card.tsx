"use client"

import { useState } from "react"
import { ChevronDown, FileText, Check, X, Circle } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { Concept, MasteryLevel } from "@/lib/types"

const masteryConfig: Record<MasteryLevel, { label: string; className: string }> = {
  strong: {
    label: "Strong",
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  },
  "in-progress": {
    label: "In Progress",
    className: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  },
  weak: {
    label: "Weak",
    className: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  },
  "needs-review": {
    label: "Needs Review",
    className: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
  },
  ungraded: {
    label: "Ungraded",
    className: "bg-zinc-500/10 text-zinc-700 dark:text-zinc-400 border-zinc-500/20",
  },
}

interface ConceptCardProps {
  concept: Concept
}

export function ConceptCard({ concept }: ConceptCardProps) {
  const [expanded, setExpanded] = useState(false)
  const config = masteryConfig[concept.masteryLevel]

  return (
    <Card
      className={cn(
        "cursor-pointer transition-colors hover:bg-muted/50",
        concept.masteryLevel === "weak" && "border-red-500/20",
        concept.masteryLevel === "in-progress" && "border-amber-500/20",
        concept.masteryLevel === "needs-review" && "border-purple-500/20"
      )}
      onClick={() => setExpanded(!expanded)}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <h4 className="text-sm font-medium">{concept.name}</h4>
            {concept.claim && (
              <p className="text-muted-foreground mt-0.5 text-xs">{concept.claim}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={cn("text-xs", config.className)}>
              {config.label}
            </Badge>
            <ChevronDown
              className={cn(
                "text-muted-foreground size-4 transition-transform",
                expanded && "rotate-180"
              )}
            />
          </div>
        </div>

        {expanded && (
          <div className="mt-3 space-y-3 border-t pt-3">
            {/* Per-claim results (graded) */}
            {concept.claimResults && concept.claimResults.length > 0 ? (
              <ul className="space-y-1.5">
                {concept.claimResults.map((cr, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs">
                    {cr.met ? (
                      <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                    ) : (
                      <X className="mt-0.5 size-3.5 shrink-0 text-red-500" />
                    )}
                    <span className={cn(
                      "leading-relaxed",
                      cr.met ? "text-muted-foreground" : "text-foreground"
                    )}>
                      {cr.claim}
                    </span>
                  </li>
                ))}
              </ul>
            ) : concept.claims.length > 0 ? (
              /* Ungraded — show raw claims so the student knows what to study */
              <ul className="space-y-1.5">
                {concept.claims.map((claim, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs">
                    <Circle className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/40" />
                    <span className="text-muted-foreground leading-relaxed">
                      {claim}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}

            {/* Grader reasoning */}
            <p className="text-muted-foreground text-sm leading-relaxed">
              {concept.reasoning}
            </p>
            {concept.sourceReference && (
              <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                <FileText className="size-3" />
                <span>Review: {concept.sourceReference}</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
