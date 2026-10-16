import { Link } from 'react-router-dom'
import { ArrowRight, PackageOpen, RefreshCw } from 'lucide-react'
import AdCard from '../components/AdCard'
import EmptyState from '../components/EmptyState'
import { fetchAds } from '../api/adsApi'
import { useAsync } from '../hooks/useAsync'
import { getCategoryIcon } from '../lib/categoryIcons'
import { useCategories } from '../lib/useCategories'

const SKELETON_AD_COUNT = 10
const SKELETON_CATEGORY_COUNT = 8

function HeroBanner() {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-olx px-6 py-10 text-white sm:px-10 sm:py-14">
      <div
        aria-hidden="true"
        className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-olx-accent/20 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-olx-hover/40 blur-2xl"
      />

      <div className="relative max-w-xl">
        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">Sell what you don&rsquo;t use!</h1>
        <p className="mt-3 text-sm text-white/80 sm:text-base">
          Post an ad in minutes and reach buyers in your city. Phones, cars, furniture and more.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/post"
            className="inline-flex items-center gap-2 rounded-md bg-olx-accent px-5 py-2.5 text-sm font-bold text-olx-dark transition-colors hover:bg-white"
          >
            <span className="text-lg leading-none">+</span> Post an Ad
          </Link>
          <Link
            to="/search"
            className="inline-flex items-center gap-2 rounded-md border border-white/40 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
          >
            Browse all ads <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  )
}

function CategoryGrid() {
  const { categories, isLoading, hasError } = useCategories()

  if (hasError) return null

  return (
    <section>
      <h2 className="mb-4 text-lg font-bold text-gray-900">All categories</h2>
      <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-8">
        {isLoading
          ? Array.from({ length: SKELETON_CATEGORY_COUNT }, (_, index) => (
              <li key={index} className="flex animate-pulse flex-col items-center gap-2 p-2">
                <span className="h-14 w-14 rounded-full bg-gray-200" />
                <span className="h-3 w-16 rounded bg-gray-200" />
              </li>
            ))
          : categories.map((category) => {
              const Icon = getCategoryIcon(category.icon_name)
              return (
                <li key={category.id}>
                  <Link
                    to={`/search?category=${encodeURIComponent(category.slug)}`}
                    className="group flex flex-col items-center gap-2 rounded-xl p-2 text-center"
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-olx-accent/15 text-olx transition-colors group-hover:bg-olx group-hover:text-white">
                      <Icon size={26} strokeWidth={1.75} />
                    </span>
                    <span className="line-clamp-2 text-xs font-medium text-gray-700 group-hover:text-olx">
                      {category.name}
                    </span>
                  </Link>
                </li>
              )
            })}
      </ul>
    </section>
  )
}

function AdCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="aspect-[4/3] bg-gray-200" />
      <div className="space-y-2 p-3">
        <div className="h-4 w-1/2 rounded bg-gray-200" />
        <div className="h-3 w-4/5 rounded bg-gray-200" />
        <div className="h-3 w-1/3 rounded bg-gray-100" />
      </div>
    </div>
  )
}

function RecentListings() {
  const { data, loading, error, retry } = useAsync(() => fetchAds({ ordering: '-created_at' }), [])
  const ads = data?.results ?? []

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Fresh recommendations</h2>
        {ads.length > 0 && (
          <Link
            to="/search"
            className="inline-flex items-center gap-1 text-sm font-semibold text-olx hover:text-olx-hover"
          >
            View all <ArrowRight size={14} />
          </Link>
        )}
      </div>

      {loading && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: SKELETON_AD_COUNT }, (_, index) => (
            <AdCardSkeleton key={index} />
          ))}
        </div>
      )}

      {!loading && error && (
        <EmptyState
          icon={RefreshCw}
          title="Couldn't load listings"
          subtitle="Check your connection and try again."
          actionLabel="Retry"
          onAction={retry}
        />
      )}

      {!loading && !error && ads.length === 0 && (
        <EmptyState
          icon={PackageOpen}
          title="No ads yet"
          subtitle="Be the first to post something for sale."
          actionLabel="Post an Ad"
          actionTo="/post"
        />
      )}

      {!loading && !error && ads.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {ads.map((ad) => (
            <AdCard key={ad.id} ad={ad} />
          ))}
        </div>
      )}
    </section>
  )
}

function HomePage() {
  return (
    <div className="space-y-10">
      <HeroBanner />
      <CategoryGrid />
      <RecentListings />
    </div>
  )
}

export default HomePage
