const LOOKUP_TIMEOUT_MS = 8000

export function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Best-effort display name for a city slug we have no record for ("dera-ghazi-khan" -> "Dera Ghazi Khan"). */
export function nameFromSlug(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/** Reverse-geocodes a coordinate pair via Nominatim and returns just the city name - never a street address. */
async function detectCityName({ latitude, longitude }) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS)

  try {
    // zoom=16 (street-level detail) is what actually gets a `city`/`town` field back from
    // Nominatim - coarser zooms (e.g. 10) often only resolve to a district/subdistrict
    // boundary with no city name at all. accept-language=en keeps the name in Latin script.
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=16&addressdetails=1&accept-language=en`,
      { headers: { Accept: 'application/json' }, signal: controller.signal },
    )
    if (!response.ok) throw new Error('Reverse geocoding failed')
    const data = await response.json()
    const cityName = data.address?.city || data.address?.town || data.address?.state_district
    if (!cityName) throw new Error('No city found for this location')
    return cityName
  } finally {
    clearTimeout(timeoutId)
  }
}

/** Wraps the callback-based Geolocation API in a promise so it can be awaited alongside the IP fallback. */
function getCurrentPositionAsync() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser.'))
      return
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: LOOKUP_TIMEOUT_MS })
  })
}

/** Falls back to IP-based geolocation (coarser, but needs no browser permission) and returns just the city name. */
async function detectCityViaIP() {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS)

  try {
    const response = await fetch('https://ipapi.co/json/', { signal: controller.signal })
    if (!response.ok) throw new Error('IP-based lookup failed')
    const data = await response.json()
    if (data.error || !data.city) throw new Error(data.reason || 'No city found for this IP address')
    return data.city
  } finally {
    clearTimeout(timeoutId)
  }
}

/**
 * Detects the user's city: precise device positioning first, then IP lookup as a fallback.
 * Resolves to `{ cityName, viaNetwork }`; rejects only if both methods fail.
 */
export async function detectCurrentCity() {
  try {
    // Precise path: on-device GPS/Wi-Fi positioning, reverse-geocoded to a city.
    const position = await getCurrentPositionAsync()
    return { cityName: await detectCityName(position.coords), viaNetwork: false }
  } catch {
    // GPS unsupported, permission denied/blocked, timed out, or reverse-geocoding
    // failed - fall back to coarser IP-based city detection, which needs no permission.
    return { cityName: await detectCityViaIP(), viaNetwork: true }
  }
}
