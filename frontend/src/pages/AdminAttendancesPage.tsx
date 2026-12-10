import { useEffect, useState, type FormEvent } from 'react'
import { ATTENDANCE_API_URL, attendanceApi, getApiErrorMessage } from '../api/client'
import { DataTable, type TableColumn } from '../components/DataTable'
import { Modal } from '../components/Modal'
import type { Attendance, PaginatedResponse } from '../types'
import { formatAttendanceDate, formatJakartaDateTime } from '../utils/format'

const PAGE_SIZE = 10

interface Filters {
  date_from: string
  date_to: string
  employee: string
}

export function AdminAttendancesPage() {
  const [filters, setFilters] = useState<Filters>({
    date_from: '',
    date_to: '',
    employee: '',
  })
  const [appliedFilters, setAppliedFilters] = useState<Filters>(filters)
  const [result, setResult] = useState<PaginatedResponse<Attendance> | null>(null)
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [photoPreview, setPhotoPreview] = useState<Attendance | null>(null)

  useEffect(() => {
    let active = true
    attendanceApi
      .get<PaginatedResponse<Attendance>>('/attendances', {
        params: {
          ...appliedFilters,
          date_from: appliedFilters.date_from || undefined,
          date_to: appliedFilters.date_to || undefined,
          employee: appliedFilters.employee || undefined,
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
  }, [appliedFilters, page, reloadKey])

  function handleFilter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setPage(1)
    setAppliedFilters(filters)
    setReloadKey((value) => value + 1)
  }

  function resetFilters() {
    const emptyFilters = { date_from: '', date_to: '', employee: '' }
    setLoading(true)
    setError('')
    setFilters(emptyFilters)
    setAppliedFilters(emptyFilters)
    setPage(1)
    setReloadKey((value) => value + 1)
  }

  function handlePageChange(nextPage: number) {
    setLoading(true)
    setError('')
    setPage(nextPage)
  }

  const columns: TableColumn<Attendance>[] = [
    {
      key: 'employee',
      title: 'Karyawan',
      render: (attendance) => (
        <div className="table-person">
          <span className="table-avatar" aria-hidden="true">
            {attendance.employeeName.slice(0, 1).toUpperCase()}
          </span>
          <span>
            <strong>{attendance.employeeName}</strong>
            <small>ID #{attendance.employeeId}</small>
          </span>
        </div>
      ),
    },
    {
      key: 'date',
      title: 'Tanggal',
      render: (attendance) => formatAttendanceDate(attendance.attendanceDate),
    },
    {
      key: 'time',
      title: 'Waktu masuk',
      render: (attendance) => formatJakartaDateTime(attendance.attendedAt),
    },
    {
      key: 'notes',
      title: 'Catatan',
      render: (attendance) => attendance.notes || '—',
    },
    {
      key: 'photo',
      title: 'Bukti foto',
      render: (attendance) => (
        <button
          className="button button-secondary button-small"
          onClick={() => setPhotoPreview(attendance)}
          type="button"
        >
          Lihat foto
        </button>
      ),
    },
  ]

  const previewUrl = photoPreview
    ? new URL(photoPreview.photoUrl, ATTENDANCE_API_URL).toString()
    : ''

  return (
    <div className="page-container">
      <div className="page-heading">
        <div>
          <p className="eyebrow">PANEL HRD</p>
          <h1>Monitoring absensi</h1>
          <p className="muted">Pantau absensi karyawan dan bukti foto yang dikirim.</p>
        </div>
        {result && (
          <div className="summary-chip">
            <strong>{result.pagination.total}</strong>
            <span>catatan ditemukan</span>
          </div>
        )}
      </div>

      {error && <p className="form-alert form-alert-error" role="alert">{error}</p>}

      <section className="panel">
        <form className="filter-row monitoring-filters" onSubmit={handleFilter}>
          <div className="field">
            <label htmlFor="date-from">Dari tanggal</label>
            <input
              id="date-from"
              onChange={(event) => setFilters({ ...filters, date_from: event.target.value })}
              type="date"
              value={filters.date_from}
            />
          </div>
          <div className="field">
            <label htmlFor="date-to">Sampai tanggal</label>
            <input
              id="date-to"
              onChange={(event) => setFilters({ ...filters, date_to: event.target.value })}
              type="date"
              value={filters.date_to}
            />
          </div>
          <div className="field monitoring-search">
            <label htmlFor="employee-filter">Nama karyawan</label>
            <input
              id="employee-filter"
              onChange={(event) => setFilters({ ...filters, employee: event.target.value })}
              placeholder="Cari nama"
              type="search"
              value={filters.employee}
            />
          </div>
          <button className="button button-primary" type="submit">Terapkan</button>
          <button className="button button-secondary" onClick={resetFilters} type="button">
            Reset
          </button>
        </form>

        {loading ? (
          <div className="loading-state">Memuat data absensi…</div>
        ) : result ? (
          <DataTable
            columns={columns}
            emptyMessage="Tidak ada absensi yang cocok dengan filter."
            getRowKey={(attendance) => attendance.id}
            onPageChange={handlePageChange}
            pagination={result.pagination}
            rows={result.data}
          />
        ) : (
          <div className="empty-state">Data absensi belum dapat dimuat.</div>
        )}
      </section>

      {photoPreview && (
        <Modal
          onClose={() => setPhotoPreview(null)}
          size="wide"
          title={`Bukti absensi · ${photoPreview.employeeName}`}
        >
          <div className="photo-preview-content">
            <img alt={`Bukti absensi ${photoPreview.employeeName}`} src={previewUrl} />
            <p className="muted">
              {formatAttendanceDate(photoPreview.attendanceDate)} ·{' '}
              {formatJakartaDateTime(photoPreview.attendedAt)} WIB
            </p>
          </div>
        </Modal>
      )}
    </div>
  )
}
