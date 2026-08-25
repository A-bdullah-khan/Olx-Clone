import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ImagePlus, Lightbulb, ShieldCheck, Sparkles, X } from 'lucide-react'
import Toggle from '../../components/Toggle'
import { useAuth } from '../../context/AuthContext'
import { useCategories } from '../../lib/useCategories'
import { useCities } from '../../lib/useCities'
import { useBrands } from '../../lib/useBrands'
import { createAd } from '../../api/adsApi'

const MAX_IMAGES = 11
const TOTAL_SLOTS = 12
const TITLE_MAX_LENGTH = 70
const DESCRIPTION_MAX_LENGTH = 4096

function ImageUploader({ images, onAdd, onRemove }) {
  const inputRef = useRef(null)

  function handleFiles(event) {
    const files = Array.from(event.target.files || [])
    onAdd(files)
    event.target.value = ''
  }

  const emptySlots = Math.max(0, TOTAL_SLOTS - 1 - images.length)

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={handleFiles}
      />
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={images.length >= MAX_IMAGES}
          className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-gray-300 text-gray-400 transition-colors hover:border-olx hover:text-olx disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white">
            <ImagePlus size={18} />
          </span>
          <span className="text-xs font-medium">Add Photos</span>
        </button>

        {images.map((img, index) => (
          <div
            key={img.previewUrl}
            className="relative aspect-square overflow-hidden rounded-lg border border-gray-200"
          >
            <img src={img.previewUrl} alt="" className="h-full w-full object-cover" />
            {index === 0 && (
              <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                Cover
              </span>
            )}
            <button
              type="button"
              aria-label="Remove photo"
              onClick={() => onRemove(index)}
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
            >
              <X size={14} />
            </button>
          </div>
        ))}

        {Array.from({ length: emptySlots }).map((_, index) => (
          <div
            // eslint-disable-next-line react/no-array-index-key
            key={`empty-${index}`}
            className="aspect-square rounded-lg border border-dashed border-gray-200 bg-gray-50"
          />
        ))}
      </div>
      <p className="mt-2 text-xs text-gray-400">Add up to {MAX_IMAGES} photos. The first photo is your cover.</p>
    </div>
  )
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

  const [images, setImages] = useState([])
  const [condition, setCondition] = useState('used')
  const [brand, setBrand] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [locationId, setLocationId] = useState('')
  const [price, setPrice] = useState('')
  const [name, setName] = useState(() => `${user?.first_name || ''} ${user?.last_name || ''}`.trim())
  const [phone, setPhone] = useState(() => (user?.phone_number || '').replace(/^\+?92/, ''))
  const [showPhone, setShowPhone] = useState(true)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(
    () => () => {
      images.forEach((img) => URL.revokeObjectURL(img.previewUrl))
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  useEffect(() => {
    setBrand('')
  }, [subcategoryId])

  if (!categoryId || !subcategoryId) {
    return <Navigate to="/post" replace />
  }

  const category = categories.find((item) => String(item.id) === categoryId)
  const subcategory = category?.subcategories.find((item) => String(item.id) === subcategoryId)

  function addImages(files) {
    const room = MAX_IMAGES - images.length
    const accepted = files.slice(0, room).map((file) => ({ file, previewUrl: URL.createObjectURL(file) }))
    setImages((prev) => [...prev, ...accepted])
  }

  function removeImage(index) {
    setImages((prev) => {
      const target = prev[index]
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((_, i) => i !== index)
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrors({})

    const formData = new FormData()
    formData.append('category', categoryId)
    formData.append('subcategory', subcategoryId)
    formData.append('brand', brand)
    formData.append('condition', condition)
    formData.append('title', title)
    formData.append('description', description)
    formData.append('price', price)
    if (locationId) formData.append('location', locationId)
    formData.append('phone_number', phone ? `+92${phone}` : '')
    formData.append('show_phone', showPhone ? 'true' : 'false')
    images.forEach((img) => formData.append('images', img.file))

    setIsSubmitting(true)
    try {
      await createAd(formData)
      navigate('/myads')
    } catch (error) {
      setErrors(error.payload || { general: 'Could not post your ad. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-olx/5 px-4 py-3">
          <span className="text-sm text-gray-700">
            {isLoadingCategories ? (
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

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <section className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-bold text-gray-900">Photos</h2>
            <ImageUploader images={images} onAdd={addImages} onRemove={removeImage} />
          </section>

          <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="text-sm font-bold text-gray-900">Ad details</h2>

            {errors.general && (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{errors.general}</p>
            )}

            <div>
              <span className="mb-1 block text-sm font-medium text-gray-700">Condition*</span>
              <div className="flex gap-3">
                {[
                  { value: 'new', label: 'New' },
                  { value: 'used', label: 'Used' },
                ].map((option) => {
                  const isActive = condition === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setCondition(option.value)}
                      className={`rounded-full border px-6 py-2 text-sm transition-colors ${
                        isActive
                          ? 'border-[#002f34] bg-[#002f34] font-bold text-white'
                          : 'border-gray-300 text-gray-700 hover:border-olx hover:text-olx'
                      }`}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
              {errors.condition && <p className="mt-1 text-xs text-red-500">{errors.condition}</p>}
            </div>

            {(isLoadingBrands || brands.length > 0) && (
              <div>
                <label htmlFor="brand" className="mb-1 block text-sm font-medium text-gray-700">
                  Brand
                </label>
                <select
                  id="brand"
                  value={brand}
                  onChange={(event) => setBrand(event.target.value)}
                  disabled={isLoadingBrands}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                >
                  <option value="">{isLoadingBrands ? 'Loading…' : 'Select a brand'}</option>
                  {brands.map((brandOption) => (
                    <option key={brandOption.id} value={brandOption.name}>
                      {brandOption.name}
                    </option>
                  ))}
                </select>
                {errors.brand && <p className="mt-1 text-xs text-red-500">{errors.brand}</p>}
              </div>
            )}

            <div>
              <label htmlFor="title" className="mb-1 block text-sm font-medium text-gray-700">
                Ad Title
              </label>
              <input
                id="title"
                type="text"
                required
                maxLength={TITLE_MAX_LENGTH}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Enter title"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
              />
              <div className="mt-1 flex items-center justify-between">
                {errors.title ? (
                  <p className="text-xs text-red-500">{errors.title}</p>
                ) : (
                  <span />
                )}
                <span className="text-xs text-gray-400">
                  {title.length}/{TITLE_MAX_LENGTH}
                </span>
              </div>
            </div>

            <div>
              <label htmlFor="description" className="mb-1 block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                id="description"
                rows={5}
                maxLength={DESCRIPTION_MAX_LENGTH}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Include condition, features, and reason for selling"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
              />
              <div className="mt-1 flex items-center justify-between">
                {errors.description ? (
                  <p className="text-xs text-red-500">{errors.description}</p>
                ) : (
                  <span />
                )}
                <span className="text-xs text-gray-400">
                  {description.length}/{DESCRIPTION_MAX_LENGTH}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="location" className="mb-1 block text-sm font-medium text-gray-700">
                  Location
                </label>
                <select
                  id="location"
                  value={locationId}
                  onChange={(event) => setLocationId(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                >
                  <option value="">{isLoadingCities ? 'Loading…' : 'Select a city'}</option>
                  {cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
                {errors.location && <p className="mt-1 text-xs text-red-500">{errors.location}</p>}
              </div>

              <div>
                <label htmlFor="price" className="mb-1 block text-sm font-medium text-gray-700">
                  Price
                </label>
                <div className="flex items-stretch">
                  <span className="flex items-center rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-500">
                    Rs
                  </span>
                  <input
                    id="price"
                    type="number"
                    min="0"
                    required
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    placeholder="0"
                    className="w-full rounded-r-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                </div>
                {errors.price && <p className="mt-1 text-xs text-red-500">{errors.price}</p>}
              </div>
            </div>
          </section>

          <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="text-sm font-bold text-gray-900">Contact details</h2>

            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-medium text-gray-700">
                Name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
              />
            </div>

            <div>
              <label htmlFor="phone" className="mb-1 block text-sm font-medium text-gray-700">
                Mobile Phone
              </label>
              <div className="flex items-stretch">
                <span className="flex items-center rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-500">
                  +92
                </span>
                <input
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(event) => setPhone(event.target.value.replace(/\D/g, ''))}
                  placeholder="3001234567"
                  className="w-full rounded-r-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                />
              </div>
              {errors.phone_number && <p className="mt-1 text-xs text-red-500">{errors.phone_number}</p>}
            </div>

            <Toggle
              checked={showPhone}
              onChange={setShowPhone}
              label="Show my phone number in ads"
              description="Buyers will be able to see and call your number directly from this ad."
            />
          </section>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-[#002f34] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-olx-hover disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {isSubmitting ? 'Posting…' : 'Post Now'}
          </button>
        </form>
      </div>

      <aside className="h-fit space-y-4 rounded-xl border border-gray-200 bg-white p-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
          <Lightbulb size={18} className="text-olx-accent" />
          Need help getting started?
        </h3>
        <ul className="space-y-3 text-sm">
          <li className="flex items-start gap-2 text-gray-600">
            <Sparkles size={15} className="mt-0.5 shrink-0 text-olx" />
            Add clear, well-lit photos from multiple angles.
          </li>
          <li className="flex items-start gap-2 text-gray-600">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-olx" />
            Write an honest description to build buyer trust.
          </li>
          <li className="flex items-start gap-2 text-gray-600">
            <Sparkles size={15} className="mt-0.5 shrink-0 text-olx" />
            Set a fair price by checking similar ads nearby.
          </li>
        </ul>
        <Link to="/blog" className="block text-sm font-semibold text-blue-600 hover:underline">
          Read more posting tips
        </Link>
      </aside>
    </div>
  )
}

export default PostAttributesPage
