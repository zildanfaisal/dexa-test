import { useEffect, useState, type FormEvent } from 'react'
import { ATTENDANCE_API_URL, attendanceApi, getApiErrorMessage } from '../api/client'
import { DataTable, type TableColumn } from '../components/DataTable'
import { PhotoUploadInput } from '../components/PhotoUploadInput'
import type { Attendance, PaginatedResponse } from '../types'
import { formatAttendanceDate, formatJakartaDateTime, getJakartaDateToday } from '../utils/format'

const PAGE_SIZE = 10

export function AttendancePage() {
  const [history, setHistory] = useState<PaginatedResponse<Attendance> | null>(null)
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null)
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [notes, setNotes] = useState('')
  const isCheckedInToday =
    todayAttendance?.attendanceDate.slice(0, 10) === getJakartaDateToday()

  useEffect(() => {
    let active = true
    attendanceApi
      .get<PaginatedResponse<Attendance>>('/attendances/me', {
        params: { page, limit: PAGE_SIZE },
      })
      .then((response) => {
        if (active) {
          setHistory(response.data)
          if (page === 1) {
            setTodayAttendance(
              response.data.data.find(
                (attendance) =>
                  attendance.attendanceDate.slice(0, 10) ===
                  getJakartaDateToday(),
              ) ?? null,
            )
          }
        }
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
  }, [page, reloadKey])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!photo) {
      setSubmitError('Pilih foto bukti absensi terlebih dahulu.')
      return
    }

    setSubmitting(true)
    setSubmitError('')
    setError('')
    const formData = new FormData()
    formData.append('photo', photo)
    if (notes.trim()) {
      formData.append('notes', notes.trim())
    }

    try {
      await attendanceApi.post('/attendances', formData)
      setPhoto(null)
      setNotes('')
      setLoading(true)
      setPage(1)
      setReloadKey((value) => value + 1)
    } catch (requestError) {
      setSubmitError(getApiErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  function handlePageChange(nextPage: number) {
    setLoading(true)
    setError('')
    setPage(nextPage)
  }

  const columns: TableColumn<Attendance>[] = [
    {
      key: 'date',
      title: 'Tanggal',
      render: (attendance) => formatAttendanceDate(attendance.attendanceDate),
    },
    {
      key: 'time',
      title: 'Waktu absen',
      render: (attendance) => formatJakartaDateTime(attendance.attendedAt),
    },
    {
      key: 'photo',
      title: 'Foto',
      render: (attendance) => (
        <a
          className="text-link"
          href={new URL(attendance.photoUrl, ATTENDANCE_API_URL).toString()}
          rel="noreferrer"
          target="_blank"
        >
          Lihat foto
        </a>
      ),
    },
    {
      key: 'notes',
      title: 'Catatan',
      render: (attendance) => attendance.notes || '—',
    },
  ]

  return (
    <div className="page-container">
      <div className="page-heading">
        <div>
          <p className="eyebrow">RUANG KARYAWAN</p>
          <h1>Absensi WFH</h1>
          <p className="muted">Catat kehadiran dan lihat riwayat absensi Anda.</p>
        </div>
        <div className="date-chip">
          <span className="status-dot" />
          {formatAttendanceDate(getJakartaDateToday())}
        </div>
      </div>

      {error && <p className="form-alert form-alert-error" role="alert">{error}</p>}

      <section className="attendance-layout">
        <div className="panel attendance-form-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">HARI INI</p>
              <h2>Catat kehadiran</h2>
            </div>
            {isCheckedInToday ? (
              <span className="badge badge-success">Sudah absen</span>
            ) : (
              <span className="badge badge-neutral">Belum absen</span>
            )}
          </div>

          {isCheckedInToday && todayAttendance ? (
            <div className="attendance-complete">
              <span className="complete-icon" aria-hidden="true">✓</span>
              <div>
                <strong>Absensi hari ini sudah tercatat.</strong>
                <p className="muted">
                  Dikirim pukul {formatJakartaDateTime(todayAttendance.attendedAt)} WIB.
                </p>
              </div>
            </div>
          ) : (
            <form className="form-stack" onSubmit={handleSubmit}>
              <PhotoUploadInput file={photo} onChange={setPhoto} />
              <div className="field">
                <label htmlFor="attendance-notes">Catatan <span className="optional">(opsional)</span></label>
                <textarea
                  id="attendance-notes"
                  maxLength={255}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Ceritakan singkat aktivitas kerja hari ini"
                  rows={3}
                  value={notes}
                />
              </div>
              {submitError && (
                <p className="form-alert form-alert-error" role="alert">
                  {submitError}
                </p>
              )}
              <p className="form-note">
                Waktu dan tanggal absensi dicatat otomatis oleh server.
              </p>
              <button
                className="button button-primary button-full"
                disabled={submitting}
                type="submit"
              >
                {submitting ? 'Mengirim absensi…' : 'Kirim absensi'}
              </button>
            </form>
          )}
        </div>

        <aside className="panel attendance-info-panel">
          <span className="info-icon" aria-hidden="true">i</span>
          <h3>Ingat sebelum mengirim</h3>
          <ul className="info-list">
            <li>Unggah foto JPG atau PNG, maksimal 5 MB.</li>
            <li>Pastikan foto menunjukkan bukti Anda sedang bekerja.</li>
            <li>Absensi hanya dapat dikirim satu kali per hari.</li>
          </ul>
        </aside>
      </section>

      <section className="panel history-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">CATATAN KEHADIRAN</p>
            <h2>Riwayat absensi</h2>
          </div>
          {history && <span className="muted">{history.pagination.total} catatan</span>}
        </div>
        {loading ? (
          <div className="loading-state">Memuat riwayat absensi…</div>
        ) : history ? (
          <DataTable
            columns={columns}
            emptyMessage="Belum ada riwayat absensi."
            getRowKey={(attendance) => attendance.id}
            onPageChange={handlePageChange}
            pagination={history.pagination}
            rows={history.data}
          />
        ) : (
          <div className="empty-state">Riwayat belum dapat dimuat.</div>
        )}
      </section>
    </div>
  )
}
