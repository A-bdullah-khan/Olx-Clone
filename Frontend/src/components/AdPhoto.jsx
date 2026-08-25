import { useState } from 'react'
import { ImageOff } from 'lucide-react'

/**
 * Ad photo with lazy loading and a graceful fallback (missing URL or a failed load).
 * `lazy` defaults to true - pass `lazy={false}` for the one image that's immediately
 * visible on page load (e.g. the Ad Detail page's hero image), since lazy-loading
 * above-the-fold content only delays it.
 */
function AdPhoto({ src, alt = '', className = 'h-full w-full object-cover', iconSize = 28, lazy = true }) {
  const [hasError, setHasError] = useState(false)

  if (!src || hasError) {
    return <ImageOff size={iconSize} className="text-gray-300" />
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={lazy ? 'lazy' : 'eager'}
      onError={() => setHasError(true)}
      className={className}
    />
  )
}

export default AdPhoto
