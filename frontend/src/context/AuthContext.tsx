import { useMemo, useState, type ReactNode } from 'react'
import { employeeApi } from '../api/client'
import { AuthContext } from './authContext'
import type { User } from '../types'

interface LoginResponse {
  accessToken: string
  user: User
}

function readStoredUser(): User | null {
  const value = localStorage.getItem('dexa_user')
  if (!value) {
    return null
  }

  try {
    const user: unknown = JSON.parse(value)
    if (
      typeof user === 'object' &&
      user !== null &&
      'id' in user &&
      typeof user.id === 'number' &&
      'name' in user &&
      typeof user.name === 'string' &&
      'email' in user &&
      typeof user.email === 'string' &&
      'role' in user &&
      (user.role === 'EMPLOYEE' || user.role === 'ADMIN')
    ) {
      return user as User
    }
  } catch (error) {
    console.error('Could not read the saved user session', error)
  }

  localStorage.removeItem('dexa_user')
  localStorage.removeItem('dexa_access_token')
  return null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() =>
    localStorage.getItem('dexa_access_token') ? readStoredUser() : null,
  )

  async function login(email: string, password: string): Promise<User> {
    const response = await employeeApi.post<LoginResponse>('/auth/login', {
      email,
      password,
    })
    localStorage.setItem('dexa_access_token', response.data.accessToken)
    localStorage.setItem('dexa_user', JSON.stringify(response.data.user))
    setUser(response.data.user)
    return response.data.user
  }

  function logout(): void {
    localStorage.removeItem('dexa_access_token')
    localStorage.removeItem('dexa_user')
    setUser(null)
  }

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      login,
      logout,
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

