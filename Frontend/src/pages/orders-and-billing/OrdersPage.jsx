import { useEffect, useState } from 'react'
import { PackageX } from 'lucide-react'
import EmptyState from '../../components/EmptyState'
import { apiFetch } from '../../lib/apiClient'

function OrdersPage() {
  const [orders, setOrders] = useState([])

  useEffect(() => {
    let isCancelled = false
    apiFetch('/orders/')
      .then((data) => {
        if (!isCancelled) setOrders(data)
      })
      .catch(() => {
        if (!isCancelled) setOrders([])
      })
    return () => {
      isCancelled = true
    }
  }, [])

  const tabs = [
    { label: 'All Orders', count: orders.length },
    { label: 'To Ship', count: 0 },
    { label: 'To Receive', count: 0 },
    { label: 'Delivered', count: 0 },
    { label: 'To Review', count: 0 },
  ]

  return (
    <div>
      <div className="mb-6 flex gap-6 overflow-x-auto border-b border-gray-200">
        {tabs.map((tab, index) => (
          <button
            key={tab.label}
            type="button"
            className={`shrink-0 whitespace-nowrap border-b-2 pb-3 text-sm font-medium transition-colors ${
              index === 0 ? 'border-olx text-olx-dark' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {orders.length === 0 && (
        <EmptyState
          icon={PackageX}
          title="Your order list is empty"
          subtitle="Explore OLX today to find great deals"
          actionLabel="Continue Shopping"
          actionTo="/"
        />
      )}
    </div>
  )
}

export default OrdersPage
