import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { Test } from '@nestjs/testing';
import { Employee, EmployeeRole } from './employee.entity.js';
import { ListEmployeesDto } from './dto/list-employees.dto.js';
import { EmployeesService } from './employees.service.js';

describe('EmployeesService', () => {
  const where = vi.fn();
  const orderBy = vi.fn();
  const skip = vi.fn();
  const take = vi.fn();
  const getManyAndCount = vi.fn();
  const createQueryBuilder = vi.fn();
  const findOneBy = vi.fn();
  const save = vi.fn();
  let employeesService: EmployeesService;

  beforeEach(async () => {
    where.mockReset();
    orderBy.mockReset();
    skip.mockReset();
    take.mockReset();
    getManyAndCount.mockReset().mockResolvedValue([[], 0]);
    createQueryBuilder.mockReset();
    findOneBy.mockReset();
    save.mockReset();

    const builder = { where, orderBy, skip, take, getManyAndCount };
    where.mockReturnValue(builder);
    orderBy.mockReturnValue(builder);
    skip.mockReturnValue(builder);
    take.mockReturnValue(builder);
    createQueryBuilder.mockReturnValue(builder);

    const moduleRef = await Test.createTestingModule({
      providers: [
        EmployeesService,
        {
          provide: getRepositoryToken(Employee),
          useValue: { createQueryBuilder, findOneBy, save },
        },
      ],
    }).compile();

    employeesService = moduleRef.get(EmployeesService);
  });

  it('filters employees by role and inactive status', async () => {
    const query = plainToInstance(ListEmployeesDto, {
      role: EmployeeRole.EMPLOYEE,
      isActive: 'false',
    });

    expect(query.isActive).toBe(false);
    await employeesService.list(query);

    expect(where).toHaveBeenCalledWith(
      'employee.role = :role AND employee.isActive = :isActive',
      { role: EmployeeRole.EMPLOYEE, isActive: false },
    );
  });

  it('activates an inactive employee', async () => {
    const employee = Object.assign(new Employee(), { id: 8, isActive: false });
    findOneBy.mockResolvedValue(employee);
    save.mockResolvedValue(employee);

    await employeesService.activate(employee.id);

    expect(employee.isActive).toBe(true);
    expect(save).toHaveBeenCalledWith(employee);
  });

  it('returns not found when activating an unknown employee', async () => {
    findOneBy.mockResolvedValue(null);

    await expect(employeesService.activate(404)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(save).not.toHaveBeenCalled();
  });
});
