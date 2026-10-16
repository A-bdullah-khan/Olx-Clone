import { useState } from 'react'
import { parseErrorPayload } from '../../lib/auth'
import { loginUser } from '../../api/userApi'
import { compactErrors, validateContact } from './authValidation'
import GoogleAuthButton from './GoogleAuthButton'
import { ErrorBanner, OrDivider, PasswordField, SubmitButton, SwitchModePrompt, TextField } from './FormFields'

/**
 * Email/phone + password login form.
 *
 * @param {object} props
 * @param {{contact: string, password: string}} props.form - shared form state owned by AuthModal
 * @param {Record<string, string>} props.errors
 * @param {(errors: Record<string, string>) => void} props.setErrors
 * @param {(field: string, value: string) => void} props.onFieldChange
 * @param {(data: {user: object, tokens: object}) => void} props.onAuthenticated
 * @param {() => void} props.onSwitchToSignup
 */
function LoginStep({ form, errors, setErrors, onFieldChange, onAuthenticated, onSwitchToSignup }) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  function validate() {
    const nextErrors = compactErrors({
      contact: validateContact(form.contact),
      password: form.password ? undefined : 'Password is required',
    })
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!validate()) return

    setIsSubmitting(true)
    try {
      const data = await loginUser({ emailOrPhone: form.contact.trim(), password: form.password })
      onAuthenticated(data)
    } catch (error) {
      setErrors(parseErrorPayload(error.payload))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="animate-step-in">
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Log in to your account</h2>
      </div>

      <ErrorBanner message={errors.general} />

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextField
          id="loginContact"
          label="Email or mobile number"
          value={form.contact}
          onChange={(value) => onFieldChange('contact', value)}
          placeholder="Email or mobile number"
          error={errors.contact}
        />

        <PasswordField
          id="loginPassword"
          label="Password"
          value={form.password}
          onChange={(value) => onFieldChange('password', value)}
          placeholder="Password"
          error={errors.password}
        />

        <SubmitButton isLoading={isSubmitting} loadingLabel="Logging in...">
          Log In
        </SubmitButton>
      </form>

      <OrDivider />
      <GoogleAuthButton onStart={() => setErrors({})} onAuthenticated={onAuthenticated} onError={setErrors} />

      <SwitchModePrompt prompt="New to OLX?" actionLabel="Sign up" onClick={onSwitchToSignup} />
    </div>
  )
}

export default LoginStep
