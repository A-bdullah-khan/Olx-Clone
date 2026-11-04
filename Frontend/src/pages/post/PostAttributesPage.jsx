import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useCategories } from '../../lib/useCategories'
import { useCities } from '../../lib/useCities'
import { useBrands } from '../../lib/useBrands'
import { createAd } from '../../api/adsApi'
import AdFormFields from './components/AdFormFields'
import CategoryBreadcrumb from './components/CategoryBreadcrumb'
import ImageUploader from './components/ImageUploader'
import PostingTips from './components/PostingTips'
import { useImageAttachments } from './components/useImageAttachments'

const GENERIC_ERROR = 'Could not post your ad. Please try again.'
// Server error keys that have their own spot in the form; anything else is shown in the banner.
const INLINE_ERROR_FIELDS = ['condition', 'brand', 'title', 'description', 'location', 'price', 'phone_number', 'images']
const GENERAL_ERROR_KEYS = ['detail', 'error', 'non_field_errors']

/** Turn a DRF error payload ({ field: [msg] } / { detail: msg }) into { field: msg, general?: msg }. */
function normalizeAdErrors(payload) {
  if (!payload || typeof payload !== 'object') return { general: GENERIC_ERROR }

  const errors = {}
  for (const [key, value] of Object.entries(payload)) {
    const message = Array.isArray(value) ? value[0] : value
    if (typeof message !== 'string' || !message) continue

    if (INLINE_ERROR_FIELDS.includes(key)) {
      errors[key] = message
    } else if (!errors.general) {
      errors.general = GENERAL_ERROR_KEYS.includes(key) ? message : `${key.replace(/_/g, ' ')}: ${message}`
    }
  }
  return Object.keys(errors).length > 0 ? errors : { general: GENERIC_ERROR }
}

function PostAttributesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const categoryId = searchParams.get('category')
  const subcategoryId = searchParams.get('subcategory')

  const { categories, isLoading: isLoadingCategories } = useCategories()
  const { cities, isLoading: isLoadingCities } = useCities()
  const { brands, isLoading: isLoadingBrands } = useBrands(subcategoryId)
  const { images, addImages, removeImage, limitNotice } = useImageAttachments()

  const [fields, setFields] = useState(() => ({
    condition: 'used',
    brand: '',
    title: '',
    description: '',
    locationId: '',
    price: '',
    name: `${user?.first_name || ''} ${user?.last_name || ''}`.trim(),
    phone: (user?.phone_number || '').replace(/^\+?92/, ''),
    showPhone: true,
  }))
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Brands are per-subcategory, so a previously picked brand no longer applies.
  useEffect(() => {
    setFields((prev) => ({ ...prev, brand: '' }))
  }, [subcategoryId])

  if (!categoryId || !subcategoryId) {
    return <Navigate to="/post" replace />
  }

  const category = categories.find((item) => String(item.id) === categoryId)
  const subcategory = category?.subcategories.find((item) => String(item.id) === subcategoryId)

  function updateField(field, value) {
    setFields((prev) => ({ ...prev, [field]: value }))
  }

  function buildFormData() {
    const formData = new FormData()
    formData.append('category', categoryId)
    formData.append('subcategory', subcategoryId)
    formData.append('brand', fields.brand)
    formData.append('condition', fields.condition)
    formData.append('title', fields.title)
    formData.append('description', fields.description)
    formData.append('price', fields.price)
    if (fields.locationId) formData.append('location', fields.locationId)
    formData.append('phone_number', fields.phone ? `+92${fields.phone}` : '')
    formData.append('show_phone', fields.showPhone ? 'true' : 'false')
    // Appended in display order, so the first image (the cover) is the first file the backend receives.
    images.forEach((img) => formData.append('images', img.file))
    return formData
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})

    if (Number(fields.price) < 0) {
      setErrors({ price: 'Price cannot be negative.' })
      return
    }

    setIsSubmitting(true)
    try {
      await createAd(buildFormData())
      navigate('/myads')
    } catch (error) {
      setErrors(normalizeAdErrors(error.payload))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
      <div>
        <CategoryBreadcrumb category={category} subcategory={subcategory} isLoading={isLoadingCategories} />

        <form onSubmit={handleSubmit} noValidate aria-busy={isSubmitting} className="relative">
          <fieldset disabled={isSubmitting} className="min-w-0 space-y-6">
            <section className="rounded-xl border border-gray-200 bg-white p-4">
              <h2 className="mb-3 text-sm font-bold text-gray-900">Photos</h2>
              <ImageUploader
                images={images}
                onAdd={addImages}
                onRemove={removeImage}
                error={limitNotice || errors.images}
              />
            </section>

            <AdFormFields
              values={fields}
              onChange={updateField}
              errors={errors}
              brands={brands}
              isLoadingBrands={isLoadingBrands}
              cities={cities}
              isLoadingCities={isLoadingCities}
            />

            {errors.general && (
              <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                {errors.general}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-[#002f34] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-olx-hover disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isSubmitting ? 'Posting…' : 'Post Now'}
            </button>
          </fieldset>

          {isSubmitting && (
            <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/60">
              <span className="flex items-center gap-2 rounded-lg bg-white px-4 py-3 text-sm font-medium text-gray-700 shadow-lg">
                <Loader2 size={18} className="animate-spin text-olx" />
                Uploading your ad…
              </span>
            </div>
          )}
        </form>
      </div>

      <PostingTips />
    </div>
  )
}

export default PostAttributesPage
