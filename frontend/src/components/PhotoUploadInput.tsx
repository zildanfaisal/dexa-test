import { useRef, useState, type ChangeEvent } from 'react'

const MAX_FILE_SIZE = 5 * 1024 * 1024
const ACCEPTED_TYPES = ['image/jpeg', 'image/png']

interface PhotoUploadInputProps {
  file: File | null
  onChange: (file: File | null) => void
  error?: string
}

export function PhotoUploadInput({
  file,
  onChange,
  error,
}: PhotoUploadInputProps) {
  const [preview, setPreview] = useState<string | null>(null)
  const [validationError, setValidationError] = useState('')
  const readId = useRef(0)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const currentRead = ++readId.current
    const selectedFile = event.target.files?.[0] ?? null
    setValidationError('')
    setPreview(null)

    if (!selectedFile) {
      setPreview(null)
      onChange(null)
      return
    }
    if (!ACCEPTED_TYPES.includes(selectedFile.type)) {
      setValidationError('Pilih foto berformat JPG atau PNG.')
      setPreview(null)
      event.target.value = ''
      onChange(null)
      return
    }
    if (selectedFile.size > MAX_FILE_SIZE) {
      setValidationError('Ukuran foto maksimal 5 MB.')
      setPreview(null)
      event.target.value = ''
      onChange(null)
      return
    }

    onChange(selectedFile)
    event.target.value = ''
    const reader = new FileReader()
    reader.onload = () => {
      if (currentRead !== readId.current) return
      if (typeof reader.result === 'string') {
        setPreview(reader.result)
      } else {
        setValidationError('Foto tidak dapat dibaca.')
        onChange(null)
      }
    }
    reader.onerror = () => {
      if (currentRead !== readId.current) return
      setValidationError('Foto tidak dapat dibaca.')
      setPreview(null)
      onChange(null)
    }
    reader.readAsDataURL(selectedFile)
  }

  return (
    <div className="field">
      <label htmlFor="attendance-photo">Foto bukti kerja</label>
      <label className="photo-picker" htmlFor="attendance-photo">
        {file && preview ? (
          <img alt="Pratinjau foto absensi" src={preview} />
        ) : (
          <span className="photo-placeholder" aria-hidden="true">
            <span className="photo-plus">+</span>
            <span>Pilih foto</span>
          </span>
        )}
        <input
          accept="image/jpeg,image/png"
          id="attendance-photo"
          onChange={handleChange}
          type="file"
        />
      </label>
      <div className="field-hint">
        {file ? `${file.name} · ${(file.size / (1024 * 1024)).toFixed(2)} MB` : 'JPG atau PNG, maksimal 5 MB'}
      </div>
      {(validationError || error) && (
        <p className="field-error" role="alert">
          {validationError || error}
        </p>
      )}
    </div>
  )
}
