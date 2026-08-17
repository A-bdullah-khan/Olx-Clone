import { useState } from 'react'
import Toggle from '../../components/Toggle'

const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/

function inputClasses(hasError) {
  return `w-full rounded-lg border px-3.5 py-2.5 text-sm text-gray-800 outline-none transition-colors focus:ring-2 ${
    hasError
      ? 'border-red-400 focus:border-red-400 focus:ring-red-200'
      : 'border-gray-300 focus:border-teal-500 focus:ring-teal-500'
  }`
}

function PrivacyPage() {
  const [showPhoneNumber, setShowPhoneNumber] = useState(true)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  function handleCreatePassword(event) {
    event.preventDefault()
    setSuccess(false)

    if (!PASSWORD_RULE.test(newPassword)) {
      setError('Use a minimum of 8 characters with at least 1 number, 1 special character, 1 letter')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setError('')
    setSuccess(true)
    setNewPassword('')
    setConfirmPassword('')
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-base font-bold text-gray-900">My ads settings</h2>
        <div className="mt-2 divide-y divide-gray-100 border-t border-gray-100">
          <Toggle
            checked={showPhoneNumber}
            onChange={setShowPhoneNumber}
            label="Show my phone number in ads"
            description="Buyers will be able to see and call your number directly from your ads."
          />
        </div>
      </section>

      <section>
        <h2 className="text-base font-bold text-gray-900">Create password</h2>

        <form onSubmit={handleCreatePassword} noValidate className="mt-4 max-w-sm space-y-4">
          <div>
            <label htmlFor="newPassword" className="mb-1 block text-sm font-medium text-gray-700">
              New password
            </label>
            <input
              id="newPassword"
              type="password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value)
                setError('')
                setSuccess(false)
              }}
              className={inputClasses(Boolean(error))}
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className="mb-1 block text-sm font-medium text-gray-700">
              Confirm new password
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                setError('')
                setSuccess(false)
              }}
              className={inputClasses(Boolean(error))}
            />
          </div>

          <p className="text-xs text-gray-500">
            Use a minimum of 8 characters with at least 1 number, 1 special character, 1 letter
          </p>

          {error && <p className="text-xs text-red-500">{error}</p>}
          {success && <p className="text-xs text-green-600">Password updated successfully.</p>}

          <button
            type="submit"
            className="rounded-lg bg-[#002f34] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-olx-hover"
          >
            Create password
          </button>
        </form>
      </section>
    </div>
  )
}

export default PrivacyPage
