import { createContext, useContext, useState } from 'react'
import { clearAuthSession, getStoredUser, saveAuthSession } from '../lib/auth'

const AuthContext = createContext(null)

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

  const value = { user, isAuthenticated: Boolean(user), login, logout }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
