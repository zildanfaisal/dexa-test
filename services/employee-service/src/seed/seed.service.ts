import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Employee, EmployeeRole } from '../employees/employee.entity.js';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Employee)
    private readonly employees: Repository<Employee>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const adminCount = await this.employees.countBy({
      role: EmployeeRole.ADMIN,
    });
    if (adminCount > 0) {
      return;
    }

    const admin = this.employees.create({
      employeeCode: 'ADMIN001',
      fullName: 'Dexa Admin',
      email: 'admin@dexa.test',
      password: await bcrypt.hash('Admin123!', 10),
      role: EmployeeRole.ADMIN,
      isActive: true,
    });
    const employee = this.employees.create({
      employeeCode: 'EMP001',
      fullName: 'Demo Employee',
      email: 'employee@dexa.test',
      password: await bcrypt.hash('Employee123!', 10),
      role: EmployeeRole.EMPLOYEE,
      isActive: true,
    });

    await this.employees.save([admin, employee]);
    this.logger.log('Seeded the default admin and demo employee accounts');
  }
}
