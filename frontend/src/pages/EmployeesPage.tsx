import { useEffect, useState, type FormEvent } from 'react'
import { employeeApi, getApiErrorMessage } from '../api/client'
import { DataTable, type TableColumn } from '../components/DataTable'
import { Modal } from '../components/Modal'
import { useAuth } from '../context/useAuth'
import type {
  Employee,
  EmployeeRole,
  PaginatedResponse,
} from '../types'

const PAGE_SIZE = 10

interface EmployeeFormValues {
  employeeCode: string
  fullName: string
  email: string
  password?: string
  phone: string
  position: string
  department: string
  role: EmployeeRole
}

export function EmployeesPage() {
  const { user } = useAuth()
  const [result, setResult] = useState<PaginatedResponse<Employee> | null>(null)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modalError, setModalError] = useState('')
  const [modalEmployee, setModalEmployee] = useState<Employee | null | undefined>()

  useEffect(() => {
    let active = true
    employeeApi
      .get<PaginatedResponse<Employee>>('/employees', {
        params: {
          search: search || undefined,
          role: roleFilter || undefined,
          isActive: statusFilter ? statusFilter === 'active' : undefined,
          page,
          limit: PAGE_SIZE,
        },
      })
      .then((response) => {
        if (active) setResult(response.data)
      })
      .catch((requestError: unknown) => {
        if (active) setError(getApiErrorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [page, reloadKey, roleFilter, search, statusFilter])

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setPage(1)
    setSearch(searchInput.trim())
    setReloadKey((value) => value + 1)
  }

  function handlePageChange(nextPage: number) {
    setLoading(true)
    setError('')
    setPage(nextPage)
  }

  function openModal(employee: Employee | null) {
    setModalError('')
    setModalEmployee(employee)
  }

  function closeModal() {
    setModalError('')
    setModalEmployee(undefined)
  }

  async function handleSave(values: EmployeeFormValues) {
    setSaving(true)
    setError('')
    setModalError('')
    setSuccess('')
    try {
      const payload = {
        ...values,
        phone: values.phone || null,
        position: values.position || null,
        department: values.department || null,
      }
      if (modalEmployee) {
        await employeeApi.patch(`/employees/${modalEmployee.id}`, payload)
        setSuccess('Data karyawan berhasil diperbarui.')
      } else {
        await employeeApi.post('/employees', payload)
        setSuccess('Karyawan baru berhasil ditambahkan.')
        setPage(1)
      }
      closeModal()
      setLoading(true)
      setReloadKey((value) => value + 1)
    } catch (requestError) {
      setModalError(getApiErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function handleDeactivate(employee: Employee) {
    if (!window.confirm(`Nonaktifkan akun ${employee.fullName}?`)) {
      return
    }

    setError('')
    setSuccess('')
    try {
      await employeeApi.delete(`/employees/${employee.id}`)
      setSuccess(`${employee.fullName} berhasil dinonaktifkan.`)
      setPage(1)
      setLoading(true)
      setReloadKey((value) => value + 1)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    }
  }

  async function handleActivate(employee: Employee) {
    if (!window.confirm(`Aktifkan kembali akun ${employee.fullName}?`)) {
      return
    }

    setError('')
    setSuccess('')
    try {
      await employeeApi.patch(`/employees/${employee.id}/activate`)
      setSuccess(`${employee.fullName} berhasil diaktifkan kembali.`)
      setPage(1)
      setLoading(true)
      setReloadKey((value) => value + 1)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    }
  }

  const columns: TableColumn<Employee>[] = [
    {
      key: 'employee',
      title: 'Karyawan',
      render: (employee) => (
        <div className="table-person">
          <span className="table-avatar" aria-hidden="true">
            {employee.fullName.slice(0, 1).toUpperCase()}
          </span>
          <span>
            <strong>{employee.fullName}</strong>
            <small>{employee.employeeCode}</small>
          </span>
        </div>
      ),
    },
    {
      key: 'email',
      title: 'Email',
      render: (employee) => employee.email,
    },
    {
      key: 'department',
      title: 'Departemen / Posisi',
      render: (employee) => (
        <span>
          {employee.department || '—'}
          {employee.position && <small className="table-subtext">{employee.position}</small>}
        </span>
      ),
    },
    {
      key: 'role',
      title: 'Role',
      render: (employee) => (
        <span className={`badge ${employee.role === 'ADMIN' ? 'badge-purple' : 'badge-neutral'}`}>
          {employee.role === 'ADMIN' ? 'Admin' : 'Karyawan'}
        </span>
      ),
    },
    {
      key: 'status',
      title: 'Status',
      render: (employee) => (
        <span className={`badge ${employee.isActive ? 'badge-success' : 'badge-neutral'}`}>
          {employee.isActive ? 'Aktif' : 'Nonaktif'}
        </span>
      ),
    },
    {
      key: 'actions',
      title: '',
      className: 'actions-cell',
      render: (employee) => (
        <div className="row-actions">
          <button
            className="button button-secondary button-small"
            onClick={() => openModal(employee)}
            type="button"
          >
            Edit
          </button>
          {employee.isActive && (
            <button
              className="button button-danger-quiet button-small"
              disabled={employee.id === user?.id}
              onClick={() => void handleDeactivate(employee)}
              title={employee.id === user?.id ? 'Tidak dapat menonaktifkan akun sendiri' : undefined}
              type="button"
            >
              Nonaktifkan
            </button>
          )}
          {!employee.isActive && (
            <button
              className="button button-secondary button-small"
              onClick={() => void handleActivate(employee)}
              type="button"
            >
              Aktifkan
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="page-container">
      <div className="page-heading">
        <div>
          <p className="eyebrow">PANEL HRD</p>
          <h1>Data karyawan</h1>
          <p className="muted">Kelola data dan akses karyawan perusahaan.</p>
        </div>
        <button
          className="button button-primary"
          onClick={() => openModal(null)}
          type="button"
        >
          <span aria-hidden="true">+</span> Tambah karyawan
        </button>
      </div>

      {error && <p className="form-alert form-alert-error" role="alert">{error}</p>}
      {success && <p className="form-alert form-alert-success" role="status">{success}</p>}

      <section className="panel">
        <form className="filter-row employee-search" onSubmit={handleSearch}>
          <div className="field search-field">
            <label htmlFor="employee-search">Cari karyawan</label>
            <input
              id="employee-search"
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Nama, email, atau kode karyawan"
              type="search"
              value={searchInput}
            />
          </div>
          <div className="field employee-filter-field">
            <label htmlFor="employee-role-filter">Role</label>
            <select
              id="employee-role-filter"
              onChange={(event) => {
                setRoleFilter(event.target.value)
                setPage(1)
                setLoading(true)
                setError('')
              }}
              value={roleFilter}
            >
              <option value="">Semua role</option>
              <option value="ADMIN">Admin HRD</option>
              <option value="EMPLOYEE">Karyawan</option>
            </select>
          </div>
          <div className="field employee-filter-field">
            <label htmlFor="employee-status-filter">Status</label>
            <select
              id="employee-status-filter"
              onChange={(event) => {
                setStatusFilter(event.target.value)
                setPage(1)
                setLoading(true)
                setError('')
              }}
              value={statusFilter}
            >
              <option value="">Semua status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>
          <button className="button button-secondary" type="submit">Cari</button>
          <span className="filter-spacer" />
          {result && <span className="muted">{result.pagination.total} karyawan</span>}
        </form>
        {loading ? (
          <div className="loading-state">Memuat data karyawan…</div>
        ) : result ? (
          <DataTable
            columns={columns}
            emptyMessage="Tidak ada karyawan yang cocok."
            getRowKey={(employee) => employee.id}
            onPageChange={handlePageChange}
            pagination={result.pagination}
            rows={result.data}
          />
        ) : (
          <div className="empty-state">Data karyawan belum dapat dimuat.</div>
        )}
      </section>

      {modalEmployee !== undefined && (
        <Modal
          onClose={closeModal}
          title={modalEmployee ? 'Edit data karyawan' : 'Tambah karyawan'}
        >
          <EmployeeForm
            employee={modalEmployee}
            error={modalError}
            onCancel={closeModal}
            onSubmit={handleSave}
            saving={saving}
          />
        </Modal>
      )}
    </div>
  )
}

function EmployeeForm({
  employee,
  error,
  onCancel,
  onSubmit,
  saving,
}: {
  employee: Employee | null
  error: string
  onCancel: () => void
  onSubmit: (values: EmployeeFormValues) => Promise<void>
  saving: boolean
}) {
  const [employeeCode, setEmployeeCode] = useState(employee?.employeeCode ?? '')
  const [fullName, setFullName] = useState(employee?.fullName ?? '')
  const [email, setEmail] = useState(employee?.email ?? '')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState(employee?.phone ?? '')
  const [position, setPosition] = useState(employee?.position ?? '')
  const [department, setDepartment] = useState(employee?.department ?? '')
  const [role, setRole] = useState<EmployeeRole>(employee?.role ?? 'EMPLOYEE')
  const [formError, setFormError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    if (!employee && !password) {
      setFormError('Kata sandi wajib diisi untuk karyawan baru.')
      return
    }

    await onSubmit({
      employeeCode,
      fullName,
      email,
      password: password || undefined,
      phone,
      position,
      department,
      role,
    })
  }

  return (
    <form className="form-stack modal-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="employee-code">Kode karyawan</label>
          <input
            id="employee-code"
            maxLength={20}
            onChange={(event) => setEmployeeCode(event.target.value)}
            required
            value={employeeCode}
          />
        </div>
        <div className="field">
          <label htmlFor="employee-name">Nama lengkap</label>
          <input
            id="employee-name"
            maxLength={100}
            onChange={(event) => setFullName(event.target.value)}
            required
            value={fullName}
          />
        </div>
        <div className="field">
          <label htmlFor="employee-email">Email</label>
          <input
            autoComplete="email"
            id="employee-email"
            maxLength={100}
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </div>
        <div className="field">
          <label htmlFor="employee-role">Role</label>
          <select
            id="employee-role"
            onChange={(event) => setRole(event.target.value as EmployeeRole)}
            value={role}
          >
            <option value="EMPLOYEE">Karyawan</option>
            <option value="ADMIN">Admin HRD</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="employee-password">
            Kata sandi {employee && <span className="optional">(kosongkan jika tidak diubah)</span>}
          </label>
          <input
            autoComplete="new-password"
            id="employee-password"
            maxLength={72}
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required={!employee}
            type="password"
            value={password}
          />
        </div>
        <div className="field">
          <label htmlFor="employee-phone">Nomor telepon <span className="optional">(opsional)</span></label>
          <input
            id="employee-phone"
            maxLength={20}
            onChange={(event) => setPhone(event.target.value)}
            value={phone}
          />
        </div>
        <div className="field">
          <label htmlFor="employee-department">Departemen <span className="optional">(opsional)</span></label>
          <input
            id="employee-department"
            maxLength={100}
            onChange={(event) => setDepartment(event.target.value)}
            value={department}
          />
        </div>
        <div className="field">
          <label htmlFor="employee-position">Posisi <span className="optional">(opsional)</span></label>
          <input
            id="employee-position"
            maxLength={100}
            onChange={(event) => setPosition(event.target.value)}
            value={position}
          />
        </div>
      </div>

      {(formError || error) && (
        <p className="form-alert form-alert-error" role="alert">
          {formError || error}
        </p>
      )}
      <div className="modal-actions">
        <button className="button button-secondary" onClick={onCancel} type="button">
          Batal
        </button>
        <button className="button button-primary" disabled={saving} type="submit">
          {saving ? 'Menyimpan…' : employee ? 'Simpan perubahan' : 'Tambah karyawan'}
        </button>
      </div>
    </form>
  )
}
