import { ImageOff } from 'lucide-react'

export function formatPrice(price) {
  const value = Number(price)
  return `Rs ${Number.isFinite(value) ? value.toLocaleString('en-PK') : price}`
}

function AdCard({ ad, footer, overlay }) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative flex aspect-[4/3] items-center justify-center bg-gray-100">
        {ad.image ? (
          <img src={ad.image} alt={ad.title} className="h-full w-full object-cover" />
        ) : (
          <ImageOff size={28} className="text-gray-300" />
        )}
        {overlay && <div className="absolute right-2 top-2">{overlay}</div>}
      </div>

      <div className="p-3">
        <p className="text-base font-bold text-olx-dark">{formatPrice(ad.price)}</p>
        <p className="mt-1 truncate text-sm text-gray-700">{ad.title}</p>
        {ad.location_name && <p className="mt-0.5 truncate text-xs text-gray-400">{ad.location_name}</p>}
        {footer}
      </div>
    </div>
  )
}

export default AdCard
