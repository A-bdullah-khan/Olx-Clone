import { API_BASE_URL } from './api'

const ACCESS_TOKEN_KEY = 'olx_access_token'
const REFRESH_TOKEN_KEY = 'olx_refresh_token'
const USER_KEY = 'olx_user'

const FIELD_ALIASES = {
  email: 'contact',
  phone_number: 'contact',
  first_name: 'firstName',
  last_name: 'lastName',
  password: 'password',
  otp_code: 'otp',
  non_field_errors: 'general',
  detail: 'general',
  error: 'general',
}

async function request(path, body) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error(data.detail || 'Something went wrong. Please try again.')
    error.payload = data
    error.status = response.status
    throw error
  }

  return data
}

export function registerUser({ firstName, lastName, email, phoneNumber, password }) {
  return request('/auth/register/', {
    first_name: firstName,
    last_name: lastName,
    email: email || undefined,
    phone_number: phoneNumber || undefined,
    password,
  })
}

export function verifyOtp({ emailOrPhone, otpCode }) {
  return request('/auth/verify-otp/', { email_or_phone: emailOrPhone, otp_code: otpCode })
}

export function resendOtp({ emailOrPhone }) {
  return request('/auth/resend-otp/', { email_or_phone: emailOrPhone })
}

export function loginUser({ emailOrPhone, password }) {
  return request('/auth/login/', { email_or_phone: emailOrPhone, password })
}

export function googleAuth({ token }) {
  return request('/auth/google/', { token })
}

/** Flatten a DRF error payload ({ field: [msg] } or { detail: msg }) into UI-friendly keys. */
export function parseErrorPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { general: 'Something went wrong. Please try again.' }
  }

  const result = {}
  for (const [key, value] of Object.entries(payload)) {
    const field = FIELD_ALIASES[key] || key
    const message = Array.isArray(value) ? value[0] : value
    if (message && !result[field]) result[field] = message
  }
  return result
}

export function saveAuthSession({ user, tokens }) {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access)
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearAuthSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function setAccessToken(token) {
  localStorage.setItem(ACCESS_TOKEN_KEY, token)
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}
