import Toggle from '../../../components/Toggle'

const TITLE_MAX_LENGTH = 70
const DESCRIPTION_MAX_LENGTH = 4096

const CONDITION_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'used', label: 'Used' },
]

const INPUT_CLASSES =
  'w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500'
const SELECT_CLASSES = `${INPUT_CLASSES} bg-white`
const PREFIXED_INPUT_CLASSES = INPUT_CLASSES.replace('rounded-lg', 'rounded-r-lg')

function FieldLabel({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-gray-700">
      {children}
    </label>
  )
}

function FieldError({ message }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-red-500">{message}</p>
}

/** Error (if any) on the left, "used/max" character counter on the right. */
function LengthFooter({ error, length, max }) {
  return (
    <div className="mt-1 flex items-center justify-between">
      {error ? <p className="text-xs text-red-500">{error}</p> : <span />}
      <span className="text-xs text-gray-400">
        {length}/{max}
      </span>
    </div>
  )
}

function InputPrefix({ children }) {
  return (
    <span className="flex items-center rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-500">
      {children}
    </span>
  )
}

/**
 * The "Ad details" and "Contact details" sections of the post-ad form. Fully controlled:
 * all values live in the page, and every edit is reported through `onChange(field, value)`.
 *
 * @param {object} props
 * @param {{condition: string, brand: string, title: string, description: string, locationId: string,
 *   price: string, name: string, phone: string, showPhone: boolean}} props.values
 * @param {(field: string, value: string|boolean) => void} props.onChange
 * @param {Record<string, string>} props.errors - field-keyed messages
 * @param {{id: number, name: string}[]} props.brands
 * @param {boolean} props.isLoadingBrands
 * @param {{id: number, name: string}[]} props.cities
 * @param {boolean} props.isLoadingCities
 */
function AdFormFields({ values, onChange, errors, brands, isLoadingBrands, cities, isLoadingCities }) {
  const showBrandPicker = isLoadingBrands || brands.length > 0

  return (
    <>
      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="text-sm font-bold text-gray-900">Ad details</h2>

        <div>
          <span className="mb-1 block text-sm font-medium text-gray-700">Condition*</span>
          <div className="flex gap-3">
            {CONDITION_OPTIONS.map((option) => {
              const isActive = values.condition === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onChange('condition', option.value)}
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
          <FieldError message={errors.condition} />
        </div>

        {showBrandPicker && (
          <div>
            <FieldLabel htmlFor="brand">Brand</FieldLabel>
            <select
              id="brand"
              value={values.brand}
              onChange={(event) => onChange('brand', event.target.value)}
              disabled={isLoadingBrands}
              className={SELECT_CLASSES}
            >
              <option value="">{isLoadingBrands ? 'Loading…' : 'Select a brand'}</option>
              {brands.map((brandOption) => (
                <option key={brandOption.id} value={brandOption.name}>
                  {brandOption.name}
                </option>
              ))}
            </select>
            <FieldError message={errors.brand} />
          </div>
        )}

        <div>
          <FieldLabel htmlFor="title">Ad Title</FieldLabel>
          <input
            id="title"
            type="text"
            required
            maxLength={TITLE_MAX_LENGTH}
            value={values.title}
            onChange={(event) => onChange('title', event.target.value)}
            placeholder="Enter title"
            className={INPUT_CLASSES}
          />
          <LengthFooter error={errors.title} length={values.title.length} max={TITLE_MAX_LENGTH} />
        </div>

        <div>
          <FieldLabel htmlFor="description">Description</FieldLabel>
          <textarea
            id="description"
            rows={5}
            maxLength={DESCRIPTION_MAX_LENGTH}
            value={values.description}
            onChange={(event) => onChange('description', event.target.value)}
            placeholder="Include condition, features, and reason for selling"
            className={INPUT_CLASSES}
          />
          <LengthFooter
            error={errors.description}
            length={values.description.length}
            max={DESCRIPTION_MAX_LENGTH}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="location">Location</FieldLabel>
            <select
              id="location"
              value={values.locationId}
              onChange={(event) => onChange('locationId', event.target.value)}
              className={SELECT_CLASSES}
            >
              <option value="">{isLoadingCities ? 'Loading…' : 'Select a city'}</option>
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
            <FieldError message={errors.location} />
          </div>

          <div>
            <FieldLabel htmlFor="price">Price</FieldLabel>
            <div className="flex items-stretch">
              <InputPrefix>Rs</InputPrefix>
              <input
                id="price"
                type="number"
                min="0"
                required
                value={values.price}
                onChange={(event) => onChange('price', event.target.value)}
                placeholder="0"
                className={PREFIXED_INPUT_CLASSES}
              />
            </div>
            <FieldError message={errors.price} />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="text-sm font-bold text-gray-900">Contact details</h2>

        <div>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <input
            id="name"
            type="text"
            value={values.name}
            onChange={(event) => onChange('name', event.target.value)}
            className={INPUT_CLASSES}
          />
        </div>

        <div>
          <FieldLabel htmlFor="phone">Mobile Phone</FieldLabel>
          <div className="flex items-stretch">
            <InputPrefix>+92</InputPrefix>
            <input
              id="phone"
              type="tel"
              required
              value={values.phone}
              onChange={(event) => onChange('phone', event.target.value.replace(/\D/g, ''))}
              placeholder="3001234567"
              className={PREFIXED_INPUT_CLASSES}
            />
          </div>
          <FieldError message={errors.phone_number} />
        </div>

        <Toggle
          checked={values.showPhone}
          onChange={(checked) => onChange('showPhone', checked)}
          label="Show my phone number in ads"
          description="Buyers will be able to see and call your number directly from this ad."
        />
      </section>
    </>
  )
}

export default AdFormFields
