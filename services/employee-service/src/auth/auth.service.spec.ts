import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { AuthService } from './auth.service.js';
import { Employee, EmployeeRole } from '../employees/employee.entity.js';
import { EmployeesService } from '../employees/employees.service.js';

describe('AuthService', () => {
  let authService: AuthService;
  const findOne = vi.fn();
  const signAsync = vi.fn();

  beforeEach(async () => {
    findOne.mockReset();
    signAsync.mockReset().mockResolvedValue('signed-token');
    const app: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(Employee),
          useValue: { findOne },
        },
        {
          provide: JwtService,
          useValue: { signAsync },
        },
      ],
    }).compile();

    authService = app.get<AuthService>(AuthService);
  });

  it('rejects credentials that do not match an employee', async () => {
    findOne.mockResolvedValue(null);

    await expect(
      authService.login('missing@dexa.test', 'wrong-password'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(signAsync).not.toHaveBeenCalled();
  });

  it('issues a token without returning the password hash', async () => {
    const password = 'Employee123!';
    const employee = Object.assign(new Employee(), {
      id: 7,
      fullName: 'Test Employee',
      email: 'employee@dexa.test',
      password: await bcrypt.hash(password, 4),
      role: EmployeeRole.EMPLOYEE,
      isActive: true,
    });

    findOne.mockResolvedValue(employee);

    await expect(authService.login(employee.email, password)).resolves.toEqual({
      accessToken: 'signed-token',
      user: {
        id: employee.id,
        name: employee.fullName,
        email: employee.email,
        role: employee.role,
      },
    });
    expect(signAsync).toHaveBeenCalledWith({
      sub: employee.id,
      name: employee.fullName,
      role: employee.role,
    });
  });

  it('rejects inactive employees', async () => {
    findOne.mockResolvedValue(
      Object.assign(new Employee(), {
        id: 7,
        fullName: 'Inactive Employee',
        email: 'inactive@dexa.test',
        password: 'unused-hash',
        role: EmployeeRole.EMPLOYEE,
        isActive: false,
      }),
    );

    await expect(
      authService.login('inactive@dexa.test', 'Employee123!'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(signAsync).not.toHaveBeenCalled();
  });
});

describe('EmployeesService', () => {
  it('does not allow an admin to deactivate their own account', async () => {
    const findOneBy = vi.fn();
    const save = vi.fn();
    const app = await Test.createTestingModule({
      providers: [
        EmployeesService,
        {
          provide: getRepositoryToken(Employee),
          useValue: { findOneBy, save },
        },
      ],
    }).compile();
    const employeesService = app.get<EmployeesService>(EmployeesService);

    await expect(
      employeesService.deactivate(7, {
        id: 7,
        name: 'Dexa Admin',
        role: EmployeeRole.ADMIN,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(findOneBy).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });
});
