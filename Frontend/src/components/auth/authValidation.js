export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^\+?\d{10,15}$/

export const OTP_LENGTH = 4
export const RESEND_COOLDOWN_SECONDS = 30

export function isEmailOrPhone(value) {
  return EMAIL_REGEX.test(value) || PHONE_REGEX.test(value)
}

/** Returns an error message for the email-or-phone field, or undefined when it's valid. */
export function validateContact(contact) {
  if (!contact.trim()) return 'Email or mobile number is required'
  if (!isEmailOrPhone(contact.trim())) return 'Enter a valid email address or mobile number'
  return undefined
}

/** Drop keys whose value is undefined, so `Object.keys(errors).length` reflects real errors. */
export function compactErrors(errors) {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message))
}

export function inputClasses(hasError) {
  return `w-full rounded-lg border px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:ring-2 ${
    hasError
      ? 'border-red-400 focus:border-red-400 focus:ring-red-200'
      : 'border-gray-300 focus:border-teal-500 focus:ring-teal-500'
  }`
}
