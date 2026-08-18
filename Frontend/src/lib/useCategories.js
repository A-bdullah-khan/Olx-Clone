import { useEffect, useState } from 'react'
import { API_BASE_URL } from './api'

/** Fetches top-level categories, each with its nested `subcategories`. */
export function useCategories() {
  const [categories, setCategories] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    let isCancelled = false

    async function fetchCategories() {
      setIsLoading(true)
      setHasError(false)
      try {
        const response = await fetch(`${API_BASE_URL}/categories/`)
        if (!response.ok) throw new Error('Failed to fetch categories')
        const data = await response.json()
        if (!isCancelled) setCategories(data)
      } catch {
        if (!isCancelled) setHasError(true)
      } finally {
        if (!isCancelled) setIsLoading(false)
      }
    }

    fetchCategories()
    return () => {
      isCancelled = true
    }
  }, [])

  return { categories, isLoading, hasError }
}
