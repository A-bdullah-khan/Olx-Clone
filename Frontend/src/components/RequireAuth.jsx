import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? children : <Navigate to="/" replace />
}

export default RequireAuth
