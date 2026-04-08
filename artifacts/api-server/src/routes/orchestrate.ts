import { Router } from "express";
import { db, orchestrationRunsTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { RunOrchestrationBody } from "@workspace/api-zod";

const router = Router();

interface LogEntry {
  timestamp: string;
  level: "info" | "success" | "error" | "warn";
  message: string;
  cloud: string | null;
}

function makeLog(level: LogEntry["level"], message: string, cloud: string | null = null): LogEntry {
  return {
    timestamp: new Date().toISOString(),
    level,
    message,
    cloud,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function simulateCloud(cloudName: string, logs: LogEntry[]): Promise<boolean> {
  logs.push(makeLog("info", `Connecting to ${cloudName}...`, cloudName));
  await sleep(200 + Math.random() * 300);

  const success = Math.random() > 0.45;

  if (success) {
    logs.push(makeLog("success", `${cloudName} task execution succeeded`, cloudName));
  } else {
    logs.push(makeLog("error", `${cloudName} task execution failed`, cloudName));
  }

  return success;
}

async function runOrchestration(taskName: string): Promise<{
  success: boolean;
  completedBy: string | null;
  logs: LogEntry[];
  totalAttempts: number;
  durationMs: number;
}> {
  const logs: LogEntry[] = [];
  const startTime = Date.now();
  let totalAttempts = 0;
  const maxRetries = 2;

  const clouds = ["AWS", "Azure", "GCP"];

  logs.push(makeLog("info", `Starting orchestration workflow for task: "${taskName}"`, null));
  logs.push(makeLog("info", `Strategy: AWS first, failover to Azure, then GCP (${maxRetries} retries each)`, null));

  for (const cloud of clouds) {
    logs.push(makeLog("info", `--- Trying ${cloud} ---`, cloud));

    let cloudSuccess = false;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      totalAttempts++;
      logs.push(makeLog("info", `${cloud} attempt ${attempt}/${maxRetries}`, cloud));

      cloudSuccess = await simulateCloud(cloud, logs);

      if (cloudSuccess) {
        break;
      }

      if (attempt < maxRetries) {
        logs.push(makeLog("warn", `${cloud} failed on attempt ${attempt}. Retrying...`, cloud));
        await sleep(150);
      }
    }

    if (cloudSuccess) {
      logs.push(makeLog("success", `Task "${taskName}" completed successfully on ${cloud}`, null));
      const durationMs = Date.now() - startTime;
      return { success: true, completedBy: cloud, logs, totalAttempts, durationMs };
    }

    logs.push(makeLog("warn", `${cloud} exhausted all ${maxRetries} retries. Failing over...`, cloud));

    if (cloud !== clouds[clouds.length - 1]) {
      const nextCloud = clouds[clouds.indexOf(cloud) + 1];
      logs.push(makeLog("info", `Switching to ${nextCloud}`, null));
    }
  }

  logs.push(makeLog("error", `All cloud providers failed. Task "${taskName}" could not be completed.`, null));
  const durationMs = Date.now() - startTime;
  return { success: false, completedBy: null, logs, totalAttempts, durationMs };
}

router.post("/orchestrate", async (req, res) => {
  const parsed = RunOrchestrationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error });
    return;
  }

  const { taskName } = parsed.data;

  const result = await runOrchestration(taskName);

  await db.insert(orchestrationRunsTable).values({
    taskName,
    success: result.success,
    completedBy: result.completedBy,
    totalAttempts: result.totalAttempts,
    durationMs: result.durationMs,
    logs: result.logs,
  });

  res.json({
    success: result.success,
    taskName,
    completedBy: result.completedBy,
    logs: result.logs,
    totalAttempts: result.totalAttempts,
    durationMs: result.durationMs,
  });
});

router.get("/orchestrate/history", async (_req, res) => {
  const runs = await db
    .select({
      id: orchestrationRunsTable.id,
      taskName: orchestrationRunsTable.taskName,
      success: orchestrationRunsTable.success,
      completedBy: orchestrationRunsTable.completedBy,
      totalAttempts: orchestrationRunsTable.totalAttempts,
      durationMs: orchestrationRunsTable.durationMs,
      createdAt: orchestrationRunsTable.createdAt,
    })
    .from(orchestrationRunsTable)
    .orderBy(desc(orchestrationRunsTable.createdAt))
    .limit(20);

  res.json(
    runs.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

export default router;
