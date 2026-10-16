import { createContext } from 'react'

// Kept outside AuthContext.jsx so that file only exports components (React Fast Refresh).
export const AuthContext = createContext(null)
