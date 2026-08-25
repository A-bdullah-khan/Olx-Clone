import { useState } from 'react'
import { Heart } from 'lucide-react'
import { toggleFavorite } from '../api/adsApi'

function FavoriteButton({ adId, isFavorite: initialIsFavorite, onChange, size = 16 }) {
  const [isFavorite, setIsFavorite] = useState(Boolean(initialIsFavorite))
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleClick(event) {
    event.preventDefault()
    event.stopPropagation()
    if (isSubmitting) return

    const next = !isFavorite
    setIsSubmitting(true)
    try {
      await toggleFavorite(adId, next)
      setIsFavorite(next)
      onChange?.(next)
    } catch {
      // leave state unchanged on failure
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <button
      type="button"
      aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
      onClick={handleClick}
      disabled={isSubmitting}
      className={`flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 ${
        isFavorite ? 'text-olx' : 'text-gray-500'
      }`}
    >
      <Heart size={size} fill={isFavorite ? 'currentColor' : 'none'} />
    </button>
  )
}

export default FavoriteButton
