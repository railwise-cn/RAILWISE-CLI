import { Hono } from "hono"
import z from "zod"
import { describeRoute, resolver, validator } from "hono-openapi"
import type { RuntimeItem, RuntimeTurn } from "@railwise/runtime-contract"
import { RuntimeThreadDetail, RuntimeThreadSummary } from "@railwise/runtime-contract"
import { MessageV2 } from "../../session/message-v2"
import { Session } from "../../session"

const Bool = z.preprocess((value) => {
  if (typeof value !== "string") return value
  if (["1", "true", "yes", "on"].includes(value.trim().toLowerCase())) return true
  if (["0", "false", "no", "off"].includes(value.trim().toLowerCase())) return false
  return value
}, z.boolean())

const Query = z.object({
  limit: z.coerce.number().int().positive().max(500).optional(),
  search: z.string().optional(),
  include_archived: Bool.optional(),
  archived_only: Bool.optional(),
  directory: z.string().optional(),
})

export type ThreadItem = RuntimeItem
export type ThreadTurn = RuntimeTurn
export type ThreadSummary = RuntimeThreadSummary
export type ThreadDetail = RuntimeThreadDetail

function iso(value: number | undefined): string {
  return new Date(value ?? Date.now()).toISOString()
}

function model(messages: MessageV2.WithParts[]): string {
  const message = [...messages].reverse().find((item) => item.info.role === "assistant")
  if (!message || message.info.role !== "assistant") return "unknown"
  return `${message.info.providerID}/${message.info.modelID}`
}

function text(parts: MessageV2.Part[]): string {
  return parts
    .filter((part): part is MessageV2.TextPart => part.type === "text")
    .map((part) => part.text)
    .join("\n")
    .trim()
}

function item(message: MessageV2.WithParts, part: MessageV2.Part, turnId: string): ThreadItem[] {
  const createdAt = iso(message.info.time.created)
  const finishedAt =
    message.info.role === "assistant" && message.info.time.completed ? iso(message.info.time.completed) : createdAt
  const base = {
    turnId,
    threadId: message.info.sessionID,
    status: "completed" as const,
    createdAt,
    finishedAt,
  }

  if (part.type === "text") {
    if (message.info.role === "user") {
      return [{ ...base, id: part.id, role: "user", kind: "user_message", text: part.text }]
    }
    return [{ ...base, id: part.id, role: "assistant", kind: "assistant_text", text: part.text }]
  }
  if (part.type === "reasoning") {
    return [{ ...base, id: part.id, role: "assistant", kind: "assistant_reasoning", text: part.text }]
  }
  if (part.type !== "tool") return []

  const call = {
    ...base,
    id: part.id,
    role: "assistant" as const,
    kind: "tool_call" as const,
    toolName: part.tool,
    callId: part.callID,
    toolKind: "tool_call" as const,
    arguments: part.state.input,
  }
  if (part.state.status !== "completed" && part.state.status !== "error") return [call]
  const output = part.state.status === "completed" ? part.state.output : part.state.error
  return [
    call,
    {
      ...base,
      id: `${part.id}:result`,
      role: "tool" as const,
      kind: "tool_result",
      toolName: part.tool,
      callId: part.callID,
      toolKind: "tool_call" as const,
      output,
      isError: part.state.status === "error",
    },
  ]
}

function turn(message: MessageV2.WithParts, threadId: string): ThreadTurn {
  const id = `turn_${message.info.id}`
  const createdAt = iso(message.info.time.created)
  const finishedAt =
    message.info.role === "assistant" && message.info.time.completed ? iso(message.info.time.completed) : createdAt
  const failed = message.info.role === "assistant" && !!message.info.error
  const items = message.parts.flatMap((part) => item(message, part, id))
  const prompt = message.info.role === "user" ? text(message.parts) : ""
  return {
    id,
    threadId,
    status: failed ? "failed" : "completed",
    prompt,
    ...(message.info.role === "assistant" ? { model: `${message.info.providerID}/${message.info.modelID}` } : {}),
    createdAt,
    startedAt: createdAt,
    finishedAt,
    items,
    ...(failed && message.info.role === "assistant"
      ? {
          error:
            "data" in message.info.error! && typeof message.info.error.data.message === "string"
              ? message.info.error.data.message
              : "session message failed",
        }
      : {}),
  }
}

export function sessionToThreadSummary(
  session: Session.Info,
  options: { messageCount?: number; preview?: string } = {},
): ThreadSummary {
  return {
    id: session.id,
    title: session.title,
    workspace: session.directory,
    model: "unknown",
    mode: "agent",
    status: session.time.archived ? "archived" : "idle",
    relation: session.parentID ? "fork" : "primary",
    ...(session.parentID ? { parentThreadId: session.parentID } : {}),
    projectId: session.projectID,
    createdAt: iso(session.time.created),
    updatedAt: iso(session.time.updated),
    ...(options.messageCount === undefined ? {} : { messageCount: options.messageCount }),
    ...(options.preview ? { preview: options.preview } : {}),
  }
}

export async function sessionToThreadDetail(session: Session.Info): Promise<ThreadDetail> {
  const messages = await Session.messages({ sessionID: session.id })
  const turns = messages.map((message) => turn(message, session.id))
  const summary = sessionToThreadSummary(session, {
    messageCount: messages.length,
    preview: messages.length > 0 ? text(messages.at(-1)?.parts ?? []) : undefined,
  })
  return { ...summary, model: model(messages), turns, conversationItems: [], latestSeq: 0 }
}

export const ThreadCompatRoutes = () =>
  new Hono()
    .get(
      "/",
      describeRoute({
        summary: "List compatible threads",
        description: "Read legacy OpenCode sessions as RailWise runtime thread summaries.",
        operationId: "thread.list",
        responses: {
          200: {
            description: "Thread summaries",
            content: { "application/json": { schema: resolver(z.object({ threads: RuntimeThreadSummary.array() })) } },
          },
        },
      }),
      validator("query", Query),
      async (c) => {
        const query = c.req.valid("query")
        const sessions = [
          ...Session.list({
            directory: query.directory,
            search: query.search,
            limit: query.limit,
          }),
        ].filter((session) =>
          query.archived_only ? !!session.time.archived : query.include_archived ? true : !session.time.archived,
        )
        return c.json({ threads: sessions.map((session) => sessionToThreadSummary(session)) })
      },
    )
    .get(
      "/:threadID",
      describeRoute({
        summary: "Get compatible thread",
        description: "Read a legacy OpenCode session as a RailWise runtime thread detail.",
        operationId: "thread.get",
        responses: {
          200: {
            description: "Thread detail",
            content: { "application/json": { schema: resolver(RuntimeThreadDetail) } },
          },
        },
      }),
      async (c) => {
        const threadID = c.req.param("threadID")
        const session = await Session.get(threadID)
        return c.json(await sessionToThreadDetail(session))
      },
    )
