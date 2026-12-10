import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getHomePath, type EmployeeRole } from '../types'

export function ProtectedRoute({ role }: { role: EmployeeRole }) {
  const { user } = useAuth()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (user.role !== role) {
    return <Navigate to={getHomePath(user.role)} replace />
  }

  return <Outlet />
}
