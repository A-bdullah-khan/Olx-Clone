import { useEffect, useState } from 'react'
import { API_BASE_URL } from './api'

/** Fetches the flat list of leaf cities (locations with a parent that no other location parents). */
export function useCities() {
  const [cities, setCities] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    let isCancelled = false

    async function fetchCities() {
      setIsLoading(true)
      setHasError(false)
      try {
        const response = await fetch(`${API_BASE_URL}/locations/`)
        if (!response.ok) throw new Error('Failed to fetch locations')
        const data = await response.json()
        if (isCancelled) return

        const parentIds = new Set(data.map((location) => location.parent).filter(Boolean))
        const leafCities = data
          .filter((location) => location.parent !== null && !parentIds.has(location.id))
          .sort((a, b) => a.name.localeCompare(b.name))

        setCities(leafCities)
      } catch {
        if (!isCancelled) setHasError(true)
      } finally {
        if (!isCancelled) setIsLoading(false)
      }
    }

    fetchCities()
    return () => {
      isCancelled = true
    }
  }, [])

  return { cities, isLoading, hasError }
}
