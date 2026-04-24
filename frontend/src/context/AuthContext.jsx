import { createContext, useContext, useState, useEffect } from 'react'
import { authAPI } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('signsense_user')
    if (stored) {
      try { setUser(JSON.parse(stored)) } catch { localStorage.removeItem('signsense_user') }
    }
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    const data = await authAPI.login({ email, password })
    setUser(data)
    localStorage.setItem('signsense_user', JSON.stringify(data))
    return data
  }

  const register = async (name, email, password) => {
    const data = await authAPI.register({ name, email, password })
    setUser(data)
    localStorage.setItem('signsense_user', JSON.stringify(data))
    return data
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('signsense_user')
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
