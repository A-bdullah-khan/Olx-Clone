import { useEffect, useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import LoginStep from './auth/LoginStep'
import OtpStep from './auth/OtpStep'
import RegisterStep from './auth/RegisterStep'

const initialForm = {
  firstName: '',
  lastName: '',
  contact: '',
  password: '',
  confirmPassword: '',
}

/**
 * Auth modal container: owns which step is showing plus the form values and errors that
 * must survive switching between login and sign-up. Each step owns its own transient UI
 * state (loading flags, password visibility, OTP digits, resend timer), which is discarded
 * when the step unmounts - including when the modal closes.
 *
 * @param {object} props
 * @param {boolean} props.isOpen
 * @param {() => void} props.onClose
 * @param {'signup' | 'login'} [props.initialMode]
 */
function AuthModal({ isOpen, onClose, initialMode = 'signup' }) {
  const { login } = useAuth()

  const [authMode, setAuthMode] = useState(initialMode) // 'signup' | 'login'
  const [step, setStep] = useState('form') // 'form' | 'verify' | 'success'
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!isOpen) {
      setStep('form')
      setForm(initialForm)
      setErrors({})
      return
    }
    setAuthMode(initialMode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  useEffect(() => {
    if (step !== 'success') return undefined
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
  }

  function handleAuthenticated(data) {
    login(data.user, data.tokens)
    setStep('success')
  }

  const stepProps = { form, errors, setErrors, onFieldChange: updateField, onAuthenticated: handleAuthenticated }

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
          <RegisterStep {...stepProps} onCodeSent={() => setStep('verify')} onSwitchToLogin={() => switchMode('login')} />
        )}

        {step === 'form' && authMode === 'login' && (
          <LoginStep {...stepProps} onSwitchToSignup={() => switchMode('signup')} />
        )}

        {step === 'verify' && (
          <OtpStep contact={form.contact} onBack={() => setStep('form')} onAuthenticated={handleAuthenticated} />
        )}

        {step === 'success' && (
          <div className="animate-step-in flex flex-col items-center py-6 text-center">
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
