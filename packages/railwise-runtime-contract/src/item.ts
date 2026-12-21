import { z } from "zod"

export const RuntimeItemRole = z.enum(["user", "assistant", "system", "tool"])
export type RuntimeItemRole = z.infer<typeof RuntimeItemRole>

export const RuntimeItemStatus = z.enum(["pending", "running", "completed", "failed", "aborted"])
export type RuntimeItemStatus = z.infer<typeof RuntimeItemStatus>

export const RuntimeItemBase = z.object({
  id: z.string().min(1),
  threadId: z.string().min(1),
  turnId: z.string().min(1),
  role: RuntimeItemRole,
  status: RuntimeItemStatus,
  createdAt: z.string(),
  finishedAt: z.string().optional(),
})

export const UserMessageItem = RuntimeItemBase.extend({
  kind: z.literal("user_message"),
  role: z.literal("user"),
  text: z.string(),
  displayText: z.string().optional(),
  attachmentIds: z.array(z.string().min(1)).optional(),
})
export type UserMessageItem = z.infer<typeof UserMessageItem>

export const AssistantTextItem = RuntimeItemBase.extend({
  kind: z.literal("assistant_text"),
  role: z.literal("assistant"),
  text: z.string(),
})
export type AssistantTextItem = z.infer<typeof AssistantTextItem>

export const AssistantReasoningItem = RuntimeItemBase.extend({
  kind: z.literal("assistant_reasoning"),
  role: z.literal("assistant"),
  text: z.string(),
})
export type AssistantReasoningItem = z.infer<typeof AssistantReasoningItem>

export const ToolCallItem = RuntimeItemBase.extend({
  kind: z.literal("tool_call"),
  role: z.literal("assistant"),
  toolName: z.string().min(1),
  callId: z.string().min(1),
  toolKind: z.enum(["tool_call", "command_execution", "file_change"]).default("tool_call"),
  arguments: z.record(z.string(), z.unknown()),
  summary: z.string().optional(),
})
export type ToolCallItem = z.infer<typeof ToolCallItem>

export const ToolResultItem = RuntimeItemBase.extend({
  kind: z.literal("tool_result"),
  role: z.literal("tool"),
  toolName: z.string().min(1),
  callId: z.string().min(1),
  toolKind: z.enum(["tool_call", "command_execution", "file_change"]).default("tool_call"),
  output: z.unknown(),
  isError: z.boolean().default(false),
})
export type ToolResultItem = z.infer<typeof ToolResultItem>

export const ApprovalItem = RuntimeItemBase.extend({
  kind: z.literal("approval"),
  role: z.literal("system"),
  approvalId: z.string().min(1),
  toolName: z.string().min(1),
  summary: z.string(),
  status: z.enum(["pending", "allowed", "denied", "expired"]),
})
export type ApprovalItem = z.infer<typeof ApprovalItem>

export const UserInputItem = RuntimeItemBase.extend({
  kind: z.literal("user_input"),
  role: z.literal("system"),
  inputId: z.string().min(1),
  prompt: z.string(),
  questions: z
    .array(
      z.object({
        id: z.string().min(1),
        question: z.string().min(1),
        options: z.array(z.object({ label: z.string().min(1), description: z.string() })),
      }),
    )
    .default([]),
})
export type UserInputItem = z.infer<typeof UserInputItem>

export const ErrorItem = RuntimeItemBase.extend({
  kind: z.literal("error"),
  role: z.literal("system"),
  message: z.string(),
  code: z.string().optional(),
  details: z.unknown().optional(),
})
export type ErrorItem = z.infer<typeof ErrorItem>

export const RuntimeItem = z.discriminatedUnion("kind", [
  UserMessageItem,
  AssistantTextItem,
  AssistantReasoningItem,
  ToolCallItem,
  ToolResultItem,
  ApprovalItem,
  UserInputItem,
  ErrorItem,
])
export type RuntimeItem = z.infer<typeof RuntimeItem>
export type RuntimeItemKind = RuntimeItem["kind"]
