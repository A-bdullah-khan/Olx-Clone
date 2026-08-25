import { useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import AdCard from '../components/AdCard'
import EmptyState from '../components/EmptyState'
import { fetchFavorites } from '../api/userApi'

function FavoritesPage() {
  const [ads, setAds] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isCancelled = false

    fetchFavorites()
      .then((data) => {
        if (!isCancelled) setAds(data)
      })
      .catch(() => {
        if (!isCancelled) setAds([])
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [])

  function handleFavoriteChange(adId, isFavorite) {
    if (!isFavorite) setAds((prev) => prev.filter((ad) => ad.id !== adId))
  }

  return (
    <div>
      <h1 className="mb-6 text-xl font-bold text-gray-900">Favorites & Saved Searches</h1>

      {isLoading && <p className="text-sm text-gray-400">Loading your favorites…</p>}

      {!isLoading && ads.length === 0 && (
        <EmptyState
          icon={Heart}
          title="You haven't added any favorites yet"
          subtitle="Tap the heart icon on an ad to save it here for later."
          actionLabel="Explore Ads"
          actionTo="/"
        />
      )}

      {!isLoading && ads.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {ads.map((ad) => (
            <AdCard
              key={ad.id}
              ad={ad}
              onFavoriteChange={(isFavorite) => handleFavoriteChange(ad.id, isFavorite)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default FavoritesPage
