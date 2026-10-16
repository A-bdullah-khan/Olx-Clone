import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, MapPin, Navigation, Search } from 'lucide-react'
import { useCities } from '../../lib/useCities'
import { detectCurrentCity, slugify } from './geolocation'

/**
 * City picker: searchable list from the API plus a "use current location" shortcut.
 *
 * @param {object} props
 * @param {{name: string, slug: string}} props.value - the selected location
 * @param {(city: {id?: number|string, name: string, slug: string}) => void} props.onChange
 */
function LocationSelector({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [isDetecting, setIsDetecting] = useState(false)
  const [detectError, setDetectError] = useState('')
  const [detectNotice, setDetectNotice] = useState('')
  const { cities, isLoading, hasError } = useCities()
  const navigate = useNavigate()

  const filteredCities = cities.filter((city) => city.name.toLowerCase().includes(query.toLowerCase()))
  // A location restored from the URL only knows its slug - prefer the canonical name once cities load.
  const displayName = (value.slug && cities.find((city) => city.slug === value.slug)?.name) || value.name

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

  async function handleUseCurrentLocation() {
    setDetectError('')
    setDetectNotice('')
    setIsDetecting(true)

    try {
      const { cityName, viaNetwork } = await detectCurrentCity()
      if (viaNetwork) setDetectNotice('City detected via network location')

      const detectedCity = { id: 'detected', name: cityName, slug: slugify(cityName) }
      onChange(detectedCity)
      navigate(`/search?city=${detectedCity.slug}`)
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
        <span className="max-w-[110px] truncate">{displayName}</span>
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
                <li className="px-2 py-2 text-sm text-red-500">Couldn&apos;t load locations</li>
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

export default LocationSelector
