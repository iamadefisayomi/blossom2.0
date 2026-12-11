import Link from "next/link"
import { notFound } from "next/navigation"
import { MessagesSquare } from "lucide-react"
import { EmptyState, Panel, PersonAvatar } from "@/components/blossom/ui"
import { Chat } from "@/components/shared/chat"
import { requireUser } from "@/lib/auth"
import { currentZone, dateTime } from "@/lib/format"
import { PROFILE_COLUMNS, type Message, type Profile } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Inbox + conversation for both parents and caregivers. */
export async function Inbox({ base, conversationId }: { base: "/messages" | "/caregiver/messages"; conversationId?: string }) {
  const role = base === "/messages" ? "parent" : "caregiver"
  const { supabase, id, profile } = await requireUser([role])
  const { data: convs } = await supabase
    .from("conversations")
    .select("id, parent_id, caregiver_id, last_message_at")
    .eq(role === "parent" ? "parent_id" : "caregiver_id", id)
    .order("last_message_at", { ascending: false })
  const list = convs ?? []
  const otherIds = list.map((c) => (role === "parent" ? c.caregiver_id : c.parent_id))
  const { data: others } = otherIds.length ? await supabase.from("profiles").select(PROFILE_COLUMNS).in("id", otherIds) : { data: [] }
  const byId = Object.fromEntries(((others ?? []) as Profile[]).map((p) => [p.id, p]))

  const active = conversationId ? list.find((c) => c.id === conversationId) : undefined
  if (conversationId && !active) notFound()
  const { data: msgs } = active
    ? await supabase.from("messages").select("*").eq("conversation_id", active.id).order("created_at").limit(500)
    : { data: [] }
  const other = active ? byId[role === "parent" ? active.caregiver_id : active.parent_id] : undefined

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <Panel className={cn("p-2 md:p-2", active && "hidden lg:block")}>
        <h1 className="px-3 pt-3 pb-2 text-lg font-semibold text-primary">Messages</h1>
        {list.length === 0 && <p className="px-3 pb-3 text-sm text-muted-foreground">No conversations yet.</p>}
        {list.map((c) => {
          const p = byId[role === "parent" ? c.caregiver_id : c.parent_id]
          return (
            <Link key={c.id} href={`${base}/${c.id}`} className={cn("flex items-center gap-3 rounded-xl p-3", c.id === active?.id ? "bg-mint/40" : "hover:bg-muted")}>
              <PersonAvatar name={p?.full_name ?? "?"} src={p?.avatar_url} />
              <span className="min-w-0">
                <span className="block truncate font-semibold text-primary">{p?.full_name ?? "Unknown"}</span>
                <span className="text-xs text-muted-foreground">{dateTime(c.last_message_at)}</span>
              </span>
            </Link>
          )
        })}
      </Panel>
      <Panel className="overflow-hidden p-0 md:p-0">
        {active && other ? (
          <>
            <div className="flex items-center gap-3 border-b border-border px-5 py-4">
              <PersonAvatar name={other.full_name} src={other.avatar_url} />
              <div>
                <p className="font-semibold text-primary">{other.full_name}</p>
                <p className="text-xs text-muted-foreground">Messages are kept on record for safety.</p>
              </div>
            </div>
            <Chat
              zone={currentZone()}
              conversationId={active.id}
              me={id}
              people={{
                [id]: { name: profile.full_name, avatar: profile.avatar_url },
                [other.id]: { name: other.full_name, avatar: other.avatar_url },
              }}
              initial={(msgs ?? []) as Message[]}
              quickReplies={role === "parent" ? ["Sounds perfect! 👍", "Thank you!", "Running 10 minutes late", "Can you send a photo?"] : ["On my way!", "All good here 😊", "Nap time started", "Snack finished"]}
            />
          </>
        ) : (
          <div className="p-8">
            <EmptyState icon={<MessagesSquare />} title="Choose a conversation">
              Conversations open automatically when you book or message a caregiver.
            </EmptyState>
          </div>
        )}
      </Panel>
    </div>
  )
}
