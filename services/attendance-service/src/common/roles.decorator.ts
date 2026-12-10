import { SetMetadata } from '@nestjs/common';
import type { EmployeeRole } from '../auth/jwt.strategy.js';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: EmployeeRole[]) => SetMetadata(ROLES_KEY, roles);
