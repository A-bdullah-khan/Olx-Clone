import { useState } from 'react'
import { X } from 'lucide-react'
import { apiFetch } from '../lib/apiClient'

const initialForm = {
  full_name: '',
  phone_number: '',
  address_line1: '',
  address_line2: '',
  city: '',
  postal_code: '',
  country: 'Pakistan',
  is_default: false,
}

function inputClasses(hasError) {
  return `w-full rounded-lg border px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:ring-2 ${
    hasError
      ? 'border-red-400 focus:border-red-400 focus:ring-red-200'
      : 'border-gray-300 focus:border-teal-500 focus:ring-teal-500'
  }`
}

function AddressFormModal({ isOpen, onClose, onCreated }) {
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen) return null

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined, general: undefined }))
  }

  function handleClose() {
    setForm(initialForm)
    setErrors({})
    onClose?.()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setIsSubmitting(true)
    try {
      const address = await apiFetch('/addresses/', { method: 'POST', body: JSON.stringify(form) })
      onCreated?.(address)
      handleClose()
    } catch (error) {
      setErrors(error.payload || { general: 'Could not save this address. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl">
        <button
          type="button"
          aria-label="Close"
          onClick={handleClose}
          className="absolute right-5 top-5 rounded-full p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
        >
          <X size={20} />
        </button>

        <h2 className="mb-6 text-xl font-bold text-gray-900">Add New Address</h2>

        {errors.general && (
          <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{errors.general}</p>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="flex gap-3">
            <div className="flex-1">
              <label htmlFor="full_name" className="mb-1 block text-sm font-medium text-gray-700">
                Full name
              </label>
              <input
                id="full_name"
                type="text"
                required
                value={form.full_name}
                onChange={(event) => updateField('full_name', event.target.value)}
                className={inputClasses(Boolean(errors.full_name))}
              />
            </div>
            <div className="flex-1">
              <label htmlFor="phone_number" className="mb-1 block text-sm font-medium text-gray-700">
                Phone number
              </label>
              <input
                id="phone_number"
                type="text"
                required
                value={form.phone_number}
                onChange={(event) => updateField('phone_number', event.target.value)}
                className={inputClasses(Boolean(errors.phone_number))}
              />
            </div>
          </div>

          <div>
            <label htmlFor="address_line1" className="mb-1 block text-sm font-medium text-gray-700">
              Address line 1
            </label>
            <input
              id="address_line1"
              type="text"
              required
              value={form.address_line1}
              onChange={(event) => updateField('address_line1', event.target.value)}
              className={inputClasses(Boolean(errors.address_line1))}
            />
          </div>

          <div>
            <label htmlFor="address_line2" className="mb-1 block text-sm font-medium text-gray-700">
              Address line 2 <span className="text-gray-400">(optional)</span>
            </label>
            <input
              id="address_line2"
              type="text"
              value={form.address_line2}
              onChange={(event) => updateField('address_line2', event.target.value)}
              className={inputClasses(Boolean(errors.address_line2))}
            />
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label htmlFor="city" className="mb-1 block text-sm font-medium text-gray-700">
                City
              </label>
              <input
                id="city"
                type="text"
                required
                value={form.city}
                onChange={(event) => updateField('city', event.target.value)}
                className={inputClasses(Boolean(errors.city))}
              />
            </div>
            <div className="flex-1">
              <label htmlFor="postal_code" className="mb-1 block text-sm font-medium text-gray-700">
                Postal code
              </label>
              <input
                id="postal_code"
                type="text"
                value={form.postal_code}
                onChange={(event) => updateField('postal_code', event.target.value)}
                className={inputClasses(Boolean(errors.postal_code))}
              />
            </div>
          </div>

          <div>
            <label htmlFor="country" className="mb-1 block text-sm font-medium text-gray-700">
              Country
            </label>
            <input
              id="country"
              type="text"
              required
              value={form.country}
              onChange={(event) => updateField('country', event.target.value)}
              className={inputClasses(Boolean(errors.country))}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(event) => updateField('is_default', event.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-olx focus:ring-teal-500"
            />
            Set as default address
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-[#002f34] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-olx-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Saving...' : 'Save Address'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default AddressFormModal
