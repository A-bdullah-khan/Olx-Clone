import { API_BASE_URL } from './apiClient'

/** GET /brands/?subcategory_id=<id> - popular brands for a leaf subcategory. Public, unauthenticated GET. */
export async function fetchBrandsBySubcategory(subcategoryId) {
  const response = await fetch(`${API_BASE_URL}/brands/?subcategory_id=${subcategoryId}`)
  if (!response.ok) throw new Error('Failed to fetch brands')
  return response.json()
}
