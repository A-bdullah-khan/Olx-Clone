import { useEffect, useState } from 'react'
import { ChevronDown, LogOut, MapPin, Search, User } from 'lucide-react'
import { API_BASE_URL } from '../lib/api'
import AuthModal from './AuthModal'
import { useAuth } from '../context/AuthContext'

function LocationDropdown() {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedLocation, setSelectedLocation] = useState('Pakistan')
  const [locations, setLocations] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    let isCancelled = false

    async function fetchLocations() {
      setIsLoading(true)
      setHasError(false)
      try {
        const response = await fetch(`${API_BASE_URL}/locations/`)
        if (!response.ok) throw new Error('Failed to fetch locations')
        const data = await response.json()
        if (isCancelled) return

        const parentIds = new Set(data.map((location) => location.parent).filter(Boolean))
        const cities = data
          .filter((location) => location.parent !== null && !parentIds.has(location.id))
          .map((location) => location.name)
          .sort((a, b) => a.localeCompare(b))

        setLocations(cities)
      } catch {
        if (!isCancelled) setHasError(true)
      } finally {
        if (!isCancelled) setIsLoading(false)
      }
    }

    fetchLocations()
    return () => {
      isCancelled = true
    }
  }, [])

  const filteredLocations = locations.filter((location) =>
    location.toLowerCase().includes(query.toLowerCase()),
  )

  function handleSelect(location) {
    setSelectedLocation(location)
    setQuery('')
    setIsOpen(false)
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center gap-1.5 border-y border-l border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
      >
        <MapPin size={18} className="shrink-0 text-gray-500" />
        <span className="max-w-[110px] truncate">{selectedLocation}</span>
        <ChevronDown size={16} className="shrink-0 text-gray-500" />
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Close location dropdown"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute left-0 top-full z-20 mt-1 w-72 rounded-md border border-gray-200 bg-white p-3 shadow-lg">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search your city"
                className="w-full rounded-md border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-olx focus:ring-1 focus:ring-olx"
              />
            </div>
            <ul className="mt-2 max-h-56 overflow-y-auto">
              {isLoading && <li className="px-2 py-2 text-sm text-gray-400">Loading locations…</li>}
              {!isLoading && hasError && (
                <li className="px-2 py-2 text-sm text-red-500">Couldn't load locations</li>
              )}
              {!isLoading &&
                !hasError &&
                filteredLocations.map((location) => (
                  <li key={location}>
                    <button
                      type="button"
                      onClick={() => handleSelect(location)}
                      className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <MapPin size={14} className="shrink-0 text-gray-400" />
                      {location}
                    </button>
                  </li>
                ))}
              {!isLoading && !hasError && filteredLocations.length === 0 && (
                <li className="px-2 py-2 text-sm text-gray-400">No locations found</li>
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}

function SearchBar() {
  const [searchTerm, setSearchTerm] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    // Wire this up to the search/results route once it exists.
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 items-stretch">
      <LocationDropdown />
      <div className="flex min-w-0 flex-1 items-center border-y border-gray-300 bg-white px-3">
        <input
          type="text"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Find Cars, Mobile Phones and more..."
          className="w-full min-w-0 py-2.5 text-sm text-gray-700 placeholder-gray-400 outline-none"
        />
      </div>
      <button
        type="submit"
        aria-label="Search"
        className="flex shrink-0 items-center justify-center rounded-r-md border border-olx bg-olx px-4 text-white transition-colors hover:bg-olx-hover"
      >
        <Search size={20} />
      </button>
    </form>
  )
}

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth()
  const [authModalMode, setAuthModalMode] = useState(null) // null | 'login' | 'signup'

  return (
    <header className="w-full border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <a href="/" className="flex shrink-0 items-center gap-1">
          <span className="rounded-md bg-olx px-2 py-1 text-2xl font-extrabold italic text-olx-accent">
            OLX
          </span>
        </a>

        <div className="hidden flex-1 md:flex">
          <SearchBar />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-4">
          {isAuthenticated ? (
            <div className="hidden items-center gap-3 sm:flex">
              <span className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
                <User size={20} />
                {user.first_name || 'Account'}
              </span>
              <span className="h-6 w-px bg-gray-300" />
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-olx"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setAuthModalMode('login')}
                className="hidden items-center gap-1.5 text-sm font-medium text-gray-700 hover:text-olx sm:flex"
              >
                <User size={20} />
                Login
              </button>

              <span className="hidden h-6 w-px bg-gray-300 sm:block" />

              <button
                type="button"
                onClick={() => setAuthModalMode('signup')}
                className="hidden rounded-md border border-olx px-4 py-2 text-sm font-semibold text-olx transition-colors hover:bg-olx hover:text-white sm:block"
              >
                Sign up
              </button>
            </>
          )}

          <button
            type="button"
            className="flex items-center gap-1.5 rounded-md bg-olx-accent px-4 py-2.5 text-sm font-bold text-olx-dark shadow-sm transition-colors hover:brightness-95"
          >
            <span className="text-lg leading-none">+</span> SELL
          </button>
        </div>
      </div>

      <div className="px-4 pb-3 md:hidden">
        <SearchBar />
      </div>

      <AuthModal
        isOpen={authModalMode !== null}
        onClose={() => setAuthModalMode(null)}
        initialMode={authModalMode ?? 'signup'}
      />
    </header>
  )
}

export default Navbar
