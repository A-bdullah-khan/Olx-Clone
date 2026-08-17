import { useEffect, useState } from 'react'
import { MapPin, Star } from 'lucide-react'
import AddressFormModal from '../../components/AddressFormModal'
import EmptyState from '../../components/EmptyState'
import { apiFetch } from '../../lib/apiClient'

function AddressesPage() {
  const [addresses, setAddresses] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)

  useEffect(() => {
    let isCancelled = false
    apiFetch('/addresses/')
      .then((data) => {
        if (!isCancelled) setAddresses(data)
      })
      .catch(() => {
        if (!isCancelled) setAddresses([])
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })
    return () => {
      isCancelled = true
    }
  }, [])

  function handleCreated(address) {
    setAddresses((prev) => [address, ...prev])
  }

  if (isLoading) return <p className="text-sm text-gray-400">Loading addresses…</p>

  return (
    <div>
      {addresses.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No Addresses Added"
          subtitle="Save an address to speed up checkout next time"
          actionLabel="+ Add New Address"
          onAction={() => setIsModalOpen(true)}
        />
      ) : (
        <div>
          <div className="mb-4 flex justify-end">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="rounded-md bg-olx px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-olx-hover"
            >
              + Add New Address
            </button>
          </div>

          <div className="space-y-3">
            {addresses.map((address) => (
              <div key={address.id} className="rounded-xl border border-gray-200 bg-white p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                      {address.full_name}
                      {address.is_default && (
                        <span className="flex items-center gap-1 rounded-full bg-olx-accent/20 px-2 py-0.5 text-xs font-medium text-olx-dark">
                          <Star size={11} fill="currentColor" /> Default
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      {address.address_line1}
                      {address.address_line2 ? `, ${address.address_line2}` : ''}, {address.city}
                      {address.postal_code ? ` ${address.postal_code}` : ''}, {address.country}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">{address.phone_number}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <AddressFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={handleCreated}
      />
    </div>
  )
}

export default AddressesPage
