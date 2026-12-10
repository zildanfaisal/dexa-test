import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AdminAttendancesPage } from './pages/AdminAttendancesPage'
import { EmployeesPage } from './pages/EmployeesPage'
import { LoginPage } from './pages/LoginPage'
import { AttendancePage } from './pages/AttendancePage'
import { getHomePath } from './types'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/useAuth'
import './App.css'

function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={user ? getHomePath(user.role) : '/login'} replace />
}

function AppRoutes() {
  return (
    <>
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute role="EMPLOYEE" />}>
            <Route path="/attendance" element={<AttendancePage />} />
          </Route>
          <Route element={<ProtectedRoute role="ADMIN" />}>
            <Route path="/admin/employees" element={<EmployeesPage />} />
            <Route
              path="/admin/attendances"
              element={<AdminAttendancesPage />}
            />
          </Route>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </main>
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
