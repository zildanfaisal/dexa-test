import axios, { type AxiosError, type AxiosInstance } from 'axios'

export const EMPLOYEE_API_URL =
  import.meta.env.VITE_EMPLOYEE_API_URL || 'http://localhost:3001'
export const ATTENDANCE_API_URL =
  import.meta.env.VITE_ATTENDANCE_API_URL || 'http://localhost:3002'

export const employeeApi = axios.create({ baseURL: EMPLOYEE_API_URL })
export const attendanceApi = axios.create({ baseURL: ATTENDANCE_API_URL })

function configureInterceptors(client: AxiosInstance): void {
  client.interceptors.request.use((config) => {
    const token = localStorage.getItem('dexa_access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  client.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      const requestUrl = error.config?.url ?? ''
      if (error.response?.status === 401 && !requestUrl.endsWith('/auth/login')) {
        localStorage.removeItem('dexa_access_token')
        localStorage.removeItem('dexa_user')
        window.location.assign('/login')
      }
      return Promise.reject(error)
    },
  )
}

configureInterceptors(employeeApi)
configureInterceptors(attendanceApi)

export function getApiErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) {
    return 'Terjadi kesalahan. Silakan coba lagi.'
  }

  const responseData: unknown = error.response?.data
  if (
    typeof responseData === 'object' &&
    responseData !== null &&
    'message' in responseData
  ) {
    const message = responseData.message
    if (typeof message === 'string') {
      return message
    }
    if (Array.isArray(message)) {
      return message.filter((item): item is string => typeof item === 'string').join(', ')
    }
  }

  return error.message || 'Terjadi kesalahan. Silakan coba lagi.'
}
