import { apiFetch, toRelativePath } from './apiClient'

/**
 * GET /ads/ - public search/browse across active ads. Accepts URLSearchParams or a plain object.
 * Supported filter params: q, category, subcategory (slug or id), city / location
 * (slug, id, or free-text name), min_price, max_price, ordering (-created_at | created_at | price | -price).
 */
export function searchAds(params = {}) {
  const query = params instanceof URLSearchParams ? params : new URLSearchParams(params)
  return apiFetch(`/ads/?${query.toString()}`)
}

// searchAds also serves as a plain "list ads" call when given no filters.
export const fetchAds = searchAds

/** Follows a DRF pagination `next` URL returned by searchAds/fetchAds. */
export function fetchNextAdsPage(nextUrl) {
  return apiFetch(toRelativePath(nextUrl))
}

/** GET /ads/<id>/ - a single ad's full detail. */
export function fetchAdById(id) {
  return apiFetch(`/ads/${id}/`)
}

/** GET /ads/my-ads/ - ads posted by the authenticated user. */
export function fetchMyAds() {
  return apiFetch('/ads/my-ads/')
}

/** POST /ads/create/ - post a new ad. Expects a FormData instance (attributes + photos). */
export function createAd(formData) {
  return apiFetch('/ads/create/', { method: 'POST', body: formData })
}

/** DELETE /ads/<id>/ - remove one of the authenticated user's own ads. */
export function deleteAd(id) {
  return apiFetch(`/ads/${id}/`, { method: 'DELETE' })
}

/** PATCH /ads/<id>/status/ - the ad's owner marks it 'active' or 'sold'. */
export function updateAdStatus(id, status) {
  return apiFetch(`/ads/${id}/status/`, { method: 'PATCH', body: JSON.stringify({ status }) })
}

/** POST/DELETE /ads/<id>/favorite/ - save or remove an ad from the authenticated user's favorites. */
export function toggleFavorite(id, shouldFavorite) {
  return apiFetch(`/ads/${id}/favorite/`, { method: shouldFavorite ? 'POST' : 'DELETE' })
}
