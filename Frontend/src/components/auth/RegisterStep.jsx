import { useState } from 'react'
import { parseErrorPayload } from '../../lib/auth'
import { registerUser } from '../../api/userApi'
import { compactErrors, EMAIL_REGEX, validateContact } from './authValidation'
import GoogleAuthButton from './GoogleAuthButton'
import { ErrorBanner, OrDivider, PasswordField, SubmitButton, SwitchModePrompt, TextField } from './FormFields'

function validatePassword(password) {
  if (!password) return 'Password is required'
  if (password.length < 6) return 'Password must be at least 6 characters'
  return undefined
}

function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) return 'Please re-enter your password'
  if (password && password !== confirmPassword) return 'Passwords do not match'
  return undefined
}

/**
 * Sign-up form: name, email-or-phone, and password. On success the backend sends a
 * verification code and `onCodeSent` moves the modal to the OTP step.
 *
 * @param {object} props
 * @param {{firstName: string, lastName: string, contact: string, password: string, confirmPassword: string}} props.form
 * @param {Record<string, string>} props.errors
 * @param {(errors: Record<string, string>) => void} props.setErrors
 * @param {(field: string, value: string) => void} props.onFieldChange
 * @param {() => void} props.onCodeSent
 * @param {(data: {user: object, tokens: object}) => void} props.onAuthenticated - used by Google sign-up
 * @param {() => void} props.onSwitchToLogin
 */
function RegisterStep({ form, errors, setErrors, onFieldChange, onCodeSent, onAuthenticated, onSwitchToLogin }) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  function validate() {
    const nextErrors = compactErrors({
      firstName: form.firstName.trim() ? undefined : 'First name is required',
      lastName: form.lastName.trim() ? undefined : 'Last name is required',
      contact: validateContact(form.contact),
      password: validatePassword(form.password),
      confirmPassword: validateConfirmPassword(form.password, form.confirmPassword),
    })
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!validate()) return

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
      onCodeSent()
    } catch (error) {
      setErrors(parseErrorPayload(error.payload))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="animate-step-in">
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Create your account</h2>
      </div>

      <ErrorBanner message={errors.general} />

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="flex gap-3">
          <TextField
            id="firstName"
            label="First name"
            value={form.firstName}
            onChange={(value) => onFieldChange('firstName', value)}
            placeholder="First name"
            error={errors.firstName}
          />
          <TextField
            id="lastName"
            label="Last name"
            value={form.lastName}
            onChange={(value) => onFieldChange('lastName', value)}
            placeholder="Last name"
            error={errors.lastName}
          />
        </div>

        <TextField
          id="contact"
          label="Email or mobile number"
          value={form.contact}
          onChange={(value) => onFieldChange('contact', value)}
          placeholder="Email or mobile number"
          error={errors.contact}
        />

        <PasswordField
          id="password"
          label="Password"
          value={form.password}
          onChange={(value) => onFieldChange('password', value)}
          placeholder="Password"
          error={errors.password}
        />

        <PasswordField
          id="confirmPassword"
          label="Re-enter password"
          value={form.confirmPassword}
          onChange={(value) => onFieldChange('confirmPassword', value)}
          placeholder="Re-enter your password"
          error={errors.confirmPassword}
        />

        <SubmitButton isLoading={isSubmitting} loadingLabel="Sending code...">
          Sign Up
        </SubmitButton>
      </form>

      <OrDivider />
      <GoogleAuthButton onStart={() => setErrors({})} onAuthenticated={onAuthenticated} onError={setErrors} />

      <SwitchModePrompt prompt="Already have an account?" actionLabel="Log in" onClick={onSwitchToLogin} />
    </div>
  )
}

export default RegisterStep
