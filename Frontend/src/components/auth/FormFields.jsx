import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { inputClasses } from './authValidation'

export function ErrorBanner({ message }) {
  if (!message) return null
  return <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{message}</p>
}

export function FieldError({ message, className = '' }) {
  if (!message) return null
  return <p className={`mt-1 text-xs text-red-500 ${className}`}>{message}</p>
}

export function TextField({ id, label, value, onChange, placeholder, error }) {
  return (
    <div className="flex-1">
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={inputClasses(Boolean(error))}
      />
      <FieldError message={error} />
    </div>
  )
}

/** Password input with its own show/hide toggle. */
export function PasswordField({ id, label, value, onChange, placeholder, error }) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isVisible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={`${inputClasses(Boolean(error))} pr-10`}
        />
        <button
          type="button"
          aria-label={isVisible ? 'Hide password' : 'Show password'}
          onClick={() => setIsVisible((prev) => !prev)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          {isVisible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      <FieldError message={error} />
    </div>
  )
}

export function SubmitButton({ isLoading, loadingLabel, children }) {
  return (
    <button
      type="submit"
      disabled={isLoading}
      className="w-full rounded-lg bg-[#002f34] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-olx-hover disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isLoading ? loadingLabel : children}
    </button>
  )
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-3">
      <span className="h-px flex-1 bg-gray-200" />
      <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">Or</span>
      <span className="h-px flex-1 bg-gray-200" />
    </div>
  )
}

export function SwitchModePrompt({ prompt, actionLabel, onClick }) {
  return (
    <p className="mt-5 text-center text-sm text-gray-600">
      {prompt}{' '}
      <button type="button" onClick={onClick} className="font-semibold text-[#002f34] hover:underline">
        {actionLabel}
      </button>
    </p>
  )
}
