import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MessageCircle, Send } from 'lucide-react'
import AdPhoto from '../../components/AdPhoto'
import EmptyState from '../../components/EmptyState'
import { useAuth } from '../../context/AuthContext'
import { fetchConversations, fetchMessages, sendMessage as sendMessageApi } from '../../api/chatApi'

const CONVERSATIONS_POLL_MS = 5000
const MESSAGES_POLL_MS = 3000

function formatChatTime(isoString) {
  const date = new Date(isoString)
  const now = new Date()
  const isToday = date.toDateString() === now.toDateString()
  if (isToday) return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  return date.toLocaleDateString([], { day: 'numeric', month: 'short' })
}

function ConversationListItem({ conversation, isActive, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex w-full items-center gap-3 border-b border-gray-100 px-3 py-3 text-left transition-colors ${
        isActive ? 'bg-olx/5' : 'hover:bg-gray-50'
      }`}
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
        <AdPhoto src={conversation.ad_image} iconSize={18} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold text-gray-800">{conversation.other_user.name}</p>
          {conversation.last_message && (
            <span className="shrink-0 text-[11px] text-gray-400">
              {formatChatTime(conversation.last_message.created_at)}
            </span>
          )}
        </div>
        <p className="truncate text-xs text-gray-400">{conversation.ad_title}</p>
        <p className="truncate text-xs text-gray-500">
          {conversation.last_message ? conversation.last_message.text : 'No messages yet'}
        </p>
      </div>
      {conversation.unread_count > 0 && (
        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-olx px-1.5 text-[11px] font-bold text-white">
          {conversation.unread_count}
        </span>
      )}
    </button>
  )
}

function MessageBubble({ message, isOwn }) {
  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
          isOwn ? 'rounded-br-sm bg-[#002f34] text-white' : 'rounded-bl-sm bg-gray-100 text-gray-800'
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{message.text}</p>
        <p className={`mt-1 text-right text-[10px] ${isOwn ? 'text-white/60' : 'text-gray-400'}`}>
          {formatChatTime(message.created_at)}
        </p>
      </div>
    </div>
  )
}

function ChatPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const conversationId = searchParams.get('conversation')

  const [conversations, setConversations] = useState([])
  const [isLoadingConversations, setIsLoadingConversations] = useState(true)
  const [messages, setMessages] = useState([])
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)

  const messagesEndRef = useRef(null)

  useEffect(() => {
    let isCancelled = false

    function pollConversations() {
      fetchConversations()
        .then((data) => {
          if (!isCancelled) setConversations(data)
        })
        .catch(() => {})
        .finally(() => {
          if (!isCancelled) setIsLoadingConversations(false)
        })
    }

    pollConversations()
    const intervalId = setInterval(pollConversations, CONVERSATIONS_POLL_MS)
    return () => {
      isCancelled = true
      clearInterval(intervalId)
    }
  }, [])

  useEffect(() => {
    if (!conversationId) {
      setMessages([])
      return undefined
    }

    let isCancelled = false
    setIsLoadingMessages(true)

    function pollMessages() {
      fetchMessages(conversationId)
        .then((data) => {
          if (isCancelled) return
          setMessages(data)
          setConversations((prev) =>
            prev.map((c) => (String(c.id) === conversationId ? { ...c, unread_count: 0 } : c)),
          )
        })
        .catch(() => {})
        .finally(() => {
          if (!isCancelled) setIsLoadingMessages(false)
        })
    }

    pollMessages()
    const intervalId = setInterval(pollMessages, MESSAGES_POLL_MS)
    return () => {
      isCancelled = true
      clearInterval(intervalId)
    }
  }, [conversationId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: 'end' })
  }, [messages, conversationId])

  function selectConversation(id) {
    setSearchParams({ conversation: String(id) }, { replace: true })
  }

  async function handleSend(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || !conversationId) return

    setIsSending(true)
    try {
      const message = await sendMessageApi(conversationId, text)
      setMessages((prev) => [...prev, message])
      setDraft('')
      setConversations((prev) => {
        const next = prev.map((c) =>
          String(c.id) === conversationId
            ? { ...c, last_message: { text: message.text, created_at: message.created_at, sender_id: message.sender }, updated_at: message.created_at }
            : c,
        )
        return [...next].sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
      })
    } catch {
      // leave the draft in place so the user can retry
    } finally {
      setIsSending(false)
    }
  }

  const activeConversation = conversations.find((c) => String(c.id) === conversationId)

  return (
    <div className="grid h-[70vh] grid-cols-1 overflow-hidden rounded-xl border border-gray-200 bg-white md:grid-cols-[300px_1fr]">
      <aside className="flex flex-col overflow-hidden border-b border-gray-200 md:border-b-0 md:border-r">
        <div className="border-b border-gray-200 px-4 py-3">
          <h1 className="text-sm font-bold text-gray-900">Chats</h1>
        </div>
        <div className="flex-1 overflow-y-auto">
          {isLoadingConversations && <p className="p-4 text-sm text-gray-400">Loading conversations…</p>}
          {!isLoadingConversations && conversations.length === 0 && (
            <div className="p-4">
              <EmptyState icon={MessageCircle} title="No conversations yet" subtitle="Messages with buyers and sellers will show up here." />
            </div>
          )}
          {conversations.map((conversation) => (
            <ConversationListItem
              key={conversation.id}
              conversation={conversation}
              isActive={String(conversation.id) === conversationId}
              onSelect={() => selectConversation(conversation.id)}
            />
          ))}
        </div>
      </aside>

      <section className="flex min-h-0 flex-col">
        {!conversationId && (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState icon={MessageCircle} title="Select a conversation" subtitle="Pick a chat from the list to see the message history." />
          </div>
        )}

        {conversationId && (
          <>
            <div className="flex items-center gap-3 border-b border-gray-200 px-4 py-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
                <AdPhoto src={activeConversation?.ad_image} iconSize={16} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-800">{activeConversation?.other_user.name}</p>
                <p className="truncate text-xs text-gray-400">{activeConversation?.ad_title}</p>
              </div>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {isLoadingMessages && messages.length === 0 && <p className="text-sm text-gray-400">Loading messages…</p>}
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} isOwn={message.sender === user?.id} />
              ))}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-gray-200 p-3">
              <input
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Type a message…"
                className="flex-1 rounded-full border border-gray-300 px-4 py-2 text-sm outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
              />
              <button
                type="submit"
                disabled={isSending || !draft.trim()}
                aria-label="Send"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#002f34] text-white transition-colors hover:bg-olx-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send size={16} />
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  )
}

export default ChatPage
