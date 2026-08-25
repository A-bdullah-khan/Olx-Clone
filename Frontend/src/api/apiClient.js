import { clearAuthSession, getAccessToken, getRefreshToken, setAccessToken } from '../lib/auth'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api'
export const UNAUTHORIZED_EVENT = 'auth:unauthorized'

let refreshPromise = null

// Ensures concurrent 401s only trigger a single refresh call, not one per request.
function refreshAccessToken() {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return Promise.resolve(null)

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: refreshToken }),
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!data?.access) return null
        setAccessToken(data.access)
        return data.access
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

function rawFetch(path, options, token) {
  // FormData needs the browser to set its own multipart boundary in Content-Type -
  // forcing application/json here would silently break file uploads.
  const isFormData = options.body instanceof FormData
  const headers = { ...(isFormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers }
  if (token) headers.Authorization = `Bearer ${token}`
  return fetch(`${API_BASE_URL}${path}`, { ...options, headers })
}

/** Central fetch wrapper: attaches the JWT access token, retries once on 401 via silent refresh. */
export async function apiFetch(path, options = {}) {
  let token = getAccessToken()
  let response = await rawFetch(path, options, token)

  // Access tokens are short-lived - on a 401, try a silent refresh and retry once
  // before giving up. This is the fetch equivalent of an axios response interceptor.
  if (response.status === 401 && token) {
    const refreshedToken = await refreshAccessToken()
    if (refreshedToken) {
      token = refreshedToken
      response = await rawFetch(path, options, token)
    }
  }

  if (response.status === 401) {
    clearAuthSession()
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const error = new Error(data?.detail || 'Something went wrong. Please try again.')
    error.payload = data
    error.status = response.status
    throw error
  }

  return data
}

/** Strips API_BASE_URL off a DRF absolute pagination URL (`next`/`previous`) so it can be re-passed to apiFetch. */
export function toRelativePath(absoluteUrl) {
  return absoluteUrl.startsWith(API_BASE_URL) ? absoluteUrl.slice(API_BASE_URL.length) : absoluteUrl
}
