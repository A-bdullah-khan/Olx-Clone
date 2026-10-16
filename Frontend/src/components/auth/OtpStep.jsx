import { useEffect, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { resendOtp, verifyOtp } from '../../api/userApi'
import { OTP_LENGTH, RESEND_COOLDOWN_SECONDS } from './authValidation'
import { FieldError, SubmitButton } from './FormFields'

const emptyOtp = () => Array(OTP_LENGTH).fill('')

/**
 * OTP entry for a freshly registered account. Mounting this step means a code was
 * just sent, so the resend cooldown starts immediately. All state lives here and is
 * discarded when the step unmounts (back, success, or modal close).
 *
 * @param {object} props
 * @param {string} props.contact - the email or phone number the code was sent to
 * @param {() => void} props.onBack
 * @param {(data: {user: object, tokens: object}) => void} props.onAuthenticated
 */
function OtpStep({ contact, onBack, onAuthenticated }) {
  const [otp, setOtp] = useState(emptyOtp)
  const [otpError, setOtpError] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(RESEND_COOLDOWN_SECONDS)
  const otpRefs = useRef([])

  const identifier = contact.trim()

  useEffect(() => {
    otpRefs.current[0]?.focus()
  }, [])

  useEffect(() => {
    if (resendCooldown <= 0) return undefined
    const timer = setInterval(() => setResendCooldown((seconds) => Math.max(seconds - 1, 0)), 1000)
    return () => clearInterval(timer)
  }, [resendCooldown])

  function handleChange(index, rawValue) {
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

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus()
    }
  }

  function handlePaste(event) {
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

  async function handleSubmit(event) {
    event.preventDefault()
    const code = otp.join('')
    if (code.length !== OTP_LENGTH) {
      setOtpError(`Enter the full ${OTP_LENGTH}-digit code`)
      return
    }

    setIsVerifying(true)
    try {
      const data = await verifyOtp({ emailOrPhone: identifier, otpCode: code })
      onAuthenticated(data)
    } catch {
      setOtpError('Invalid or expired OTP code')
    } finally {
      setIsVerifying(false)
    }
  }

  async function handleResend() {
    if (resendCooldown > 0 || isResending) return

    setIsResending(true)
    try {
      await resendOtp({ emailOrPhone: identifier })
      setOtp(emptyOtp())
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
    <div className="animate-step-in">
      <button
        type="button"
        aria-label="Back"
        onClick={onBack}
        className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft size={16} />
        Back
      </button>

      <div className="mb-6 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Verify your account</h2>
        <p className="mt-2 text-sm text-gray-600">
          Enter the {OTP_LENGTH}-digit verification code sent to{' '}
          <span className="font-semibold text-gray-800">{contact}</span>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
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
              onChange={(event) => handleChange(index, event.target.value)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onPaste={handlePaste}
              className={`h-14 w-14 rounded-lg border-2 text-center text-xl font-semibold text-gray-800 outline-none focus:ring-2 ${
                otpError
                  ? 'border-red-400 focus:border-red-400 focus:ring-red-200'
                  : 'border-gray-300 focus:border-teal-500 focus:ring-teal-500'
              }`}
            />
          ))}
        </div>
        <FieldError message={otpError} className="text-center" />

        <SubmitButton isLoading={isVerifying} loadingLabel="Verifying...">
          Verify &amp; Complete Signup
        </SubmitButton>

        <p className="text-center text-sm text-gray-500">
          Didn&apos;t get the code?{' '}
          <button
            type="button"
            onClick={handleResend}
            disabled={resendCooldown > 0 || isResending}
            className="font-semibold text-[#002f34] hover:underline disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline"
          >
            {resendCooldown > 0 ? `Resend Code (${resendCooldown}s)` : 'Resend Code'}
          </button>
        </p>
      </form>
    </div>
  )
}

export default OtpStep
