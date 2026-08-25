import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  Heart,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Newspaper,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  User,
} from 'lucide-react'
import AuthModal from './AuthModal'
import AvatarBadge from './AvatarBadge'
import { useAuth } from '../context/AuthContext'
import { useCities } from '../lib/useCities'
import { useUnreadChatCount } from '../lib/useUnreadChatCount'

const ACCOUNT_LINKS = [
  { label: 'My Ads', to: '/myads', icon: Tag },
  { label: 'Chats', to: '/chats', icon: MessageCircle },
  { label: 'Favorites & Saved searches', to: '/favorites', icon: Heart },
  { label: 'Buy Discounted Packages / Orders', to: '/orders-and-billing/orders', icon: ShoppingBag },
  { label: 'Addresses', to: '/orders-and-billing/addresses', icon: MapPin },
  { label: 'Settings', to: '/settings/privacy', icon: Settings },
  { label: 'OLX Blog', to: '/blog', icon: Newspaper },
]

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

function ChatBadgeLink() {
  const unreadCount = useUnreadChatCount()

  return (
    <Link
      to="/chats"
      aria-label="Chats"
      className="relative hidden items-center text-gray-700 hover:text-olx sm:flex"
    >
      <MessageCircle size={22} />
      {unreadCount > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </Link>
  )
}

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Reverse-geocodes a coordinate pair via Nominatim and returns just the city name - never a street address. */
async function detectCityName({ latitude, longitude }) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 8000)

  try {
    // zoom=16 (street-level detail) is what actually gets a `city`/`town` field back from
    // Nominatim - coarser zooms (e.g. 10) often only resolve to a district/subdistrict
    // boundary with no city name at all. accept-language=en keeps the name in Latin script.
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=16&addressdetails=1&accept-language=en`,
      { headers: { Accept: 'application/json' }, signal: controller.signal },
    )
    if (!response.ok) throw new Error('Reverse geocoding failed')
    const data = await response.json()
    const cityName = data.address?.city || data.address?.town || data.address?.state_district
    if (!cityName) throw new Error('No city found for this location')
    return cityName
  } finally {
    clearTimeout(timeoutId)
  }
}

/** Wraps the callback-based Geolocation API in a promise so it can be awaited alongside the IP fallback. */
function getCurrentPositionAsync() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser.'))
      return
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 8000 })
  })
}

/** Falls back to IP-based geolocation (coarser, but needs no browser permission) and returns just the city name. */
async function detectCityViaIP() {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 8000)

  try {
    const response = await fetch('https://ipapi.co/json/', { signal: controller.signal })
    if (!response.ok) throw new Error('IP-based lookup failed')
    const data = await response.json()
    if (data.error || !data.city) throw new Error(data.reason || 'No city found for this IP address')
    return data.city
  } finally {
    clearTimeout(timeoutId)
  }
}

function LocationDropdown({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [isDetecting, setIsDetecting] = useState(false)
  const [detectError, setDetectError] = useState('')
  const [detectNotice, setDetectNotice] = useState('')
  const { cities, isLoading, hasError } = useCities()
  const navigate = useNavigate()

  const filteredCities = cities.filter((city) =>
    city.name.toLowerCase().includes(query.toLowerCase()),
  )

  useEffect(() => {
    if (!detectNotice) return undefined
    const timer = setTimeout(() => setDetectNotice(''), 4000)
    return () => clearTimeout(timer)
  }, [detectNotice])

  function handleSelect(city) {
    onChange(city)
    setQuery('')
    setIsOpen(false)
  }

  function applyDetectedCity(cityName) {
    const detectedCity = { id: 'detected', name: cityName, slug: slugify(cityName) }
    onChange(detectedCity)
    navigate(`/search?city=${detectedCity.slug}`)
  }

  async function handleUseCurrentLocation() {
    setDetectError('')
    setDetectNotice('')
    setIsDetecting(true)

    try {
      let cityName
      try {
        // Precise path: on-device GPS/Wi-Fi positioning, reverse-geocoded to a city.
        const position = await getCurrentPositionAsync()
        cityName = await detectCityName(position.coords)
      } catch {
        // GPS unsupported, permission denied/blocked, timed out, or reverse-geocoding
        // failed - fall back to coarser IP-based city detection, which needs no permission.
        cityName = await detectCityViaIP()
        setDetectNotice('City detected via network location')
      }
      applyDetectedCity(cityName)
      setIsOpen(false)
    } catch {
      setDetectError("Couldn't detect your city. Please pick one from the list.")
    } finally {
      setIsDetecting(false)
    }
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center gap-1.5 border-y border-l border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
      >
        <MapPin size={18} className="shrink-0 text-gray-500" />
        <span className="max-w-[110px] truncate">{value}</span>
        <ChevronDown size={16} className="shrink-0 text-gray-500" />
      </button>

      {detectNotice && !isOpen && (
        <div className="absolute left-0 top-full z-20 mt-1 whitespace-nowrap rounded-md bg-gray-900 px-3 py-1.5 text-xs text-white shadow-lg">
          {detectNotice}
        </div>
      )}

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Close location dropdown"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute left-0 top-full z-20 mt-1 w-72 rounded-md border border-gray-200 bg-white p-3 shadow-lg">
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={isDetecting}
              className="mb-2 flex w-full items-center gap-2 rounded-md border border-olx/30 bg-olx/5 px-3 py-2 text-left text-sm font-medium text-olx transition-colors hover:bg-olx/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Navigation size={15} className="shrink-0" />
              {isDetecting ? 'Detecting your location…' : 'Use current location'}
            </button>
            {detectError && <p className="mb-2 text-xs text-red-500">{detectError}</p>}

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
                filteredCities.map((city) => (
                  <li key={city.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(city)}
                      className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <MapPin size={14} className="shrink-0 text-gray-400" />
                      {city.name}
                    </button>
                  </li>
                ))}
              {!isLoading && !hasError && filteredCities.length === 0 && (
                <li className="px-2 py-2 text-sm text-gray-400">No locations found</li>
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}

const DEFAULT_LOCATION = { name: 'Pakistan', slug: '' }

function SearchBar() {
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedLocation, setSelectedLocation] = useState(DEFAULT_LOCATION)

  function handleSubmit(event) {
    event.preventDefault()

    const params = new URLSearchParams()
    if (searchTerm.trim()) params.set('q', searchTerm.trim())
    if (selectedLocation.slug) params.set('city', selectedLocation.slug)

    navigate(`/search?${params.toString()}`)
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 items-stretch">
      <LocationDropdown value={selectedLocation.name} onChange={setSelectedLocation} />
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
            <>
              <ChatBadgeLink />
              <AccountDropdown user={user} onLogout={logout} />
            </>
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
        isOpen={authModalMode !== null}
        onClose={() => setAuthModalMode(null)}
        initialMode={authModalMode ?? 'signup'}
      />
    </header>
  )
}

export default Navbar
