import { useEffect, useState } from 'react'
import { fetchBrandsBySubcategory } from '../api/brandsApi'

/** Fetches the popular brands for a given subcategory. Returns an empty list when subcategoryId is falsy. */
export function useBrands(subcategoryId) {
  const [brands, setBrands] = useState([])
  const [isLoading, setIsLoading] = useState(Boolean(subcategoryId))
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    let isCancelled = false

    if (!subcategoryId) {
      setBrands([])
      setIsLoading(false)
      setHasError(false)
      return undefined
    }

    setIsLoading(true)
    setHasError(false)
    fetchBrandsBySubcategory(subcategoryId)
      .then((data) => {
        if (!isCancelled) setBrands(data)
      })
      .catch(() => {
        if (!isCancelled) {
          setBrands([])
          setHasError(true)
        }
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [subcategoryId])

  return { brands, isLoading, hasError }
}
