"use server"
import { rateLimit } from "@/lib/rate-limit"
import { z } from "zod"
import { requireUser } from "@/lib/auth"
import type { Message } from "@/lib/types"

export async function sendMessage(conversationId: string, body: string, attachmentPath?: string | null) {
  const { supabase, id } = await requireUser(["parent", "caregiver"])
  if (!(await rateLimit("message", 40, 60_000, id)).ok) return { error: "You're sending messages too quickly. Wait a moment." }
  const conv = z.uuid().parse(conversationId)
  const text = z.string().trim().max(4000).parse(body)
  if (!text && !attachmentPath) return { error: "Write a message first." }
  if (attachmentPath && !attachmentPath.startsWith(`private/message_attachment/${id}/`)) return { error: "Invalid attachment" }
  const { data, error } = await supabase
    .from("messages")
    .insert({ conversation_id: conv, sender_id: id, body: text, attachment_path: attachmentPath ?? null })
    .select("*")
    .single<Message>()
  if (error) return { error: error.message }
  return { message: data }
}
