import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client'
import { useAuth } from '../context/useAuth'
import { getHomePath } from '../types'

export function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) {
      navigate(getHomePath(user.role), { replace: true })
    }
  }, [navigate, user])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
    } catch (loginError) {
      setError(getApiErrorMessage(loginError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-layout">
      <section className="login-intro">
        <div className="login-brand-mark">D</div>
        <p className="eyebrow">DEXA GROUP · PEOPLE PLATFORM</p>
        <h1>Selamat datang kembali.</h1>
        <p className="login-intro-copy">
          Satu tempat untuk absensi kerja dari rumah dan pengelolaan karyawan.
        </p>
        <div className="intro-decoration" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </section>

      <section className="login-panel">
        <div className="login-form-wrap">
          <p className="eyebrow">AKUN ANDA</p>
          <h2>Masuk ke Dexa</h2>
          <p className="muted">Gunakan email dan kata sandi yang terdaftar.</p>

          <form className="form-stack login-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="login-email">Email</label>
              <input
                autoComplete="email"
                id="login-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@perusahaan.com"
                required
                type="email"
                value={email}
              />
            </div>
            <div className="field">
              <label htmlFor="login-password">Kata sandi</label>
              <input
                autoComplete="current-password"
                id="login-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Masukkan kata sandi"
                required
                type="password"
                value={password}
              />
            </div>
            {error && (
              <p className="form-alert form-alert-error" role="alert">
                {error}
              </p>
            )}
            <button className="button button-primary button-full" disabled={loading}>
              {loading ? 'Memeriksa akun…' : 'Masuk'}
            </button>
          </form>

          <p className="login-footer">Akses aman untuk karyawan dan HRD.</p>
        </div>
      </section>
    </div>
  )
}
