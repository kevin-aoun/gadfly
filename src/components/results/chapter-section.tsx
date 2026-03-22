"use client"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { ConceptCard } from "@/components/results/concept-card"
import type { Concept } from "@/lib/types"

interface ChapterSectionProps {
  chapter: string
  concepts: Concept[]
}

export function ChapterSection({ chapter, concepts }: ChapterSectionProps) {
  const weakCount = concepts.filter((c) => c.masteryLevel === "weak").length
  const inProgressCount = concepts.filter((c) => c.masteryLevel === "in-progress").length
  const needsReviewCount = concepts.filter((c) => c.masteryLevel === "needs-review").length
  const ungradedCount = concepts.filter((c) => c.masteryLevel === "ungraded").length
  const hasIssues = weakCount > 0 || needsReviewCount > 0

  return (
    <Accordion defaultValue={hasIssues ? [chapter] : []}>
      <AccordionItem value={chapter}>
        <AccordionTrigger className="hover:no-underline">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">{chapter}</span>
            <div className="flex gap-1">
              {weakCount > 0 && (
                <Badge
                  variant="outline"
                  className="border-red-500/20 bg-red-500/10 text-xs text-red-700 dark:text-red-400"
                >
                  {weakCount} weak
                </Badge>
              )}
              {inProgressCount > 0 && (
                <Badge
                  variant="outline"
                  className="border-amber-500/20 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-400"
                >
                  {inProgressCount} in progress
                </Badge>
              )}
              {needsReviewCount > 0 && (
                <Badge
                  variant="outline"
                  className="border-purple-500/20 bg-purple-500/10 text-xs text-purple-700 dark:text-purple-400"
                >
                  {needsReviewCount} review
                </Badge>
              )}
              {ungradedCount > 0 && (
                <Badge
                  variant="outline"
                  className="border-zinc-500/20 bg-zinc-500/10 text-xs text-zinc-700 dark:text-zinc-400"
                >
                  {ungradedCount} ungraded
                </Badge>
              )}
            </div>
          </div>
        </AccordionTrigger>
        <AccordionContent>
          <div className="grid gap-2 sm:grid-cols-2">
            {concepts.map((concept) => (
              <ConceptCard key={concept.id} concept={concept} />
            ))}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}
