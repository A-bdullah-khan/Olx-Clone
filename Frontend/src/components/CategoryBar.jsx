import { useEffect, useRef, useState } from 'react'
import {
  Baby,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  ChevronDown,
  Dog,
  Grid3x3,
  Shirt,
  Smartphone,
  Sofa,
  Tag,
  Tv,
  Wrench,
} from 'lucide-react'
import { API_BASE_URL } from '../lib/api'

const CATEGORY_ICONS = {
  Baby,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  Dog,
  Shirt,
  Smartphone,
  Sofa,
  Tv,
  Wrench,
}

function getCategoryIcon(iconName) {
  return CATEGORY_ICONS[iconName] || Tag
}

function useCategories() {
  const [categories, setCategories] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    let isCancelled = false

    async function fetchCategories() {
      setIsLoading(true)
      setHasError(false)
      try {
        const response = await fetch(`${API_BASE_URL}/categories/`)
        if (!response.ok) throw new Error('Failed to fetch categories')
        const data = await response.json()
        if (!isCancelled) setCategories(data)
      } catch {
        if (!isCancelled) setHasError(true)
      } finally {
        if (!isCancelled) setIsLoading(false)
      }
    }

    fetchCategories()
    return () => {
      isCancelled = true
    }
  }, [])

  return { categories, isLoading, hasError }
}

function MegaMenu({ categories, onSelect }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const activeCategory = categories[activeIndex]

  if (!activeCategory) return null

  const ActiveIcon = getCategoryIcon(activeCategory.icon_name)

  return (
    <div className="animate-mega-menu absolute left-0 top-full z-30 mt-2 flex w-[680px] overflow-hidden rounded-xl border border-gray-100 bg-white shadow-2xl ring-1 ring-black/5">
      <ul className="w-64 shrink-0 space-y-0.5 border-r border-gray-100 bg-gray-50/70 p-2">
        {categories.map(({ id, name, icon_name: iconName }, index) => {
          const Icon = getCategoryIcon(iconName)
          const isActive = index === activeIndex
          return (
            <li key={id}>
              <button
                type="button"
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                onClick={() => onSelect(name)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-all ${
                  isActive
                    ? 'bg-white font-semibold text-olx shadow-sm ring-1 ring-black/5'
                    : 'text-gray-600 hover:bg-white/80 hover:text-olx'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-olx text-olx-accent' : 'bg-white text-gray-400 ring-1 ring-gray-200'
                  }`}
                >
                  <Icon size={16} className="shrink-0" />
                </span>
                <span className="truncate">{name}</span>
              </button>
            </li>
          )
        })}
      </ul>

      <div className="flex-1 p-6">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-olx text-olx-accent">
            <ActiveIcon size={18} />
          </span>
          <div>
            <h3 className="text-base font-bold text-olx-dark">{activeCategory.name}</h3>
            <span className="mt-1 block h-0.5 w-8 rounded-full bg-olx-accent" />
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-x-6 gap-y-1">
          {activeCategory.subcategories.map((subcategory) => (
            <li key={subcategory.id}>
              <button
                type="button"
                onClick={() => onSelect(subcategory.name)}
                className="group flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm text-gray-600 transition-colors hover:bg-olx/5 hover:text-olx"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-olx-accent ring-4 ring-olx-accent/10 transition-transform group-hover:scale-125" />
                <span className="truncate">{subcategory.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function AllCategoriesDropdown({ categories }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  function close() {
    setIsOpen(false)
  }

  useEffect(() => {
    if (!isOpen) return undefined

    function handlePointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        close()
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') close()
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div
      ref={containerRef}
      className="relative my-2 shrink-0 border-r border-gray-200 pr-3"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={close}
    >
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className={`flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
          isOpen ? 'bg-olx text-white' : 'text-olx-dark hover:bg-olx/5'
        }`}
      >
        <Grid3x3 size={18} className="shrink-0" />
        All Categories
        <ChevronDown
          size={16}
          className={`shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && categories.length > 0 && <MegaMenu categories={categories} onSelect={close} />}
    </div>
  )
}

function CategoryBar() {
  const { categories, isLoading, hasError } = useCategories()

  return (
    <nav className="w-full border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-stretch gap-2 px-4">
        <AllCategoriesDropdown categories={categories} />

        <ul className="flex flex-1 gap-6 overflow-x-auto scrollbar-hide">
          {isLoading && (
            <li className="flex shrink-0 items-center py-3 text-sm text-gray-400">Loading…</li>
          )}
          {!isLoading && hasError && (
            <li className="flex shrink-0 items-center py-3 text-sm text-red-500">
              Couldn't load categories
            </li>
          )}
          {!isLoading &&
            !hasError &&
            categories.map(({ id, name }) => (
              <li key={id} className="shrink-0">
                <button
                  type="button"
                  className="flex items-center whitespace-nowrap border-b-2 border-transparent py-3 text-sm text-gray-600 transition-colors hover:border-olx hover:text-olx"
                >
                  {name}
                </button>
              </li>
            ))}
        </ul>
      </div>
    </nav>
  )
}

export default CategoryBar
