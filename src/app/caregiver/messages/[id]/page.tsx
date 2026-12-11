import type { Metadata } from "next"
import { Inbox } from "@/components/shared/inbox"

export const metadata: Metadata = { title: "Conversation" }

export default async function CaregiverConversation({ params }: PageProps<"/caregiver/messages/[id]">) {
  const { id } = await params
  return <Inbox base="/caregiver/messages" conversationId={id} />
}
