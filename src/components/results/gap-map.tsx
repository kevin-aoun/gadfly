"use client"

import { ChapterSection } from "@/components/results/chapter-section"
import type { Concept } from "@/lib/types"

interface GapMapProps {
  concepts: Concept[]
}

export function GapMap({ concepts }: GapMapProps) {
  // Group by chapter (source file or bloom level)
  const chapterMap = new Map<string, Concept[]>()
  for (const c of concepts) {
    const key = c.chapter || "General"
    if (!chapterMap.has(key)) chapterMap.set(key, [])
    chapterMap.get(key)!.push(c)
  }

  const chapters = Array.from(chapterMap.keys())

  return (
    <div className="space-y-2">
      {chapters.map((chapter) => (
        <ChapterSection
          key={chapter}
          chapter={chapter}
          concepts={chapterMap.get(chapter)!}
        />
      ))}
    </div>
  )
}
