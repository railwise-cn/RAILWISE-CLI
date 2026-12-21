import { z } from "zod"

export const RAILWISE_RUNTIME_PROTOCOL = "railwise.runtime"
export const RAILWISE_RUNTIME_PROTOCOL_VERSION = 1

export const RuntimeProtocolSchema = z.object({
  protocol: z.literal(RAILWISE_RUNTIME_PROTOCOL),
  version: z.literal(RAILWISE_RUNTIME_PROTOCOL_VERSION),
})
export type RuntimeProtocol = z.infer<typeof RuntimeProtocolSchema>

export const RuntimeProtocolVersion = z.literal(RAILWISE_RUNTIME_PROTOCOL_VERSION)
export type RuntimeProtocolVersion = z.infer<typeof RuntimeProtocolVersion>
