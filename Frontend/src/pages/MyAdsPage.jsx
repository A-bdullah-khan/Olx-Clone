import { useEffect, useState } from 'react'
import { PackageSearch, Trash2 } from 'lucide-react'
import AdCard from '../components/AdCard'
import EmptyState from '../components/EmptyState'
import { deleteAd, fetchMyAds, updateAdStatus } from '../api/adsApi'

const STATUS_STYLES = {
  active: 'bg-green-100 text-green-700',
  sold: 'bg-blue-100 text-blue-700',
  expired: 'bg-gray-200 text-gray-600',
}

const STATUS_LABELS = {
  active: 'Active',
  sold: 'Sold',
  expired: 'Expired',
}

function StatusBadge({ status }) {
  return (
    <span
      className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        STATUS_STYLES[status] || STATUS_STYLES.expired
      }`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  )
}

function MyAdsPage() {
  const [ads, setAds] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [deletingId, setDeletingId] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)

  useEffect(() => {
    let isCancelled = false

    fetchMyAds()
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

  async function handleDelete(adId) {
    setDeletingId(adId)
    try {
      await deleteAd(adId)
      setAds((prev) => prev.filter((ad) => ad.id !== adId))
    } finally {
      setDeletingId(null)
    }
  }

  async function handleToggleStatus(ad) {
    const nextStatus = ad.status === 'sold' ? 'active' : 'sold'
    setUpdatingId(ad.id)
    try {
      const updated = await updateAdStatus(ad.id, nextStatus)
      setAds((prev) => prev.map((item) => (item.id === ad.id ? updated : item)))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div>
      <h1 className="mb-6 text-xl font-bold text-gray-900">My Ads</h1>

      {isLoading && <p className="text-sm text-gray-400">Loading your ads…</p>}

      {!isLoading && ads.length === 0 && (
        <EmptyState
          icon={PackageSearch}
          title="You haven't posted any ads yet"
          subtitle="Once you post an ad, it will show up here with its status."
          actionLabel="Start Selling"
          actionTo="/"
        />
      )}

      {!isLoading && ads.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {ads.map((ad) => (
            <AdCard
              key={ad.id}
              ad={ad}
              footer={
                <div>
                  <StatusBadge status={ad.status} />
                  <button
                    type="button"
                    disabled={updatingId === ad.id}
                    onClick={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      handleToggleStatus(ad)
                    }}
                    className="mt-2 block w-full rounded-md border border-gray-300 px-2 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:border-olx hover:text-olx disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {updatingId === ad.id
                      ? 'Updating…'
                      : ad.status === 'sold'
                        ? 'Mark as Active'
                        : 'Mark as Sold'}
                  </button>
                </div>
              }
              overlay={
                <button
                  type="button"
                  aria-label="Delete ad"
                  disabled={deletingId === ad.id}
                  onClick={() => handleDelete(ad.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-red-500 shadow hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Trash2 size={16} />
                </button>
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default MyAdsPage
