import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import LocationSelector from './LocationSelector'
import { nameFromSlug } from './geolocation'

const DEFAULT_LOCATION = { name: 'Pakistan', slug: '' }

/** Location to show for a `?city=` slug, reusing the current selection when it already matches. */
function locationFromSlug(slug, current) {
  if (!slug) return DEFAULT_LOCATION
  if (slug === current.slug) return current
  return { name: nameFromSlug(slug), slug }
}

/**
 * Location + keyword search form. Submitting navigates to /search?q=&city=. While on
 * /search, the inputs mirror the URL so reloads, back/forward, and links that change
 * the query (e.g. "use current location") are reflected here.
 */
function SearchBar() {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedLocation, setSelectedLocation] = useState(DEFAULT_LOCATION)

  // Sync from the URL during render (not in an effect) so the inputs never flash stale values.
  const urlKey = pathname === '/search' ? search : null
  const [syncedUrlKey, setSyncedUrlKey] = useState(null)
  if (urlKey !== syncedUrlKey) {
    setSyncedUrlKey(urlKey)
    if (urlKey !== null) {
      const params = new URLSearchParams(urlKey)
      setSearchTerm(params.get('q') || '')
      setSelectedLocation((current) => locationFromSlug(params.get('city') || '', current))
    }
  }

  function handleSubmit(event) {
    event.preventDefault()

    const params = new URLSearchParams()
    if (searchTerm.trim()) params.set('q', searchTerm.trim())
    if (selectedLocation.slug) params.set('city', selectedLocation.slug)

    navigate(`/search?${params.toString()}`)
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 items-stretch">
      <LocationSelector value={selectedLocation} onChange={setSelectedLocation} />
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

export default SearchBar
