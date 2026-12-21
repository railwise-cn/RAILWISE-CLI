import { z } from "zod"
import { RuntimeItem } from "./item"

export const RuntimeTurnStatus = z.enum(["queued", "running", "completed", "failed", "aborted"])
export type RuntimeTurnStatus = z.infer<typeof RuntimeTurnStatus>

export const RuntimeTurnMode = z.enum(["agent", "plan"])
export type RuntimeTurnMode = z.infer<typeof RuntimeTurnMode>

export const RuntimeTurn = z.object({
  id: z.string().min(1),
  threadId: z.string().min(1),
  status: RuntimeTurnStatus,
  prompt: z.string(),
  model: z.string().optional(),
  mode: RuntimeTurnMode.optional(),
  createdAt: z.string(),
  startedAt: z.string().optional(),
  finishedAt: z.string().optional(),
  items: z.array(RuntimeItem).default([]),
  error: z.string().optional(),
})
export type RuntimeTurn = z.infer<typeof RuntimeTurn>

export const StartTurnRequest = z.object({
  prompt: z.string().min(1),
  model: z.string().optional(),
  mode: RuntimeTurnMode.optional(),
  idempotencyKey: z.string().min(1).optional(),
})
export type StartTurnRequest = z.infer<typeof StartTurnRequest>
