import { describe, expect, test } from "bun:test"
import path from "path"
import { Instance } from "../../src/project/instance"
import { Session } from "../../src/session"
import { Server } from "../../src/server/server"
import { Log } from "../../src/util/log"
import { sessionToThreadDetail, sessionToThreadSummary } from "../../src/server/routes/thread-compat"
import { Identifier } from "../../src/id/id"
import type { MessageV2 } from "../../src/session/message-v2"

const projectRoot = path.join(__dirname, "../..")
Log.init({ print: false })

describe("v1 thread compatibility adapter", () => {
  async function writeUser(sessionID: string, value: string) {
    const message = await Session.updateMessage({
      id: Identifier.ascending("message"),
      sessionID,
      role: "user",
      agent: "default",
      model: { providerID: "test", modelID: "test" },
      time: { created: Date.now() },
    })
    await Session.updatePart({
      id: Identifier.ascending("part"),
      sessionID,
      messageID: message.id,
      type: "text",
      text: value,
    })
    return message
  }

  async function writeAssistant(sessionID: string, parentID: string, value: string) {
    const message = await Session.updateMessage({
      id: Identifier.ascending("message"),
      sessionID,
      role: "assistant",
      mode: "build",
      agent: "default",
      path: { cwd: projectRoot, root: projectRoot },
      cost: 0,
      tokens: { total: 0, input: 0, output: 0, reasoning: 0, cache: { read: 0, write: 0 } },
      modelID: "test",
      providerID: "test",
      parentID,
      time: { created: Date.now(), completed: Date.now() },
      finish: "end_turn",
    } satisfies MessageV2.Assistant)
    await Session.updatePart({
      id: Identifier.ascending("part"),
      sessionID,
      messageID: message.id,
      type: "text",
      text: value,
    })
    return message
  }

  test("maps a legacy session summary to a thread summary", async () => {
    await Instance.provide({
      directory: projectRoot,
      fn: async () => {
        const session = await Session.create({ title: "legacy thread summary" })
        try {
          const thread = sessionToThreadSummary(session)
          expect(thread).toMatchObject({
            id: session.id,
            title: session.title,
            workspace: projectRoot,
            projectId: session.projectID,
            mode: "agent",
            relation: "primary",
            status: "idle",
          })
          expect(thread.createdAt).toBe(new Date(session.time.created).toISOString())
        } finally {
          await Session.remove(session.id)
        }
      },
    })
  })

  test("lists and reads legacy sessions through /v1/threads", async () => {
    await Instance.provide({
      directory: projectRoot,
      fn: async () => {
        const session = await Session.create({ title: "legacy thread endpoint" })
        try {
          const app = Server.App()
          const listed = await app.request("/v1/threads?limit=20&include_archived=false")
          expect(listed.status).toBe(200)
          const list = (await listed.json()) as { threads: Array<Record<string, unknown>> }
          expect(list.threads).toContainEqual({
            id: session.id,
            title: session.title,
            workspace: projectRoot,
            model: "unknown",
            mode: "agent",
            status: "idle",
            relation: "primary",
            projectId: session.projectID,
            createdAt: new Date(session.time.created).toISOString(),
            updatedAt: new Date(session.time.updated).toISOString(),
          })

          const detail = await app.request(`/v1/threads/${session.id}`)
          expect(detail.status).toBe(200)
          const body = (await detail.json()) as {
            id: string
            turns: unknown[]
            conversationItems: unknown[]
            latestSeq: number
          }
          expect(body).toMatchObject({ id: session.id, turns: [], conversationItems: [], latestSeq: 0 })
        } finally {
          await Session.remove(session.id)
        }
      },
    })
  })

  test("maps an empty session detail without inventing a turn", async () => {
    await Instance.provide({
      directory: projectRoot,
      fn: async () => {
        const session = await Session.create({ title: "empty legacy session" })
        try {
          const detail = await sessionToThreadDetail(session)
          expect(detail.turns).toEqual([])
          expect(detail.messageCount).toBe(0)
          expect(detail.preview).toBeUndefined()
          expect(detail.model).toBe("unknown")
        } finally {
          await Session.remove(session.id)
        }
      },
    })
  })

  test("maps legacy user and assistant messages into ordered turns and items", async () => {
    await Instance.provide({
      directory: projectRoot,
      fn: async () => {
        const session = await Session.create({ title: "legacy populated session" })
        try {
          const user = await writeUser(session.id, "hello from history")
          await writeAssistant(session.id, user.id, "answer from history")
          const detail = await sessionToThreadDetail(session)
          expect(detail.turns).toHaveLength(2)
          expect(detail.turns.flatMap((entry) => entry.items).map((entry) => entry.kind)).toEqual([
            "user_message",
            "assistant_text",
          ])
          expect(detail.turns[0]?.prompt).toBe("hello from history")
          expect(detail.turns[1]?.model).toBe("test/test")
          expect(detail.preview).toBe("answer from history")
          expect(detail.messageCount).toBe(2)
        } finally {
          await Session.remove(session.id)
        }
      },
    })
  })
})
