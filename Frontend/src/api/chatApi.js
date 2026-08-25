import { apiFetch } from './apiClient'

/** POST /chat/start/ - get or create the conversation between the authenticated buyer and an ad's seller. */
export function startConversation(adId) {
  return apiFetch('/chat/start/', { method: 'POST', body: JSON.stringify({ ad_id: adId }) })
}

/** GET /chat/conversations/ - conversations the authenticated user is part of, most recent first. */
export function fetchConversations() {
  return apiFetch('/chat/conversations/')
}

/** GET /chat/messages/<conversationId>/ - message history; marks the other side's messages as read. */
export function fetchMessages(conversationId) {
  return apiFetch(`/chat/messages/${conversationId}/`)
}

/** POST /chat/messages/send/ - send a message inside a conversation the user is part of. */
export function sendMessage(conversationId, text) {
  return apiFetch('/chat/messages/send/', {
    method: 'POST',
    body: JSON.stringify({ conversation_id: conversationId, text }),
  })
}

/** GET /chat/unread-count/ - total unread message count across all of the user's conversations. */
export function fetchUnreadCount() {
  return apiFetch('/chat/unread-count/')
}
