export type EmployeeRole = 'EMPLOYEE' | 'ADMIN'

export interface User {
  id: number
  name: string
  email: string
  role: EmployeeRole
}

export interface Employee {
  id: number
  employeeCode: string
  fullName: string
  email: string
  phone: string | null
  position: string | null
  department: string | null
  role: EmployeeRole
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Attendance {
  id: number
  employeeId: number
  employeeName: string
  attendanceDate: string
  attendedAt: string
  photoPath: string
  photoUrl: string
  notes: string | null
  createdAt: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: Pagination
}

export function getHomePath(role: EmployeeRole): string {
  return role === 'ADMIN' ? '/admin/employees' : '/attendance'
}
