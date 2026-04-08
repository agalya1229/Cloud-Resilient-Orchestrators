import { pgTable, serial, text, boolean, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const orchestrationRunsTable = pgTable("orchestration_runs", {
  id: serial("id").primaryKey(),
  taskName: text("task_name").notNull(),
  success: boolean("success").notNull(),
  completedBy: text("completed_by"),
  totalAttempts: integer("total_attempts").notNull().default(0),
  durationMs: integer("duration_ms").notNull().default(0),
  logs: jsonb("logs").notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOrchestrationRunSchema = createInsertSchema(orchestrationRunsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertOrchestrationRun = z.infer<typeof insertOrchestrationRunSchema>;
export type OrchestrationRun = typeof orchestrationRunsTable.$inferSelect;
