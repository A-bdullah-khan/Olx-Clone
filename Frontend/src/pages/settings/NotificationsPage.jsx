import { useState } from 'react'
import Toggle from '../../components/Toggle'

const DEFAULT_PREFERENCES = {
  specialOffers: true,
  recommendations: true,
  chatSafetyTips: true,
}

function NotificationsPage() {
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES)

  function updatePreference(key, value) {
    setPreferences((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <div>
      <h2 className="text-base font-bold text-gray-900">Notifications</h2>

      <div className="mt-2 divide-y divide-gray-100 border-t border-gray-100">
        <Toggle
          checked={preferences.specialOffers}
          onChange={(value) => updatePreference('specialOffers', value)}
          label="Special communications & offers"
          description="Receive updates, offers and more"
        />
        <Toggle
          checked={preferences.recommendations}
          onChange={(value) => updatePreference('recommendations', value)}
          label="Recommendations"
          description="Receive recommendations based on your activity"
        />
        <Toggle
          checked={preferences.chatSafetyTips}
          onChange={(value) => updatePreference('chatSafetyTips', value)}
          label="Chat Safety Tips"
          description="Receive safety tips based on your chat activity"
        />
      </div>
    </div>
  )
}

export default NotificationsPage
