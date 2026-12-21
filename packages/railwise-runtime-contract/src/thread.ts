import { z } from "zod"
import { RuntimeTurn } from "./turn"
import { RuntimeItem } from "./item"

export const RuntimeThreadStatus = z.enum(["idle", "running", "archived", "deleted"])
export type RuntimeThreadStatus = z.infer<typeof RuntimeThreadStatus>

export const RuntimeThreadMode = z.enum(["agent", "plan"])
export type RuntimeThreadMode = z.infer<typeof RuntimeThreadMode>

export const RuntimeThreadDomain = z.enum(["code", "write", "design", "engineering", "flow", "claw"])
export type RuntimeThreadDomain = z.infer<typeof RuntimeThreadDomain>

export const RuntimeThread = z.object({
  id: z.string().min(1),
  title: z.string(),
  workspace: z.string().min(1),
  model: z.string().min(1),
  mode: RuntimeThreadMode,
  status: RuntimeThreadStatus,
  domain: RuntimeThreadDomain.optional(),
  projectId: z.string().min(1).optional(),
  parentThreadId: z.string().min(1).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  relation: z.enum(["primary", "fork", "side"]).default("primary"),
  messageCount: z.number().int().nonnegative().optional(),
  preview: z.string().optional(),
  turns: z.array(RuntimeTurn).default([]),
})
export type RuntimeThread = z.infer<typeof RuntimeThread>

export const RuntimeThreadSummary = RuntimeThread.omit({ turns: true }).extend({
  messageCount: z.number().int().nonnegative().optional(),
  preview: z.string().optional(),
})
export type RuntimeThreadSummary = z.infer<typeof RuntimeThreadSummary>

export const RuntimeThreadDetail = RuntimeThread.extend({
  conversationItems: z.array(RuntimeItem).default([]),
  latestSeq: z.number().int().nonnegative().default(0),
})
export type RuntimeThreadDetail = z.infer<typeof RuntimeThreadDetail>

export const CreateThreadRequest = z.object({
  title: z.string().optional(),
  workspace: z.string().min(1),
  model: z.string().min(1),
  mode: RuntimeThreadMode.default("agent"),
  domain: RuntimeThreadDomain.optional(),
  projectId: z.string().min(1).optional(),
})
export type CreateThreadRequest = z.infer<typeof CreateThreadRequest>
