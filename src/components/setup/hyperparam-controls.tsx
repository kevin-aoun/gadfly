"use client"

import { useEffect } from "react"
import { Slider } from "@/components/ui/slider"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { UploadedFileInfo } from "./file-upload"

const MAX_PIPS = 5

const PIP_LABELS: Record<number, string> = {
  1: "Minimal",
  2: "Less",
  3: "Normal",
  4: "More",
  5: "Heavy",
}

export interface HyperParams {
  maxQuestions: number
  bloomFocus: "lower" | "balanced" | "higher"
  fileWeights: Record<string, number> // filename → pip count (1-5)
}

export const DEFAULT_HYPERPARAMS: HyperParams = {
  maxQuestions: 20,
  bloomFocus: "balanced",
  fileWeights: {},
}

const BLOOM_OPTIONS: { value: HyperParams["bloomFocus"]; label: string; description: string; time: string }[] = [
  { value: "lower", label: "Surface", description: "Remember & Understand", time: "~10 min" },
  { value: "balanced", label: "Balanced", description: "All levels", time: "~20 min" },
  { value: "higher", label: "Deep", description: "Analyze & Evaluate", time: "~30 min" },
]

interface HyperParamControlsProps {
  params: HyperParams
  onChange: (params: HyperParams) => void
  files: UploadedFileInfo[]
  accentColor?: string
}

export function HyperParamControls({ params, onChange, files, accentColor }: HyperParamControlsProps) {
  // Sync file weights when files change — default all to 3 (Normal)
  useEffect(() => {
    if (files.length === 0) return
    const newWeights: Record<string, number> = {}
    for (const f of files) {
      newWeights[f.name] = params.fileWeights[f.name] ?? 3
    }
    const oldKeys = Object.keys(params.fileWeights).sort().join(",")
    const newKeys = Object.keys(newWeights).sort().join(",")
    if (oldKeys !== newKeys) {
      onChange({ ...params, fileWeights: newWeights })
    }
  }, [files]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-5">
      <p className="text-sm font-medium">Session Settings</p>

      {/* Max questions */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-muted-foreground text-xs">Max questions</label>
          <span className="font-mono text-xs tabular-nums">{params.maxQuestions}</span>
        </div>
        <Slider
          min={5}
          max={50}
          step={5}
          value={[params.maxQuestions]}
          onValueChange={(v) => {
            const val = Array.isArray(v) ? v[0] : v
            onChange({ ...params, maxQuestions: val })
          }}
        />
        <div className="text-muted-foreground/60 flex justify-between text-[10px]">
          <span>5</span>
          <span>50</span>
        </div>
      </div>

      {/* Depth */}
      <div className="space-y-2">
        <label className="text-muted-foreground text-xs">Depth</label>
        <div className="flex gap-2">
          {BLOOM_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange({ ...params, bloomFocus: opt.value })}
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 rounded-lg border px-3 py-2 text-center transition-colors",
                params.bloomFocus === opt.value
                  ? "text-foreground"
                  : "border-border hover:border-muted-foreground/50 text-muted-foreground"
              )}
              style={params.bloomFocus === opt.value ? { borderColor: accentColor, backgroundColor: `${accentColor}15` } : undefined}
            >
              <span className="text-xs font-medium">{opt.label}</span>
              <span className="text-[10px] opacity-70">{opt.description}</span>
              <span className="text-[10px] font-medium opacity-50">{opt.time}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Per-file focus pips (only if multiple files) */}
      {files.length > 1 && (
        <div className="space-y-3">
          <label className="text-muted-foreground text-xs">Focus per file</label>
          <TooltipProvider delay={200}>
            <div className="space-y-2">
              {files.map((f) => {
                const pips = params.fileWeights[f.name] ?? 3
                return (
                  <div
                    key={f.name}
                    className="bg-muted/50 flex items-center gap-3 rounded-md px-3 py-2"
                  >
                    <span className="text-muted-foreground min-w-0 flex-1 truncate text-[11px]">
                      {f.name}
                    </span>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <div className="flex gap-1">
                            {Array.from({ length: MAX_PIPS }, (_, i) => (
                              <button
                                key={i}
                                type="button"
                                aria-label={`${PIP_LABELS[i + 1]} focus`}
                                onClick={() =>
                                  onChange({
                                    ...params,
                                    fileWeights: { ...params.fileWeights, [f.name]: i + 1 },
                                  })
                                }
                                className={cn(
                                  "size-3 rounded-full border transition-all hover:scale-125",
                                  i >= pips && "border-muted-foreground/30 bg-transparent hover:border-muted-foreground/60"
                                )}
                                style={i < pips ? { borderColor: accentColor, backgroundColor: accentColor } : undefined}
                              />
                            ))}
                          </div>
                        }
                      />
                      <TooltipContent side="top" className="text-xs">
                        {PIP_LABELS[pips]} focus
                      </TooltipContent>
                    </Tooltip>
                  </div>
                )
              })}
            </div>
          </TooltipProvider>
          <p className="text-muted-foreground/60 text-[10px]">
            More dots = more questions from that file
          </p>
        </div>
      )}
    </div>
  )
}
