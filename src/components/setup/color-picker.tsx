"use client"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export const COLOR_PRESETS: { name: string; colors: [string, string] }[] = [
  { name: "Emerald", colors: ["#10b981", "#34d399"] },
  { name: "Indigo", colors: ["#6366f1", "#8b5cf6"] },
  { name: "Rose", colors: ["#f43f5e", "#fb7185"] },
  { name: "Amber", colors: ["#f59e0b", "#fbbf24"] },
  { name: "Cyan", colors: ["#06b6d4", "#22d3ee"] },
  { name: "Fuchsia", colors: ["#d946ef", "#e879f9"] },
  { name: "Sunset", colors: ["#f97316", "#ec4899"] },
  { name: "Forest", colors: ["#16a34a", "#facc15"] },
  { name: "Ocean", colors: ["#2563eb", "#06b6d4"] },
  { name: "Crimson", colors: ["#dc2626", "#fafafa"] },
]

export const DEFAULT_ACCENT: [string, string] = ["#10b981", "#34d399"]

interface AccentColorPickerProps {
  colors: [string, string]
  onChange: (colors: [string, string]) => void
  className?: string
}

export function AccentColorPicker({ colors, onChange, className }: AccentColorPickerProps) {
  return (
    <div className={cn("space-y-3", className)}>
      {/* Preset circles */}
      <div>
        <p className="text-muted-foreground mb-2 text-[10px] font-medium uppercase tracking-wider">
          Presets
        </p>
        <div className="flex flex-wrap gap-1.5">
          {COLOR_PRESETS.map((preset) => (
            <button
              type="button"
              key={preset.name}
              onClick={() => onChange(preset.colors)}
              className={cn(
                "size-7 rounded-full ring-1 ring-white/10 transition-transform hover:scale-110",
                colors[0] === preset.colors[0] && colors[1] === preset.colors[1]
                  ? "ring-2 ring-white/40 scale-110"
                  : ""
              )}
              style={{
                background: `linear-gradient(135deg, ${preset.colors[0]} 50%, ${preset.colors[1]} 50%)`,
              }}
              title={preset.name}
            />
          ))}
        </div>
      </div>

      {/* Custom hex inputs */}
      <div>
        <p className="text-muted-foreground mb-2 text-[10px] font-medium uppercase tracking-wider">
          Custom
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div className="relative">
              <div
                className="size-7 rounded-full ring-1 ring-white/10"
                style={{ backgroundColor: colors[0] }}
              />
              <input
                type="color"
                title="Pick primary color"
                value={colors[0]}
                onChange={(e) => onChange([e.target.value, colors[1]])}
                className="absolute inset-0 cursor-pointer rounded-full opacity-0"
              />
            </div>
            <Input
              value={colors[0]}
              onChange={(e) => {
                const v = e.target.value
                if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onChange([v, colors[1]])
              }}
              className="h-7 flex-1 font-mono text-xs uppercase"
              maxLength={7}
              spellCheck={false}
            />
            <span className="text-muted-foreground text-[10px]">Primary</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <div
                className="size-7 rounded-full ring-1 ring-white/10"
                style={{ backgroundColor: colors[1] }}
              />
              <input
                type="color"
                title="Pick secondary color"
                value={colors[1]}
                onChange={(e) => onChange([colors[0], e.target.value])}
                className="absolute inset-0 cursor-pointer rounded-full opacity-0"
              />
            </div>
            <Input
              value={colors[1]}
              onChange={(e) => {
                const v = e.target.value
                if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onChange([colors[0], v])
              }}
              className="h-7 flex-1 font-mono text-xs uppercase"
              maxLength={7}
              spellCheck={false}
            />
            <span className="text-muted-foreground text-[10px]">Secondary</span>
          </div>
        </div>
      </div>
    </div>
  )
}
