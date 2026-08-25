import { useEffect, useState } from 'react'
import { fetchLocations } from '../api/categoriesApi'

/** Fetches the flat list of cities (Location rows with type='city'). */
export function useCities() {
  const [cities, setCities] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    let isCancelled = false

    setIsLoading(true)
    setHasError(false)
    fetchLocations({ type: 'city' })
      .then((data) => {
        if (isCancelled) return
        setCities([...data].sort((a, b) => a.name.localeCompare(b.name)))
      })
      .catch(() => {
        if (!isCancelled) setHasError(true)
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [])

  return { cities, isLoading, hasError }
}
