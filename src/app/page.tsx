"use client"

import dynamic from "next/dynamic"
import { Suspense, useState } from "react"
import { Palette } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { SetupForm } from "@/components/setup/setup-form"
import { AccentColorPicker, DEFAULT_ACCENT } from "@/components/setup/color-picker"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const Orb = dynamic(
  () => import("@/components/ui/orb").then((mod) => mod.Orb),
  { ssr: false, loading: () => <div className="bg-primary/20 size-24 animate-pulse rounded-full" /> }
)

export default function Home() {
  const [accentColors, setAccentColors] = useState<[string, string]>(DEFAULT_ACCENT)

  return (
    <div className="relative flex flex-1 flex-col items-center px-4 py-16 sm:px-6 sm:py-24">
      {/* Accent color picker — top right corner */}
      <div className="absolute right-4 top-4 sm:right-6">
        <Popover>
          <PopoverTrigger className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs transition-colors">
            <Palette className="size-3.5" />
            <span
              className="size-4 rounded-full ring-1 ring-white/20"
              style={{
                background: `linear-gradient(135deg, ${accentColors[0]} 50%, ${accentColors[1]} 50%)`,
              }}
            />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64">
            <AccentColorPicker colors={accentColors} onChange={setAccentColors} />
          </PopoverContent>
        </Popover>
      </div>

      <div className="mb-12 text-center">
        <div className="mx-auto mb-4 h-[120px] w-[120px] overflow-hidden rounded-full">
          <Suspense fallback={<div className="bg-primary/20 size-24 animate-pulse rounded-full" />}>
            <Orb agentState={null} colors={accentColors} seed={42} />
          </Suspense>
        </div>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <h1 className="text-3xl font-bold tracking-tight decoration-primary/30 decoration-dotted underline-offset-4 hover:underline sm:text-4xl">
                Gadfly
              </h1>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs text-center">
              Named after Socrates, who called himself the &quot;gadfly&quot; of Athens
              &mdash; a persistent questioner who stung people into thinking harder.
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <p className="text-muted-foreground mx-auto mt-3 max-w-md text-lg">
          Explain concepts out loud. Discover what you actually know — and what
          you don&apos;t.
        </p>
      </div>
      <SetupForm accentColors={accentColors} onAccentChange={setAccentColors} />
    </div>
  )
}
