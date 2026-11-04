import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

/** With `promptLogin`, a guest also gets the login modal (see Navbar) and returns here after signing in. */
function RequireAuth({ children, promptLogin = false }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (isAuthenticated) return children

  const state = promptLogin ? { authRedirectTo: location.pathname + location.search } : undefined
  return <Navigate to="/" replace state={state} />
}

export default RequireAuth
