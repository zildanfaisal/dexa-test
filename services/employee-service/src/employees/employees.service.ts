import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { QueryFailedError, Repository } from 'typeorm';
import type { AuthenticatedUser } from '../common/authenticated-user.interface.js';
import { Employee, EmployeeRole } from './employee.entity.js';
import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { ListEmployeesDto } from './dto/list-employees.dto.js';
import { UpdateEmployeeDto } from './dto/update-employee.dto.js';

const PASSWORD_ROUNDS = 10;

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employees: Repository<Employee>,
  ) {}

  async list(query: ListEmployeesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const builder = this.employees.createQueryBuilder('employee');
    const conditions: string[] = [];
    const parameters: Record<string, string | boolean> = {};

    if (query.search?.trim()) {
      conditions.push(
        '(employee.employeeCode LIKE :search OR employee.fullName LIKE :search OR employee.email LIKE :search)',
      );
      parameters.search = `%${query.search.trim()}%`;
    }
    if (query.role !== undefined) {
      conditions.push('employee.role = :role');
      parameters.role = query.role;
    }
    if (query.isActive !== undefined) {
      conditions.push('employee.isActive = :isActive');
      parameters.isActive = query.isActive;
    }
    if (conditions.length > 0) {
      builder.where(conditions.join(' AND '), parameters);
    }

    const [employees, total] = await builder
      .orderBy('employee.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: employees.map((employee) => this.toPublicEmployee(employee)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getById(id: number) {
    const employee = await this.findEmployee(id);
    return this.toPublicEmployee(employee);
  }

  async create(dto: CreateEmployeeDto) {
    const employee = this.employees.create({
      employeeCode: dto.employeeCode,
      fullName: dto.fullName,
      email: dto.email,
      password: await bcrypt.hash(dto.password, PASSWORD_ROUNDS),
      phone: dto.phone ?? null,
      position: dto.position ?? null,
      department: dto.department ?? null,
      role: dto.role ?? EmployeeRole.EMPLOYEE,
      isActive: true,
    });

    try {
      return this.toPublicEmployee(await this.employees.save(employee));
    } catch (error) {
      this.throwIfDuplicate(error);
      throw error;
    }
  }

  async update(id: number, dto: UpdateEmployeeDto) {
    const employee = await this.findEmployee(id);

    if (dto.employeeCode !== undefined) {
      employee.employeeCode = dto.employeeCode;
    }
    if (dto.fullName !== undefined) {
      employee.fullName = dto.fullName;
    }
    if (dto.email !== undefined) {
      employee.email = dto.email;
    }
    if (dto.password !== undefined) {
      employee.password = await bcrypt.hash(dto.password, PASSWORD_ROUNDS);
    }
    if (dto.phone !== undefined) {
      employee.phone = dto.phone;
    }
    if (dto.position !== undefined) {
      employee.position = dto.position;
    }
    if (dto.department !== undefined) {
      employee.department = dto.department;
    }
    if (dto.role !== undefined) {
      employee.role = dto.role;
    }

    try {
      return this.toPublicEmployee(await this.employees.save(employee));
    } catch (error) {
      this.throwIfDuplicate(error);
      throw error;
    }
  }

  async deactivate(id: number, actor: AuthenticatedUser): Promise<void> {
    if (id === actor.id) {
      throw new ConflictException('You cannot deactivate your own account');
    }

    const employee = await this.findEmployee(id);
    employee.isActive = false;
    await this.employees.save(employee);
  }

  async activate(id: number): Promise<void> {
    const employee = await this.findEmployee(id);
    employee.isActive = true;
    await this.employees.save(employee);
  }

  private async findEmployee(id: number): Promise<Employee> {
    const employee = await this.employees.findOneBy({ id });
    if (!employee) {
      throw new NotFoundException('Employee not found');
    }
    return employee;
  }

  private throwIfDuplicate(error: unknown): void {
    if (
      error instanceof QueryFailedError &&
      typeof error.driverError === 'object' &&
      error.driverError !== null &&
      'code' in error.driverError &&
      error.driverError.code === 'ER_DUP_ENTRY'
    ) {
      throw new ConflictException('Employee code or email already exists');
    }
  }

  private toPublicEmployee(employee: Employee) {
    return {
      id: employee.id,
      employeeCode: employee.employeeCode,
      fullName: employee.fullName,
      email: employee.email,
      phone: employee.phone,
      position: employee.position,
      department: employee.department,
      role: employee.role,
      isActive: employee.isActive,
      createdAt: employee.createdAt,
      updatedAt: employee.updatedAt,
    };
  }
}
