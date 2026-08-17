import { Link } from 'react-router-dom'

function EmptyState({ icon: Icon, title, subtitle, actionLabel, actionTo, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-6 py-16 text-center">
      {Icon && (
        <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gray-100 text-gray-400">
          <Icon size={36} strokeWidth={1.5} />
        </span>
      )}
      <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
      {subtitle && <p className="mt-1.5 max-w-sm text-sm text-gray-500">{subtitle}</p>}

      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-6 rounded-md bg-olx px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-olx-hover"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 rounded-md bg-olx px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-olx-hover"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}

export default EmptyState
