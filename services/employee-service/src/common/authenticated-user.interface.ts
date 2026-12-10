import type { EmployeeRole } from '../employees/employee.entity.js';

export interface AuthenticatedUser {
  id: number;
  name: string;
  role: EmployeeRole;
}
