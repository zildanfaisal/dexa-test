import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="site-header">
      <NavLink className="brand" to={user?.role === 'ADMIN' ? '/admin/employees' : '/attendance'}>
        <span className="brand-mark" aria-hidden="true">D</span>
        <span>
          <strong>Dexa</strong>
          <small>People &amp; Attendance</small>
        </span>
      </NavLink>

      {user && (
        <div className="header-account">
          <nav className="main-nav" aria-label="Navigasi utama">
            {user.role === 'EMPLOYEE' ? (
              <NavLink to="/attendance">Absensi</NavLink>
            ) : (
              <>
                <NavLink to="/admin/employees">Karyawan</NavLink>
                <NavLink to="/admin/attendances">Monitoring absensi</NavLink>
              </>
            )}
          </nav>
          <div className="user-menu">
            <span className="user-avatar" aria-hidden="true">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="user-name">{user.name}</span>
            <button className="button button-quiet button-small" onClick={handleLogout}>
              Keluar
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
