/**
 * Run all evals sequentially and produce a combined summary.
 *
 * Usage: npx tsx evals/run-all.ts [--model <llm-model>] [--grader-model <grader-model>]
 */

import { execSync } from "child_process"
import path from "path"

const args = process.argv.slice(2)
const modelFlag = args.indexOf("--model")
const graderFlag = args.indexOf("--grader-model")

const llmModel = modelFlag !== -1 ? args[modelFlag + 1] : undefined
const graderModel = graderFlag !== -1 ? args[graderFlag + 1] : undefined

const root = path.join(__dirname, "..")

function run(script: string, extraArgs: string[] = []) {
  const cmd = `node --env-file=.env.local --import tsx ${script} ${extraArgs.join(" ")}`
  console.log(`\n${"=".repeat(60)}`)
  console.log(`Running: ${cmd}`)
  console.log("=".repeat(60) + "\n")
  execSync(cmd, { cwd: root, stdio: "inherit", env: { ...process.env } })
}

try {
  // 1. Rubric generator eval
  const rubricArgs: string[] = []
  if (llmModel) rubricArgs.push("--model", llmModel)
  run("evals/eval-rubric.ts", rubricArgs)

  // 2. Grader accuracy eval
  const graderArgs: string[] = []
  if (graderModel) graderArgs.push("--model", graderModel)
  run("evals/eval-grader.ts", graderArgs)

  // 3. Consistency eval
  const consistencyArgs: string[] = ["--runs", "3"]
  if (graderModel) consistencyArgs.push("--model", graderModel)
  run("evals/eval-consistency.ts", consistencyArgs)

  console.log("\n" + "=".repeat(60))
  console.log("All evals complete. Results saved in evals/results/")
  console.log("=".repeat(60))
} catch (err) {
  console.error("\nEval run failed:", err)
  process.exit(1)
}
