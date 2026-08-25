import { useEffect, useRef, useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { ArrowLeft, CheckCircle2, Eye, EyeOff, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { parseErrorPayload } from '../lib/auth'
import { googleAuth, loginUser, registerUser, resendOtp, verifyOtp } from '../api/userApi'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^\+?\d{10,15}$/
const OTP_LENGTH = 4
const RESEND_COOLDOWN_SECONDS = 30
// Google Identity Services only accepts an integer button width in this range.
const GOOGLE_BUTTON_MIN_WIDTH = 200
const GOOGLE_BUTTON_MAX_WIDTH = 400

function isEmailOrPhone(value) {
  return EMAIL_REGEX.test(value) || PHONE_REGEX.test(value)
}

function inputClasses(hasError) {
  return `w-full rounded-lg border px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:ring-2 ${
    hasError
      ? 'border-red-400 focus:border-red-400 focus:ring-red-200'
      : 'border-gray-300 focus:border-teal-500 focus:ring-teal-500'
  }`
}

// Google's rendered button is a fixed-width iframe (its SDK only accepts an
// integer 200-400px, never a percentage), so we measure the container and
// re-request that exact width to make it fill the available space responsively.
function useGoogleButtonWidth() {
  const containerRef = useRef(null)
  const [width, setWidth] = useState(GOOGLE_BUTTON_MAX_WIDTH)

  useEffect(() => {
    const node = containerRef.current
    if (!node) return undefined

    const updateWidth = () => {
      const measured = node.getBoundingClientRect().width
      const clamped = Math.min(GOOGLE_BUTTON_MAX_WIDTH, Math.max(GOOGLE_BUTTON_MIN_WIDTH, measured))
      // Round to the nearest 8px so minor resize jitter doesn't force constant remounts.
      const rounded = Math.round(clamped / 8) * 8
      setWidth((prev) => (prev === rounded ? prev : rounded))
    }

    updateWidth()
    const observer = new ResizeObserver(updateWidth)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return [containerRef, width]
}

function SocialAuthButtons({ socialLoading, onGoogleSuccess, onGoogleError }) {
  const [googleContainerRef, googleWidth] = useGoogleButtonWidth()

  return (
    <>
      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-gray-200" />
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">Or</span>
        <span className="h-px flex-1 bg-gray-200" />
      </div>

      <div
        ref={googleContainerRef}
        className={`flex h-10 w-full justify-center ${socialLoading === 'google' ? 'pointer-events-none opacity-60' : ''}`}
      >
        <GoogleLogin
          key={googleWidth}
          onSuccess={onGoogleSuccess}
          onError={onGoogleError}
          theme="outline"
          size="large"
          shape="rectangular"
          width={googleWidth}
          text="signup_with"
        />
      </div>
    </>
  )
}

const initialForm = {
  firstName: '',
  lastName: '',
  contact: '',
  password: '',
  confirmPassword: '',
}

function AuthModal({ isOpen, onClose, initialMode = 'signup' }) {
  const { login } = useAuth()

  const [authMode, setAuthMode] = useState(initialMode) // 'signup' | 'login'
  const [step, setStep] = useState('form') // 'form' | 'verify' | 'success'
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [socialLoading, setSocialLoading] = useState(null) // null | 'google'

  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''))
  const [otpError, setOtpError] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const otpRefs = useRef([])

  useEffect(() => {
    if (!isOpen) {
      setStep('form')
      setForm(initialForm)
      setErrors({})
      setOtp(Array(OTP_LENGTH).fill(''))
      setOtpError('')
      setResendCooldown(0)
      setShowPassword(false)
      setShowConfirmPassword(false)
      setSocialLoading(null)
      return
    }
    setAuthMode(initialMode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  useEffect(() => {
    if (step !== 'verify' || resendCooldown <= 0) return
    const timer = setInterval(() => setResendCooldown((seconds) => Math.max(seconds - 1, 0)), 1000)
    return () => clearInterval(timer)
  }, [step, resendCooldown])

  useEffect(() => {
    if (step !== 'success') return
    const timer = setTimeout(() => onClose?.(), 1500)
    return () => clearTimeout(timer)
  }, [step, onClose])

  if (!isOpen) return null

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined, general: undefined }))
  }

  function switchMode(nextMode) {
    setAuthMode(nextMode)
    setStep('form')
    setErrors({})
    setForm((prev) => ({ ...initialForm, contact: prev.contact, password: prev.password }))
    setShowPassword(false)
    setShowConfirmPassword(false)
  }

  function validateSignup() {
    const nextErrors = {}

    if (!form.firstName.trim()) nextErrors.firstName = 'First name is required'
    if (!form.lastName.trim()) nextErrors.lastName = 'Last name is required'

    if (!form.contact.trim()) {
      nextErrors.contact = 'Email or mobile number is required'
    } else if (!isEmailOrPhone(form.contact.trim())) {
      nextErrors.contact = 'Enter a valid email address or mobile number'
    }

    if (!form.password) {
      nextErrors.password = 'Password is required'
    } else if (form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters'
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Please re-enter your password'
    } else if (form.password && form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function validateLogin() {
    const nextErrors = {}

    if (!form.contact.trim()) {
      nextErrors.contact = 'Email or mobile number is required'
    } else if (!isEmailOrPhone(form.contact.trim())) {
      nextErrors.contact = 'Enter a valid email address or mobile number'
    }

    if (!form.password) nextErrors.password = 'Password is required'

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function runSocialAuth(requestFn) {
    setErrors({})
    try {
      const data = await requestFn()
      login(data.user, data.tokens)
      setStep('success')
    } catch (error) {
      setErrors(error.payload ? parseErrorPayload(error.payload) : { general: 'Social sign-in failed. Please try again.' })
    }
  }

  async function handleGoogleSuccess(credentialResponse) {
    if (!credentialResponse?.credential) {
      setErrors({ general: 'Social authentication was cancelled.' })
      return
    }
    setSocialLoading('google')
    await runSocialAuth(() => googleAuth({ token: credentialResponse.credential }))
    setSocialLoading(null)
  }

  function handleGoogleError() {
    // Google's SDK reports popup-closed and most other failures the same way.
    setErrors({ general: 'Social authentication was cancelled.' })
  }

  async function handleSignupSubmit(event) {
    event.preventDefault()
    if (!validateSignup()) return

    const identifier = form.contact.trim()
    const isEmail = EMAIL_REGEX.test(identifier)

    setIsSubmitting(true)
    try {
      await registerUser({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: isEmail ? identifier : undefined,
        phoneNumber: isEmail ? undefined : identifier,
        password: form.password,
      })
      setStep('verify')
      setResendCooldown(RESEND_COOLDOWN_SECONDS)
      setTimeout(() => otpRefs.current[0]?.focus(), 0)
    } catch (error) {
      setErrors(parseErrorPayload(error.payload))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleLoginSubmit(event) {
    event.preventDefault()
    if (!validateLogin()) return

    setIsSubmitting(true)
    try {
      const data = await loginUser({ emailOrPhone: form.contact.trim(), password: form.password })
      login(data.user, data.tokens)
      setStep('success')
    } catch (error) {
      setErrors(parseErrorPayload(error.payload))
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleOtpChange(index, rawValue) {
    const value = rawValue.replace(/\D/g, '').slice(-1)
    setOtp((prev) => {
      const next = [...prev]
      next[index] = value
      return next
    })
    setOtpError('')

    if (value && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  function handleOtpKeyDown(index, event) {
    if (event.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus()
    }
  }

  function handleOtpPaste(event) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)
    if (!pasted) return
    event.preventDefault()
    setOtp((prev) => {
      const next = [...prev]
      for (let i = 0; i < OTP_LENGTH; i += 1) next[i] = pasted[i] || next[i]
      return next
    })
    otpRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus()
  }

  async function handleVerifySubmit(event) {
    event.preventDefault()
    const code = otp.join('')
    if (code.length !== OTP_LENGTH) {
      setOtpError(`Enter the full ${OTP_LENGTH}-digit code`)
      return
    }

    setIsVerifying(true)
    try {
      const data = await verifyOtp({ emailOrPhone: form.contact.trim(), otpCode: code })
      login(data.user, data.tokens)
      setStep('success')
    } catch {
      setOtpError('Invalid or expired OTP code')
    } finally {
      setIsVerifying(false)
    }
  }

  async function handleResendCode() {
    if (resendCooldown > 0 || isResending) return

    setIsResending(true)
    try {
      await resendOtp({ emailOrPhone: form.contact.trim() })
      setOtp(Array(OTP_LENGTH).fill(''))
      setOtpError('')
      setResendCooldown(RESEND_COOLDOWN_SECONDS)
      otpRefs.current[0]?.focus()
    } catch {
      setOtpError('Could not resend the code. Please try again.')
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl">
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
        >
          <X size={20} />
        </button>

        {step === 'form' && authMode === 'signup' && (
          <div key="signup" className="animate-step-in">
            <div className="mb-6 text-center">
              <h2 className="text-2xl font-bold text-gray-900">Create your account</h2>
            </div>

            {errors.general && (
              <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{errors.general}</p>
            )}

            <form onSubmit={handleSignupSubmit} noValidate className="space-y-4">
              <div className="flex gap-3">
                <div className="flex-1">
                  <label htmlFor="firstName" className="mb-1 block text-sm font-medium text-gray-700">
                    First name
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    value={form.firstName}
                    onChange={(event) => updateField('firstName', event.target.value)}
                    placeholder="First name"
                    className={inputClasses(Boolean(errors.firstName))}
                  />
                  {errors.firstName && <p className="mt-1 text-xs text-red-500">{errors.firstName}</p>}
                </div>

                <div className="flex-1">
                  <label htmlFor="lastName" className="mb-1 block text-sm font-medium text-gray-700">
                    Last name
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    value={form.lastName}
                    onChange={(event) => updateField('lastName', event.target.value)}
                    placeholder="Last name"
                    className={inputClasses(Boolean(errors.lastName))}
                  />
                  {errors.lastName && <p className="mt-1 text-xs text-red-500">{errors.lastName}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="contact" className="mb-1 block text-sm font-medium text-gray-700">
                  Email or mobile number
                </label>
                <input
                  id="contact"
                  type="text"
                  value={form.contact}
                  onChange={(event) => updateField('contact', event.target.value)}
                  placeholder="Email or mobile number"
                  className={inputClasses(Boolean(errors.contact))}
                />
                {errors.contact && <p className="mt-1 text-xs text-red-500">{errors.contact}</p>}
              </div>

              <div>
                <label htmlFor="password" className="mb-1 block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(event) => updateField('password', event.target.value)}
                    placeholder="Password"
                    className={`${inputClasses(Boolean(errors.password))} pr-10`}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="mb-1 block text-sm font-medium text-gray-700">
                  Re-enter password
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={form.confirmPassword}
                    onChange={(event) => updateField('confirmPassword', event.target.value)}
                    placeholder="Re-enter your password"
                    className={`${inputClasses(Boolean(errors.confirmPassword))} pr-10`}
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-500">{errors.confirmPassword}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-lg bg-[#002f34] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-olx-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Sending code...' : 'Sign Up'}
              </button>
            </form>

            <SocialAuthButtons
              socialLoading={socialLoading}
              onGoogleSuccess={handleGoogleSuccess}
              onGoogleError={handleGoogleError}
            />

            <p className="mt-5 text-center text-sm text-gray-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-semibold text-[#002f34] hover:underline"
              >
                Log in
              </button>
            </p>
          </div>
        )}

        {step === 'form' && authMode === 'login' && (
          <div key="login" className="animate-step-in">
            <div className="mb-6 text-center">
              <h2 className="text-2xl font-bold text-gray-900">Log in to your account</h2>
            </div>

            {errors.general && (
              <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{errors.general}</p>
            )}

            <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="loginContact" className="mb-1 block text-sm font-medium text-gray-700">
                  Email or mobile number
                </label>
                <input
                  id="loginContact"
                  type="text"
                  value={form.contact}
                  onChange={(event) => updateField('contact', event.target.value)}
                  placeholder="Email or mobile number"
                  className={inputClasses(Boolean(errors.contact))}
                />
                {errors.contact && <p className="mt-1 text-xs text-red-500">{errors.contact}</p>}
              </div>

              <div>
                <label htmlFor="loginPassword" className="mb-1 block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="loginPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(event) => updateField('password', event.target.value)}
                    placeholder="Password"
                    className={`${inputClasses(Boolean(errors.password))} pr-10`}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-lg bg-[#002f34] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-olx-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Logging in...' : 'Log In'}
              </button>
            </form>

            <SocialAuthButtons
              socialLoading={socialLoading}
              onGoogleSuccess={handleGoogleSuccess}
              onGoogleError={handleGoogleError}
            />

            <p className="mt-5 text-center text-sm text-gray-600">
              New to OLX?{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="font-semibold text-[#002f34] hover:underline"
              >
                Sign up
              </button>
            </p>
          </div>
        )}

        {step === 'verify' && (
          <div key="verify" className="animate-step-in">
            <button
              type="button"
              aria-label="Back"
              onClick={() => setStep('form')}
              className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
            >
              <ArrowLeft size={16} />
              Back
            </button>

            <div className="mb-6 text-center">
              <h2 className="text-2xl font-bold text-gray-900">Verify your account</h2>
              <p className="mt-2 text-sm text-gray-600">
                Enter the 4-digit verification code sent to{' '}
                <span className="font-semibold text-gray-800">{form.contact}</span>
              </p>
            </div>

            <form onSubmit={handleVerifySubmit} className="space-y-5">
              <div className="flex justify-center gap-3">
                {otp.map((digit, index) => (
                  <input
                    // eslint-disable-next-line react/no-array-index-key
                    key={index}
                    ref={(el) => {
                      otpRefs.current[index] = el
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={1}
                    value={digit}
                    onChange={(event) => handleOtpChange(index, event.target.value)}
                    onKeyDown={(event) => handleOtpKeyDown(index, event)}
                    onPaste={handleOtpPaste}
                    className={`h-14 w-14 rounded-lg border-2 text-center text-xl font-semibold text-gray-800 outline-none focus:ring-2 ${
                      otpError
                        ? 'border-red-400 focus:border-red-400 focus:ring-red-200'
                        : 'border-gray-300 focus:border-teal-500 focus:ring-teal-500'
                    }`}
                  />
                ))}
              </div>
              {otpError && <p className="text-center text-xs text-red-500">{otpError}</p>}

              <button
                type="submit"
                disabled={isVerifying}
                className="w-full rounded-lg bg-[#002f34] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-olx-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isVerifying ? 'Verifying...' : 'Verify & Complete Signup'}
              </button>

              <p className="text-center text-sm text-gray-500">
                Didn't get the code?{' '}
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resendCooldown > 0 || isResending}
                  className="font-semibold text-[#002f34] hover:underline disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline"
                >
                  {resendCooldown > 0 ? `Resend Code (${resendCooldown}s)` : 'Resend Code'}
                </button>
              </p>
            </form>
          </div>
        )}

        {step === 'success' && (
          <div key="success" className="animate-step-in flex flex-col items-center py-6 text-center">
            <CheckCircle2 size={56} className="text-olx-hover" />
            <h2 className="mt-4 text-xl font-bold text-gray-900">
              {authMode === 'login' ? 'Welcome back!' : "You're all set!"}
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              {authMode === 'login'
                ? 'You are now logged in.'
                : "Your account has been created and you're now logged in."}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default AuthModal
