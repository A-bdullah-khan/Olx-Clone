import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { User } from 'lucide-react'
import AuthModal from './AuthModal'
import SearchBar from './navbar/SearchBar'
import UserMenu from './navbar/UserMenu'
import { useAuth } from '../hooks/useAuth'

function GuestActions({ onOpenAuth }) {
  return (
    <>
      <button
        type="button"
        onClick={() => onOpenAuth('login')}
        className="hidden items-center gap-1.5 text-sm font-medium text-gray-700 hover:text-olx sm:flex"
      >
        <User size={20} />
        Login
      </button>

      <span className="hidden h-6 w-px bg-gray-300 sm:block" />

      <button
        type="button"
        onClick={() => onOpenAuth('signup')}
        className="hidden rounded-md border border-olx px-4 py-2 text-sm font-semibold text-olx transition-colors hover:bg-olx hover:text-white sm:block"
      >
        Sign up
      </button>
    </>
  )
}

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth()
  const [authModalMode, setAuthModalMode] = useState(null) // null | 'login' | 'signup'
  const location = useLocation()
  const navigate = useNavigate()

  // Set by RequireAuth when a guest tries to open a page that prompts for login (e.g. + SELL).
  const authRedirectTo = location.state?.authRedirectTo
  const activeAuthMode = authModalMode ?? (authRedirectTo ? 'login' : null)

  function closeAuthModal() {
    setAuthModalMode(null)
    if (authRedirectTo) {
      navigate(isAuthenticated ? authRedirectTo : location.pathname, { replace: true, state: null })
    }
  }

  return (
    <header className="w-full border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Link to="/" className="flex shrink-0 items-center gap-1">
          <span className="rounded-md bg-olx px-2 py-1 text-2xl font-extrabold italic text-olx-accent">
            OLX
          </span>
        </Link>

        <div className="hidden flex-1 md:flex">
          <SearchBar />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-4">
          {isAuthenticated ? (
            <UserMenu user={user} onLogout={logout} />
          ) : (
            <GuestActions onOpenAuth={setAuthModalMode} />
          )}

          <Link
            to="/post"
            className="flex items-center gap-1.5 rounded-md bg-olx-accent px-4 py-2.5 text-sm font-bold text-olx-dark shadow-sm transition-colors hover:brightness-95"
          >
            <span className="text-lg leading-none">+</span> SELL
          </Link>
        </div>
      </div>

      <div className="px-4 pb-3 md:hidden">
        <SearchBar />
      </div>

      <AuthModal
        isOpen={activeAuthMode !== null}
        onClose={closeAuthModal}
        initialMode={activeAuthMode ?? 'signup'}
      />
    </header>
  )
}

export default Navbar
