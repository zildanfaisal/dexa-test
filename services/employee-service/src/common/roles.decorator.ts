import { SetMetadata } from '@nestjs/common';
import type { EmployeeRole } from '../employees/employee.entity.js';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: EmployeeRole[]) => SetMetadata(ROLES_KEY, roles);
