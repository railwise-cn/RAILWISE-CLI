import { describe, expect, test } from "bun:test"
import {
  RAILWISE_RUNTIME_PROTOCOL,
  RAILWISE_RUNTIME_PROTOCOL_VERSION,
  RuntimeEvent,
  RuntimeProtocolSchema,
  RuntimeThread,
  RuntimeThreadSummary,
  RuntimeTurn,
} from "../src"
import { fixtureItem, fixtureThread, fixtureTurn } from "./fixtures"

describe("RailWise runtime contract", () => {
  test("pins the protocol identity and version", () => {
    const protocol = RuntimeProtocolSchema.parse({
      protocol: RAILWISE_RUNTIME_PROTOCOL,
      version: RAILWISE_RUNTIME_PROTOCOL_VERSION,
    })

    expect(protocol).toEqual({ protocol: "railwise.runtime", version: 1 })
    expect(() => RuntimeProtocolSchema.parse({ protocol: "opencode", version: 1 })).toThrow()
  })

  test("validates a thread with nested turns and items", () => {
    const thread = RuntimeThread.parse(fixtureThread)

    expect(thread.turns[0]?.items[0]?.kind).toBe("user_message")
    expect(RuntimeTurn.parse(fixtureTurn).id).toBe("turn-1")
  })

  test("keeps summaries lighter than thread details", () => {
    const summary = RuntimeThreadSummary.parse({
      ...fixtureThread,
      messageCount: 1,
      preview: fixtureTurn.prompt,
    })

    expect(summary.messageCount).toBe(1)
    expect("turns" in summary).toBe(false)
  })

  test("validates replayable item and lifecycle events", () => {
    const itemEvent = RuntimeEvent.parse({
      seq: 1,
      timestamp: fixtureItem.createdAt,
      threadId: fixtureItem.threadId,
      turnId: fixtureItem.turnId,
      itemId: fixtureItem.id,
      kind: "item_created",
      item: fixtureItem,
    })
    const heartbeat = RuntimeEvent.parse({
      seq: 2,
      timestamp: fixtureItem.createdAt,
      threadId: fixtureItem.threadId,
      kind: "heartbeat",
    })

    expect(itemEvent.kind).toBe("item_created")
    expect(heartbeat.kind).toBe("heartbeat")
    expect(() => RuntimeEvent.parse({ ...heartbeat, kind: "unknown" })).toThrow()
  })
})
