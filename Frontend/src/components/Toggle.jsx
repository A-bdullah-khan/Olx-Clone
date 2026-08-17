function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex items-center justify-between gap-4 py-4">
      <span>
        <span className="block text-sm font-medium text-gray-800">{label}</span>
        {description && <span className="mt-0.5 block text-sm text-gray-500">{description}</span>}
      </span>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-12 shrink-0 rounded-full transition-all duration-200 ease-in-out ${
          checked ? 'border border-[#002f34] bg-[#002f34]' : 'border border-gray-300 bg-[#ebeeef]'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200 ease-in-out ${
            checked ? 'translate-x-6' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  )
}

export default Toggle
