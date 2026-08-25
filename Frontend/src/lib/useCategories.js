import { useCallback, useEffect, useState } from 'react'
import { fetchCategories as fetchCategoriesApi } from '../api/categoriesApi'

// Transient blips (a DB restart, a dropped connection) shouldn't surface as a hard
// error - retry a few times with backoff before giving up.
const RETRY_DELAYS_MS = [1000, 2000, 4000]

/** Fetches top-level categories, each with its nested `subcategories`. */
export function useCategories() {
  const [categories, setCategories] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [retryToken, setRetryToken] = useState(0)

  useEffect(() => {
    let isCancelled = false
    let timeoutId

    setIsLoading(true)
    setHasError(false)

    function attempt(retryIndex) {
      fetchCategoriesApi()
        .then((data) => {
          if (isCancelled) return
          setCategories(data)
          setHasError(false)
          setIsLoading(false)
        })
        .catch(() => {
          if (isCancelled) return
          if (retryIndex < RETRY_DELAYS_MS.length) {
            timeoutId = setTimeout(() => attempt(retryIndex + 1), RETRY_DELAYS_MS[retryIndex])
          } else {
            setHasError(true)
            setIsLoading(false)
          }
        })
    }

    attempt(0)

    return () => {
      isCancelled = true
      clearTimeout(timeoutId)
    }
  }, [retryToken])

  const retry = useCallback(() => setRetryToken((token) => token + 1), [])

  return { categories, isLoading, hasError, retry }
}
