"use client"
import { useEffect, useRef, useState, useTransition } from "react"
import { CheckCheck, Paperclip, Send } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PersonAvatar } from "@/components/blossom/ui"
import { uploadFile } from "@/components/shared/uploader"
import { sendMessage } from "@/app/actions/messages"
import { getBrowserClient } from "@/lib/supabase/client"
import { fileUrl } from "@/lib/files"
import { time } from "@/lib/format"
import type { Message } from "@/lib/types"
import { cn } from "@/lib/utils"

export function Chat({
  conversationId,
  me,
  people,
  initial,
  quickReplies = [],
  zone,
}: {
  /** The reader's time zone. */
  zone: string
  conversationId: string
  me: string
  people: Record<string, { name: string; avatar: string | null }>
  initial: Message[]
  quickReplies?: string[]
}) {
  const [messages, setMessages] = useState(initial)
  const [text, setText] = useState("")
  const [pending, start] = useTransition()
  const bottom = useRef<HTMLDivElement>(null)
  const file = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const supabase = getBrowserClient()
    const channel = supabase
      .channel(`chat:${conversationId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        (payload: { new: Record<string, unknown> }) => setMessages((m) => (m.some((x) => x.id === payload.new.id) ? m : [...m, payload.new as unknown as Message])),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [conversationId])

  useEffect(() => {
    // Scroll the message list only, not the whole page.
    const list = bottom.current?.parentElement
    list?.scrollTo({ top: list.scrollHeight, behavior: "smooth" })
  }, [messages.length])

  function send(body: string, attachment?: string) {
    start(async () => {
      const r = await sendMessage(conversationId, body, attachment)
      if ("error" in r && r.error) return void toast.error(r.error)
      if ("message" in r && r.message) {
        const msg = r.message
        setMessages((m) => (m.some((x) => x.id === msg.id) ? m : [...m, msg]))
        setText("")
      }
    })
  }

  return (
    <div className="flex h-[70dvh] min-h-[420px] flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto p-4 md:p-6">
        {messages.length === 0 && <p className="text-center text-sm text-muted-foreground">No messages yet. Say hello 👋</p>}
        {messages.map((m) => {
          const mine = m.sender_id === me
          const who = people[m.sender_id]
          return (
            <div key={m.id} className={cn("flex gap-3", mine && "flex-row-reverse")}>
              <PersonAvatar name={who?.name ?? "?"} src={who?.avatar} className="size-9" />
              <div className={cn("max-w-[75%] space-y-1", mine && "items-end text-right")}>
                <p className="text-xs text-muted-foreground">
                  <b className={mine ? "text-rust" : "text-primary"}>{who?.name}</b> • {time(m.created_at, zone)}
                </p>
                {m.body && (
                  <p className={cn("inline-block rounded-2xl px-4 py-3 text-left text-[13px] leading-6 whitespace-pre-wrap", mine ? "bg-primary text-primary-foreground" : "bg-muted")}>
                    {m.body}
                  </p>
                )}
                {m.attachment_path && (
                  <a href={fileUrl(m.attachment_path)} target="_blank" rel="noreferrer" className="block">
                    {/\.(pdf)$/i.test(m.attachment_path) ? (
                      <span className="inline-flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm"><Paperclip className="size-4" /> Attachment (PDF)</span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={fileUrl(m.attachment_path)} alt="Shared photo" className="max-h-72 rounded-xl object-cover" />
                    )}
                  </a>
                )}
                {mine && <p className="flex items-center justify-end gap-1 text-xs text-muted-foreground"><CheckCheck className="size-3.5" /> Delivered</p>}
              </div>
            </div>
          )
        })}
        <div ref={bottom} />
      </div>

      {quickReplies.length > 0 && (
        <div className="flex gap-2 overflow-x-auto border-t border-border px-4 py-2">
          <span className="shrink-0 self-center text-xs text-muted-foreground">Quick reply:</span>
          {quickReplies.map((q) => (
            <button key={q} type="button" onClick={() => send(q)} disabled={pending} className="shrink-0 rounded-full bg-white px-3 py-1.5 text-sm ring-1 ring-border hover:bg-muted">
              {q}
            </button>
          ))}
        </div>
      )}

      <form
        className="flex items-center gap-2 border-t border-border p-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) send(text)
        }}
      >
        <input
          ref={file}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ""
            if (!f) return
            try {
              const r = await uploadFile(f, "message_attachment", { conversation_id: conversationId })
              send(text, r.path)
            } catch (err) {
              toast.error((err as Error).message)
            }
          }}
        />
        <Button type="button" variant="ghost" size="icon-lg" aria-label="Attach a file" onClick={() => file.current?.click()}>
          <Paperclip />
        </Button>
        <Input aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message…" className="h-11 rounded-full px-4" maxLength={4000} />
        <Button type="submit" disabled={pending || !text.trim()} className="h-11 rounded-full px-5">
          Send <Send />
        </Button>
      </form>
    </div>
  )
}
