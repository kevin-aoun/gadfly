import fs from "fs"
import path from "path"

const RESULTS_DIR = path.join(__dirname, "results")

export function saveResult(name: string, data: unknown) {
  if (!fs.existsSync(RESULTS_DIR)) fs.mkdirSync(RESULTS_DIR, { recursive: true })
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-")
  const file = path.join(RESULTS_DIR, `${name}_${timestamp}.json`)
  fs.writeFileSync(file, JSON.stringify(data, null, 2))
  console.log(`\nResults saved to ${file}`)
  return file
}

export function printTable(headers: string[], rows: (string | number)[][]) {
  const widths = headers.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => String(r[i]).length))
  )
  const sep = widths.map((w) => "─".repeat(w + 2)).join("┼")
  const fmt = (row: (string | number)[]) =>
    row.map((c, i) => ` ${String(c).padEnd(widths[i])} `).join("│")

  console.log(fmt(headers))
  console.log(sep)
  rows.forEach((r) => console.log(fmt(r)))
}

export function precisionRecall(
  predicted: string[],
  groundTruth: string[],
  matchFn?: (a: string, b: string) => boolean
): { precision: number; recall: number; f1: number; matched: string[]; missed: string[]; spurious: string[] } {
  const match = matchFn ?? defaultMatch
  const matched: string[] = []
  const remaining = [...groundTruth]

  for (const p of predicted) {
    const idx = remaining.findIndex((gt) => match(p, gt))
    if (idx !== -1) {
      matched.push(remaining[idx])
      remaining.splice(idx, 1)
    }
  }

  const precision = predicted.length > 0 ? matched.length / predicted.length : 0
  const recall = groundTruth.length > 0 ? matched.length / groundTruth.length : 0
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0

  return {
    precision,
    recall,
    f1,
    matched,
    missed: remaining, // ground truth items not found
    spurious: predicted.filter((p) => !groundTruth.some((gt) => match(p, gt))), // predicted items not in ground truth
  }
}

/** Fuzzy concept match — checks if two concept strings refer to the same thing */
function defaultMatch(a: string, b: string): boolean {
  const normalize = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim()
  const na = normalize(a)
  const nb = normalize(b)
  // Exact match
  if (na === nb) return true
  // One contains the other
  if (na.includes(nb) || nb.includes(na)) return true
  // Word overlap (Jaccard > 0.5)
  const wa = new Set(na.split(" "))
  const wb = new Set(nb.split(" "))
  const intersection = [...wa].filter((w) => wb.has(w)).length
  const union = new Set([...wa, ...wb]).size
  return intersection / union > 0.5
}
