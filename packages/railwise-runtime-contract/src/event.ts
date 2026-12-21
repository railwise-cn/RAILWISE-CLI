import { z } from "zod"
import { RuntimeItem } from "./item"

export const RuntimeEventBase = z.object({
  seq: z.number().int().nonnegative(),
  timestamp: z.string(),
  threadId: z.string().min(1),
  turnId: z.string().min(1).optional(),
  itemId: z.string().min(1).optional(),
})

export const ThreadEvent = RuntimeEventBase.extend({
  kind: z.enum(["thread_created", "thread_updated"]),
  title: z.string().optional(),
  status: z.string().optional(),
})

export const TurnEvent = RuntimeEventBase.extend({
  kind: z.enum(["turn_started", "turn_completed", "turn_failed", "turn_aborted"]),
  status: z.string().optional(),
  reason: z.string().optional(),
  message: z.string().optional(),
})

export const ItemEvent = RuntimeEventBase.extend({
  kind: z.enum(["item_created", "item_updated", "item_completed"]),
  item: RuntimeItem,
})

export const DeltaEvent = RuntimeEventBase.extend({
  kind: z.enum(["assistant_text_delta", "assistant_reasoning_delta"]),
  delta: z.string(),
})

export const ToolEvent = RuntimeEventBase.extend({
  kind: z.enum(["tool_call_started", "tool_call_finished"]),
  callId: z.string().min(1),
  toolName: z.string().min(1),
  output: z.unknown().optional(),
  isError: z.boolean().optional(),
})

export const ErrorEvent = RuntimeEventBase.extend({
  kind: z.literal("error"),
  message: z.string(),
  code: z.string().optional(),
  details: z.unknown().optional(),
})

export const HeartbeatEvent = RuntimeEventBase.extend({
  kind: z.literal("heartbeat"),
})

export const RuntimeEvent = z.discriminatedUnion("kind", [
  ThreadEvent,
  TurnEvent,
  ItemEvent,
  DeltaEvent,
  ToolEvent,
  ErrorEvent,
  HeartbeatEvent,
])
export type RuntimeEvent = z.infer<typeof RuntimeEvent>
export type RuntimeEventKind = RuntimeEvent["kind"]
