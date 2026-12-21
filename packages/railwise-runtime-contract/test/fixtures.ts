import type { RuntimeItem, RuntimeThread, RuntimeTurn } from "../src"

export const fixtureItem: RuntimeItem = {
  id: "item-1",
  threadId: "thread-1",
  turnId: "turn-1",
  role: "user",
  status: "completed",
  kind: "user_message",
  text: "检查本周监测数据",
  createdAt: "2026-08-14T00:00:00.000Z",
}

export const fixtureTurn: RuntimeTurn = {
  id: "turn-1",
  threadId: "thread-1",
  status: "completed",
  prompt: fixtureItem.text,
  createdAt: fixtureItem.createdAt,
  finishedAt: fixtureItem.createdAt,
  items: [fixtureItem],
}

export const fixtureThread: RuntimeThread = {
  id: "thread-1",
  title: "监测数据检查",
  workspace: "/tmp/project",
  model: "railwise/default",
  mode: "agent",
  status: "idle",
  relation: "primary",
  domain: "engineering",
  createdAt: fixtureItem.createdAt,
  updatedAt: fixtureItem.createdAt,
  turns: [fixtureTurn],
}
