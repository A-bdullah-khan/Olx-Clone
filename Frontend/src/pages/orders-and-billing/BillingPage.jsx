import { useEffect, useState } from 'react'
import { CreditCard } from 'lucide-react'
import EmptyState from '../../components/EmptyState'
import { apiFetch } from '../../lib/apiClient'

function BillingPage() {
  const [cards, setCards] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isCancelled = false
    apiFetch('/payment-methods/')
      .then((data) => {
        if (!isCancelled) setCards(data)
      })
      .catch(() => {
        if (!isCancelled) setCards([])
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })
    return () => {
      isCancelled = true
    }
  }, [])

  if (isLoading) return <p className="text-sm text-gray-400">Loading payment options…</p>

  if (cards.length === 0) {
    return (
      <EmptyState
        icon={CreditCard}
        title="No Cards Saved"
        subtitle="Your saved payment methods will appear here"
      />
    )
  }

  return (
    <div className="space-y-3">
      {cards.map((card) => (
        <div
          key={card.id}
          className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-olx/10 text-olx">
              <CreditCard size={20} />
            </span>
            <div>
              <p className="text-sm font-semibold text-gray-800">
                {card.brand || 'Card'} •••• {card.last4}
              </p>
              <p className="text-xs text-gray-400">
                Expires {String(card.expiry_month).padStart(2, '0')}/{card.expiry_year}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default BillingPage
