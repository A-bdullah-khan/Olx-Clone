import { apiFetch } from './apiClient'

// --- Authentication ---

export function registerUser({ firstName, lastName, email, phoneNumber, password }) {
  return apiFetch('/auth/register/', {
    method: 'POST',
    body: JSON.stringify({
      first_name: firstName,
      last_name: lastName,
      email: email || undefined,
      phone_number: phoneNumber || undefined,
      password,
    }),
  })
}

export function verifyOtp({ emailOrPhone, otpCode }) {
  return apiFetch('/auth/verify-otp/', {
    method: 'POST',
    body: JSON.stringify({ email_or_phone: emailOrPhone, otp_code: otpCode }),
  })
}

export function resendOtp({ emailOrPhone }) {
  return apiFetch('/auth/resend-otp/', { method: 'POST', body: JSON.stringify({ email_or_phone: emailOrPhone }) })
}

export function loginUser({ emailOrPhone, password }) {
  return apiFetch('/auth/login/', {
    method: 'POST',
    body: JSON.stringify({ email_or_phone: emailOrPhone, password }),
  })
}

export function googleAuth({ token }) {
  return apiFetch('/auth/google/', { method: 'POST', body: JSON.stringify({ token }) })
}

// --- Favorites ---

/** GET /ads/favorites/ - ads the authenticated user has favorited. */
export function fetchFavorites() {
  return apiFetch('/ads/favorites/')
}

// --- Addresses (settings) ---

/** GET /addresses/ - the authenticated user's saved addresses. */
export function fetchAddresses() {
  return apiFetch('/addresses/')
}

/** POST /addresses/ - save a new address for the authenticated user. */
export function createAddress(address) {
  return apiFetch('/addresses/', { method: 'POST', body: JSON.stringify(address) })
}

// --- Orders (settings) ---

/** GET /orders/ - the authenticated user's orders. */
export function fetchOrders() {
  return apiFetch('/orders/')
}
