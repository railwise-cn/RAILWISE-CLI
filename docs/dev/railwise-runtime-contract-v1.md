# RailWise Runtime Contract v1

## 目标

`@railwise/runtime-contract` 是 RailWise AI 桌面端 Kun Runtime 与 RAILWISE-CLI Runtime 之间的公共协议。第一阶段作为 RAILWISE-CLI 的独立 workspace package 维护，WorkWise 通过兼容层消费协议；首个稳定版本之后再评估拆分为独立仓库。

协议把 Thread、Turn、Item 和 Event 的产品语义固定下来。OpenCode 的 Session、Message、Part 继续作为 CLI 的内部存储模型，不能直接作为桌面端产品协议。

## 第一阶段范围

- 协议身份 `railwise.runtime`，版本 `1`
- Thread summary 与 detail
- Turn 状态、提示词、时间和 Item 列表
- 用户消息、助手文本、推理、工具调用、工具结果、审批、用户输入和错误 Item
- Thread、Turn、Item、增量、工具、错误和心跳 Event
- CLI 旧 Session 的只读映射

## CLI 兼容读取

RAILWISE-CLI 提供以下只读接口：

```text
GET /v1/threads
GET /v1/threads/:threadID
```

适配层从现有 SQLite 的 `session`、`message` 和 `part` 表读取数据，保留原始 Session ID 作为 Thread ID，并映射 workspace、project、parent、title、创建时间、更新时间、消息顺序、文本、推理和工具结果。

旧 `/session` API 保持不变。适配层不写入、不重排、不删除原始数据库数据。旧数据库没有统一 SSE 序号，因此历史详情的 `latestSeq` 为 `0`，后续实时事件接入时再增加事件重放能力。

## 当前限制

- 每条旧 Message 映射为一个只读 Turn，后续再按 user message 的 `parentID` 聚合完整执行 Turn。
- 审批、附件、compaction 和旧事件日志尚未完成字段级映射。
- `/v1/threads` 当前只读，CLI Runtime 的新建 Thread、Turn 写入和 WorkWise Runtime adapter 切换属于后续阶段。

## 验证

契约包与 CLI 适配层必须通过：

```bash
bun --cwd packages/railwise-runtime-contract test
bun --cwd packages/railwise-runtime-contract typecheck
bun --cwd packages/railwise test test/server/thread-compat.test.ts
bun --cwd packages/railwise typecheck
bun --cwd packages/sdk/js typecheck
```

Core API 路由变化后运行 `./packages/sdk/js/script/build.ts`，并把生成的 SDK 结果与改动一起审阅。
