import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const souls = sqliteTable("souls", {
  id: text("id").primaryKey(), // uuid
  name: text("name").notNull(),
  subtitle: text("subtitle"),
  description: text("description"),
  prompt: text("prompt").notNull(),
  hints: integer("hints").notNull().default(3),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(), // uuid
  topic: text("topic").notNull(),
  soulId: text("soul_id").references(() => souls.id),
  soulPrompt: text("soul_prompt").notNull(),
  hints: integer("hints").notNull().default(3),
  startedAt: integer("started_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  endedAt: integer("ended_at", { mode: "timestamp_ms" }),
});

export const transcripts = sqliteTable("transcripts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: text("session_id")
    .notNull()
    .references(() => sessions.id),
  role: text("role").notNull(), // 'ai' | 'student'
  content: text("content").notNull(),
  timestamp: integer("timestamp", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const checklists = sqliteTable("checklists", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => sessions.id),
  concept: text("concept").notNull(),
  claim: text("claim").notNull(),
  claims: text("claims").notNull().default("[]"), // JSON array of boolean sub-claims
  bloomLevel: text("bloom_level").notNull(),
  source: text("source"),
  status: real("status").notNull().default(-1), // -1=ungraded, 0=weak, 0.5=partial, 1=strong
  needsReview: integer("needs_review", { mode: "boolean" }).notNull().default(false),
  hintsUsed: integer("hints_used").notNull().default(0),
  claimResults: text("claim_results"), // JSON: [{ claim: string, met: boolean }] — populated after grading
  gradeReason: text("grade_reason"), // 1-sentence grader explanation
});
