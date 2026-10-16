import { Link } from 'react-router-dom'

/**
 * "Category / Subcategory" summary with a link back to the category picker.
 *
 * @param {object} props
 * @param {{name: string}} [props.category]
 * @param {{name: string}} [props.subcategory]
 * @param {boolean} [props.isLoading]
 */
function CategoryBreadcrumb({ category, subcategory, isLoading = false }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-olx/5 px-4 py-3">
      <span className="text-sm text-gray-700">
        {isLoading ? (
          'Loading category…'
        ) : (
          <>
            <span className="font-semibold text-olx-dark">{category?.name}</span>
            {subcategory && <> / {subcategory.name}</>}
          </>
        )}
      </span>
      <Link to="/post" className="text-sm font-semibold text-blue-600 hover:underline">
        Change
      </Link>
    </div>
  )
}

export default CategoryBreadcrumb
