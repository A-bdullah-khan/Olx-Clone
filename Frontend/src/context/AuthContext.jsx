import { useEffect, useState } from 'react'
import { clearAuthSession, getStoredUser, saveAuthSession } from '../lib/auth'
import { UNAUTHORIZED_EVENT } from '../api/apiClient'
import { AuthContext } from './authContextObject'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser())

  function login(nextUser, tokens) {
    saveAuthSession({ user: nextUser, tokens })
    setUser(nextUser)
  }

  function logout() {
    clearAuthSession()
    setUser(null)
  }

  // A 401 that survives a token refresh means the session is truly gone (expired
  // refresh token, revoked account, etc.) - drop the cached user so protected
  // routes redirect to login instead of showing stale/broken authenticated UI.
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout)
  }, [])

  const value = { user, isAuthenticated: Boolean(user), login, logout }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

