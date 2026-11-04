import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { getCategoryIcon } from '../../lib/categoryIcons'
import { useCategories } from '../../lib/useCategories'

function CategoryGrid({ categories, onSelect }) {
  return (
    <div>
      <h1 className="mb-6 text-xl font-bold text-gray-900">Choose a category</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {categories.map((category) => {
          const Icon = getCategoryIcon(category.icon_name)
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelect(category)}
              className="flex flex-col items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-8 text-center transition-colors hover:border-olx hover:bg-olx/5"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-olx text-olx-accent">
                <Icon size={26} />
              </span>
              <span className="text-sm font-medium text-gray-800">{category.name}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function CategoryColumns({ categories, selectedCategory, onSelectCategory, onSelectSubcategory }) {
  return (
    <div>
      <h1 className="mb-6 text-xl font-bold text-gray-900">Choose a category</h1>
      <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-gray-200 bg-white sm:grid-cols-2">
        <ul className="divide-y divide-gray-100 border-b border-gray-100 sm:border-b-0 sm:border-r">
          {categories.map((category) => {
            const Icon = getCategoryIcon(category.icon_name)
            const isSelected = category.id === selectedCategory.id
            return (
              <li key={category.id}>
                <button
                  type="button"
                  onClick={() => onSelectCategory(category)}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition-colors ${
                    isSelected ? 'bg-olx/10 font-semibold text-olx-dark' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={18} className={isSelected ? 'text-olx' : 'text-gray-400'} />
                    {category.name}
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-gray-300" />
                </button>
              </li>
            )
          })}
        </ul>

        <ul className="divide-y divide-gray-100">
          {selectedCategory.subcategories.map((subcategory) => (
            <li key={subcategory.id}>
              <button
                type="button"
                onClick={() => onSelectSubcategory(subcategory)}
                className="flex w-full items-center px-4 py-3 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50 hover:text-olx"
              >
                {subcategory.name}
              </button>
            </li>
          ))}
          {selectedCategory.subcategories.length === 0 && (
            <li className="px-4 py-3 text-sm text-gray-400">No subcategories available</li>
          )}
        </ul>
      </div>
    </div>
  )
}

function CategorySelectorPage() {
  const navigate = useNavigate()
  const { categories, isLoading, retry } = useCategories()
  const [selectedCategory, setSelectedCategory] = useState(null)

  function handleSelectSubcategory(subcategory) {
    navigate(`/post/attributes?category=${selectedCategory.id}&subcategory=${subcategory.id}`)
  }

  return (
    <div className="mx-auto max-w-3xl">
      {isLoading && <p className="text-sm text-gray-400">Loading categories…</p>}

      {!isLoading && categories.length === 0 && (
        <p role="alert" className="text-sm text-gray-600">
          Could not load categories.{' '}
          <button type="button" onClick={retry} className="font-semibold text-blue-600 hover:underline">
            Try again
          </button>
        </p>
      )}

      {!isLoading && categories.length > 0 && !selectedCategory && (
        <CategoryGrid categories={categories} onSelect={setSelectedCategory} />
      )}

      {!isLoading && selectedCategory && (
        <CategoryColumns
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onSelectSubcategory={handleSelectSubcategory}
        />
      )}
    </div>
  )
}

export default CategorySelectorPage
