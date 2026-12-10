import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthenticatedUser } from '../common/authenticated-user.interface.js';
import { Employee } from '../employees/employee.entity.js';

export interface PublicEmployee {
  id: number;
  name: string;
  email: string;
  role: Employee['role'];
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Employee)
    private readonly employees: Repository<Employee>,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    const employee = await this.employees.findOne({
      where: { email },
      select: {
        id: true,
        fullName: true,
        email: true,
        password: true,
        role: true,
        isActive: true,
      },
    });

    if (
      !employee ||
      !employee.isActive ||
      !(await bcrypt.compare(password, employee.password))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload = {
      sub: employee.id,
      name: employee.fullName,
      role: employee.role,
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: this.toPublicEmployee(employee),
    };
  }

  async getCurrentUser(user: AuthenticatedUser): Promise<PublicEmployee> {
    const employee = await this.employees.findOneBy({
      id: user.id,
      isActive: true,
    });

    if (!employee) {
      throw new UnauthorizedException('Employee account is no longer active');
    }

    return this.toPublicEmployee(employee);
  }

  private toPublicEmployee(employee: Employee): PublicEmployee {
    return {
      id: employee.id,
      name: employee.fullName,
      email: employee.email,
      role: employee.role,
    };
  }
}
