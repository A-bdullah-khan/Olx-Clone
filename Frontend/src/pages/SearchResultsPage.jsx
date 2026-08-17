import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import AdCard from '../components/AdCard'
import EmptyState from '../components/EmptyState'
import { API_BASE_URL } from '../lib/api'
import { apiFetch } from '../lib/apiClient'

function toRelativePath(absoluteUrl) {
  return absoluteUrl.startsWith(API_BASE_URL) ? absoluteUrl.slice(API_BASE_URL.length) : absoluteUrl
}

function useTopLevelCategories() {
  const [categories, setCategories] = useState([])

  useEffect(() => {
    let isCancelled = false
    fetch(`${API_BASE_URL}/categories/`)
      .then((response) => response.json())
      .then((data) => {
        if (!isCancelled) setCategories(data)
      })
      .catch(() => {
        if (!isCancelled) setCategories([])
      })
    return () => {
      isCancelled = true
    }
  }, [])

  return categories
}

function FiltersSidebar({ searchParams, setSearchParams, categories }) {
  const activeCategory = searchParams.get('category') || ''
  const [minPrice, setMinPrice] = useState(searchParams.get('min_price') || '')
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max_price') || '')
  const [condition, setCondition] = useState({ new: false, used: false })

  useEffect(() => {
    setMinPrice(searchParams.get('min_price') || '')
    setMaxPrice(searchParams.get('max_price') || '')
  }, [searchParams])

  function applyPriceFilter(event) {
    event.preventDefault()
    const next = new URLSearchParams(searchParams)
    if (minPrice) next.set('min_price', minPrice)
    else next.delete('min_price')
    if (maxPrice) next.set('max_price', maxPrice)
    else next.delete('max_price')
    setSearchParams(next)
  }

  function selectCategory(slug) {
    const next = new URLSearchParams(searchParams)
    if (slug && slug !== activeCategory) next.set('category', slug)
    else next.delete('category')
    setSearchParams(next)
  }

  return (
    <aside className="h-fit space-y-6 rounded-xl border border-gray-200 bg-white p-4">
      <section>
        <h3 className="text-sm font-bold text-gray-900">Price</h3>
        <form onSubmit={applyPriceFilter} className="mt-3 space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              placeholder="Min"
              value={minPrice}
              onChange={(event) => setMinPrice(event.target.value)}
              className="w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
            />
            <span className="text-gray-400">-</span>
            <input
              type="number"
              min="0"
              placeholder="Max"
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
              className="w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-md bg-olx px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-olx-hover"
          >
            Apply
          </button>
        </form>
      </section>

      <section className="border-t border-gray-100 pt-4">
        <h3 className="text-sm font-bold text-gray-900">Categories</h3>
        <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto">
          {categories.map((category) => (
            <li key={category.id}>
              <button
                type="button"
                onClick={() => selectCategory(category.slug)}
                className={`w-full truncate rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                  activeCategory === category.slug
                    ? 'bg-olx/10 font-semibold text-olx-dark'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {category.name}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-gray-100 pt-4">
        <h3 className="text-sm font-bold text-gray-900">Condition</h3>
        <div className="mt-3 space-y-2">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={condition.new}
              onChange={(event) => setCondition((prev) => ({ ...prev, new: event.target.checked }))}
              className="h-4 w-4 rounded border-gray-300 text-olx focus:ring-teal-500"
            />
            New
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={condition.used}
              onChange={(event) => setCondition((prev) => ({ ...prev, used: event.target.checked }))}
              className="h-4 w-4 rounded border-gray-300 text-olx focus:ring-teal-500"
            />
            Used
          </label>
        </div>
      </section>
    </aside>
  )
}

function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const categories = useTopLevelCategories()

  const q = searchParams.get('q') || ''

  const [ads, setAds] = useState([])
  const [count, setCount] = useState(0)
  const [nextUrl, setNextUrl] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  useEffect(() => {
    let isCancelled = false
    setIsLoading(true)

    apiFetch(`/ads/?${searchParams.toString()}`)
      .then((data) => {
        if (isCancelled) return
        setAds(data.results ?? [])
        setCount(data.count ?? 0)
        setNextUrl(data.next)
      })
      .catch(() => {
        if (isCancelled) return
        setAds([])
        setCount(0)
        setNextUrl(null)
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [searchParams])

  function handleLoadMore() {
    if (!nextUrl) return
    setIsLoadingMore(true)
    apiFetch(toRelativePath(nextUrl))
      .then((data) => {
        setAds((prev) => [...prev, ...(data.results ?? [])])
        setNextUrl(data.next)
      })
      .finally(() => setIsLoadingMore(false))
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[260px_1fr]">
      <FiltersSidebar searchParams={searchParams} setSearchParams={setSearchParams} categories={categories} />

      <div>
        <h1 className="mb-4 text-lg font-bold text-gray-900">
          {q ? (
            <>
              {count} result{count === 1 ? '' : 's'} for &ldquo;{q}&rdquo;
            </>
          ) : (
            <>
              {count} ad{count === 1 ? '' : 's'} found
            </>
          )}
        </h1>

        {isLoading && <p className="text-sm text-gray-400">Searching…</p>}

        {!isLoading && ads.length === 0 && (
          <EmptyState
            icon={SearchX}
            title={q ? `No results found for "${q}"` : 'No results found'}
            subtitle="Try adjusting your search or filters."
          />
        )}

        {!isLoading && ads.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {ads.map((ad) => (
                <AdCard key={ad.id} ad={ad} />
              ))}
            </div>

            {nextUrl && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  className="rounded-md border border-olx px-5 py-2 text-sm font-semibold text-olx transition-colors hover:bg-olx hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoadingMore ? 'Loading…' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default SearchResultsPage
