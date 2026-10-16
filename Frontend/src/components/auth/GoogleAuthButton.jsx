import { useEffect, useRef, useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { parseErrorPayload } from '../../lib/auth'
import { googleAuth } from '../../api/userApi'

// Google Identity Services only accepts an integer button width in this range.
const GOOGLE_BUTTON_MIN_WIDTH = 200
const GOOGLE_BUTTON_MAX_WIDTH = 400

const CANCELLED_ERROR = { general: 'Social authentication was cancelled.' }

// Google's rendered button is a fixed-width iframe (its SDK only accepts an
// integer 200-400px, never a percentage), so we measure the container and
// re-request that exact width to make it fill the available space responsively.
function useGoogleButtonWidth() {
  const containerRef = useRef(null)
  const [width, setWidth] = useState(GOOGLE_BUTTON_MAX_WIDTH)

  useEffect(() => {
    const node = containerRef.current
    if (!node) return undefined

    const updateWidth = () => {
      const measured = node.getBoundingClientRect().width
      const clamped = Math.min(GOOGLE_BUTTON_MAX_WIDTH, Math.max(GOOGLE_BUTTON_MIN_WIDTH, measured))
      // Round to the nearest 8px so minor resize jitter doesn't force constant remounts.
      const rounded = Math.round(clamped / 8) * 8
      setWidth((prev) => (prev === rounded ? prev : rounded))
    }

    updateWidth()
    const observer = new ResizeObserver(updateWidth)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return [containerRef, width]
}

/**
 * Google sign-in button that exchanges the Google credential for our own session.
 *
 * @param {object} props
 * @param {() => void} [props.onStart] - called just before the backend request (e.g. to clear errors)
 * @param {(data: {user: object, tokens: object}) => void} props.onAuthenticated
 * @param {(errors: Record<string, string>) => void} props.onError - receives parseErrorPayload-shaped errors
 * @param {string} [props.text] - Google button label variant
 */
function GoogleAuthButton({ onStart = () => {}, onAuthenticated, onError, text = 'signup_with' }) {
  const [containerRef, width] = useGoogleButtonWidth()
  const [isLoading, setIsLoading] = useState(false)

  async function handleSuccess(credentialResponse) {
    if (!credentialResponse?.credential) {
      onError(CANCELLED_ERROR)
      return
    }

    setIsLoading(true)
    onStart()
    try {
      const data = await googleAuth({ token: credentialResponse.credential })
      onAuthenticated(data)
    } catch (error) {
      onError(error.payload ? parseErrorPayload(error.payload) : { general: 'Social sign-in failed. Please try again.' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div
      ref={containerRef}
      className={`flex h-10 w-full justify-center ${isLoading ? 'pointer-events-none opacity-60' : ''}`}
    >
      <GoogleLogin
        key={width}
        onSuccess={handleSuccess}
        // Google's SDK reports popup-closed and most other failures the same way.
        onError={() => onError(CANCELLED_ERROR)}
        theme="outline"
        size="large"
        shape="rectangular"
        width={width}
        text={text}
      />
    </div>
  )
}

export default GoogleAuthButton
