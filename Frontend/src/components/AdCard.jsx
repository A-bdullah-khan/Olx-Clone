import { Link } from 'react-router-dom'
import AdPhoto from './AdPhoto'
import FavoriteButton from './FavoriteButton'
import { useAuth } from '../context/AuthContext'
import { formatPrice } from '../lib/format'

function AdCard({ ad, footer, overlay, onFavoriteChange }) {
  const { user, isAuthenticated } = useAuth()
  const isOwnAd = isAuthenticated && user?.id === ad.owner_id
  const showFavorite = isAuthenticated && !isOwnAd

  return (
    <Link
      to={`/ad/${ad.id}`}
      className="block overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative flex aspect-[4/3] items-center justify-center bg-gray-100">
        <AdPhoto src={ad.image} alt={ad.title} />
        {(overlay || showFavorite) && (
          <div
            className="absolute right-2 top-2 flex flex-col items-end gap-2"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
            }}
          >
            {overlay}
            {showFavorite && (
              <FavoriteButton adId={ad.id} isFavorite={ad.is_favorite} onChange={onFavoriteChange} />
            )}
          </div>
        )}
      </div>

      <div className="p-3">
        <p className="text-base font-bold text-olx-dark">{formatPrice(ad.price)}</p>
        <p className="mt-1 truncate text-sm text-gray-700">{ad.title}</p>
        {ad.location_name && <p className="mt-0.5 truncate text-xs text-gray-400">{ad.location_name}</p>}
        {footer}
      </div>
    </Link>
  )
}

export default AdCard
