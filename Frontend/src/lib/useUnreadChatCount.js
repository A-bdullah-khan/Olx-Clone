import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { fetchUnreadCount } from '../api/chatApi'

const POLL_INTERVAL_MS = 15000

/** Polls the authenticated user's total unread chat message count for the navbar badge. */
export function useUnreadChatCount() {
  const { isAuthenticated } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0)
      return undefined
    }

    let isCancelled = false

    function pollUnreadCount() {
      fetchUnreadCount()
        .then((data) => {
          if (!isCancelled) setUnreadCount(data.unread_count || 0)
        })
        .catch(() => {})
    }

    pollUnreadCount()
    const intervalId = setInterval(pollUnreadCount, POLL_INTERVAL_MS)
    return () => {
      isCancelled = true
      clearInterval(intervalId)
    }
  }, [isAuthenticated])

  return unreadCount
}
