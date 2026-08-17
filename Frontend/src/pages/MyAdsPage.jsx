import { useEffect, useState } from 'react'
import { PackageSearch } from 'lucide-react'
import AdCard from '../components/AdCard'
import EmptyState from '../components/EmptyState'
import { apiFetch } from '../lib/apiClient'

function StatusBadge({ status }) {
  const isActive = status === 'active'
  return (
    <span
      className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        isActive ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'
      }`}
    >
      {isActive ? 'Active' : 'Expired'}
    </span>
  )
}

function MyAdsPage() {
  const [ads, setAds] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isCancelled = false

    apiFetch('/ads/my-ads/')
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
            <AdCard key={ad.id} ad={ad} footer={<StatusBadge status={ad.status} />} />
          ))}
        </div>
      )}
    </div>
  )
}

export default MyAdsPage
