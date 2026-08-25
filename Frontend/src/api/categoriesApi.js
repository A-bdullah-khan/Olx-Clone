import { API_BASE_URL } from './apiClient'

// Categories and locations are public, unauthenticated GETs - plain fetch avoids the
// JWT-refresh machinery in apiClient's apiFetch, which these endpoints never need.

/** GET /categories/ - top-level categories, each with nested subcategories. */
export async function fetchCategories() {
  const response = await fetch(`${API_BASE_URL}/categories/`)
  if (!response.ok) throw new Error('Failed to fetch categories')
  return response.json()
}

/** Subcategories for a given top-level category id, derived from the same nested categories tree. */
export async function fetchSubcategories(categoryId) {
  const categories = await fetchCategories()
  const category = categories.find((item) => String(item.id) === String(categoryId))
  return category?.subcategories ?? []
}

/** GET /locations/ - flat list, optionally filtered with ?parent=<id> and/or ?type=country|province|city. */
export async function fetchLocations({ parentId, type } = {}) {
  const params = new URLSearchParams()
  if (parentId) params.set('parent', parentId)
  if (type) params.set('type', type)
  const query = params.toString() ? `?${params.toString()}` : ''

  const response = await fetch(`${API_BASE_URL}/locations/${query}`)
  if (!response.ok) throw new Error('Failed to fetch locations')
  return response.json()
}
