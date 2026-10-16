import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Heart, LogOut, MapPin, MessageCircle, Newspaper, Settings, ShoppingBag, Tag } from 'lucide-react'
import AvatarBadge from '../AvatarBadge'
import { useUnreadChatCount } from '../../lib/useUnreadChatCount'

const ACCOUNT_LINKS = [
  { label: 'My Ads', to: '/myads', icon: Tag },
  { label: 'Chats', to: '/chats', icon: MessageCircle },
  { label: 'Favorites & Saved searches', to: '/favorites', icon: Heart },
  { label: 'Buy Discounted Packages / Orders', to: '/orders-and-billing/orders', icon: ShoppingBag },
  { label: 'Addresses', to: '/orders-and-billing/addresses', icon: MapPin },
  { label: 'Settings', to: '/settings/privacy', icon: Settings },
  { label: 'OLX Blog', to: '/blog', icon: Newspaper },
]

function ChatBadgeLink() {
  const unreadCount = useUnreadChatCount()

  return (
    <Link to="/chats" aria-label="Chats" className="relative hidden items-center text-gray-700 hover:text-olx sm:flex">
      <MessageCircle size={22} />
      {unreadCount > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </Link>
  )
}

function AccountDropdown({ user, onLogout }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return undefined

    function handlePointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [isOpen])

  return (
    <div ref={containerRef} className="relative hidden sm:block">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-olx"
      >
        <AvatarBadge user={user} size={28} />
        {user.first_name || 'Account'}
        <ChevronDown size={16} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-30 mt-2 w-72 overflow-hidden rounded-xl border border-gray-100 bg-white py-2 shadow-2xl ring-1 ring-black/5">
          {ACCOUNT_LINKS.map(({ label, to, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-olx"
            >
              <Icon size={17} className="shrink-0 text-gray-400" />
              {label}
            </Link>
          ))}

          <span className="my-2 block h-px bg-gray-100" />

          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              onLogout()
            }}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gray-500 hover:bg-gray-50 hover:text-olx"
          >
            <LogOut size={17} className="shrink-0" />
            Logout
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * Signed-in header actions: chat link with unread badge, and the account dropdown.
 *
 * @param {object} props
 * @param {{first_name?: string}} props.user
 * @param {() => void} props.onLogout
 */
function UserMenu({ user, onLogout }) {
  return (
    <>
      <ChatBadgeLink />
      <AccountDropdown user={user} onLogout={onLogout} />
    </>
  )
}

export default UserMenu
