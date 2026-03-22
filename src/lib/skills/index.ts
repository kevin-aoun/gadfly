import { readFileSync } from "fs"
import { join } from "path"

const skillsDir = join(process.cwd(), "src/lib/skills")

/**
 * Load a skill (markdown prompt) by path.
 * Supports subdirectories: loadSkill("personas/soul"), loadSkill("grading/grader-claims")
 */
export function loadSkill(name: string): string {
  return readFileSync(join(skillsDir, `${name}.md`), "utf-8").trim()
}
