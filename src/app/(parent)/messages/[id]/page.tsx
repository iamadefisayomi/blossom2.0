import type { Metadata } from "next"
import { Inbox } from "@/components/shared/inbox"

export const metadata: Metadata = { title: "Conversation" }

export default async function ConversationPage({ params }: PageProps<"/messages/[id]">) {
  const { id } = await params
  return <Inbox base="/messages" conversationId={id} />
}
