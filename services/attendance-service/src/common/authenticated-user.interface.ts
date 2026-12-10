import type { EmployeeRole } from '../auth/jwt.strategy.js';

export interface AuthenticatedUser {
  id: number;
  name: string;
  role: EmployeeRole;
}
