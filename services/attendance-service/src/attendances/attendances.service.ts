import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { unlink, readFile } from 'node:fs/promises';
import type { AuthenticatedUser } from '../common/authenticated-user.interface.js';
import { Attendance } from './attendance.entity.js';
import { ListAttendancesDto } from './dto/list-attendances.dto.js';
import { ListMyAttendancesDto } from './dto/list-my-attendances.dto.js';
import { SubmitAttendanceDto } from './dto/submit-attendance.dto.js';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const JAKARTA_TIME_ZONE = 'Asia/Jakarta';

@Injectable()
export class AttendancesService {
  private readonly logger = new Logger(AttendancesService.name);

  constructor(
    @InjectRepository(Attendance)
    private readonly attendances: Repository<Attendance>,
  ) {}

  async submit(
    user: AuthenticatedUser,
    dto: SubmitAttendanceDto,
    photo: Express.Multer.File,
  ) {
    await this.validatePhoto(photo);

    const now = new Date();
    const attendanceDate = getJakartaDate(now);
    const attendance = this.attendances.create({
      employeeId: user.id,
      employeeName: user.name,
      attendanceDate,
      attendedAt: now,
      photoPath: `attendance/${photo.filename}`,
      notes: dto.notes ?? null,
    });

    try {
      const existing = await this.attendances.findOneBy({
        employeeId: user.id,
        attendanceDate,
      });
      if (existing) {
        throw new ConflictException(
          'Attendance has already been submitted for today',
        );
      }

      return this.toPublicAttendance(await this.attendances.save(attendance));
    } catch (error) {
      await this.removeUploadedPhoto(photo.path);
      if (error instanceof ConflictException || isDuplicateEntry(error)) {
        throw new ConflictException(
          'Attendance has already been submitted for today',
        );
      }
      throw error;
    }
  }

  async getMyHistory(userId: number, query: ListMyAttendancesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const [attendances, total] = await this.attendances.findAndCount({
      where: { employeeId: userId },
      order: { attendedAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return this.toPaginatedResponse(attendances, total, page, limit);
  }

  async listAll(query: ListAttendancesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const builder = this.attendances.createQueryBuilder('attendance');

    if (query.date_from) {
      builder.andWhere('attendance.attendanceDate >= :dateFrom', {
        dateFrom: query.date_from,
      });
    }
    if (query.date_to) {
      builder.andWhere('attendance.attendanceDate <= :dateTo', {
        dateTo: query.date_to,
      });
    }
    if (query.employee?.trim()) {
      builder.andWhere('attendance.employeeName LIKE :employee', {
        employee: `%${query.employee.trim()}%`,
      });
    }

    const [attendances, total] = await builder
      .orderBy('attendance.attendedAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return this.toPaginatedResponse(attendances, total, page, limit);
  }

  private async validatePhoto(photo: Express.Multer.File): Promise<void> {
    if (photo.size > MAX_PHOTO_BYTES) {
      await this.removeUploadedPhoto(photo.path);
      throw new BadRequestException('Photo must be 5 MB or smaller');
    }

    const signature = await readFile(photo.path);
    const isJpeg =
      photo.mimetype === 'image/jpeg' &&
      signature[0] === 0xff &&
      signature[1] === 0xd8 &&
      signature[2] === 0xff;
    const isPng =
      photo.mimetype === 'image/png' &&
      signature.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      );

    if (!isJpeg && !isPng) {
      await this.removeUploadedPhoto(photo.path);
      throw new BadRequestException('Photo must be a valid JPEG or PNG image');
    }
  }

  private async removeUploadedPhoto(filePath: string): Promise<void> {
    try {
      await unlink(filePath);
    } catch (error) {
      if (isMissingFile(error)) {
        return;
      }

      const message =
        error instanceof Error ? error.stack ?? error.message : String(error);
      this.logger.error(`Could not remove uploaded photo at ${filePath}`, message);
      throw new InternalServerErrorException(
        'Could not clean up the uploaded photo',
      );
    }
  }

  private toPaginatedResponse(
    attendances: Attendance[],
    total: number,
    page: number,
    limit: number,
  ) {
    return {
      data: attendances.map((attendance) =>
        this.toPublicAttendance(attendance),
      ),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private toPublicAttendance(attendance: Attendance) {
    return {
      id: attendance.id,
      employeeId: attendance.employeeId,
      employeeName: attendance.employeeName,
      attendanceDate: attendance.attendanceDate,
      attendedAt: attendance.attendedAt,
      photoPath: attendance.photoPath,
      photoUrl: `/uploads/${attendance.photoPath}`,
      notes: attendance.notes,
      createdAt: attendance.createdAt,
    };
  }
}

function getJakartaDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: JAKARTA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;

  if (!year || !month || !day) {
    throw new Error('Could not determine the attendance date in Asia/Jakarta');
  }

  return `${year}-${month}-${day}`;
}

function isDuplicateEntry(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    typeof error.driverError === 'object' &&
    error.driverError !== null &&
    'code' in error.driverError &&
    error.driverError.code === 'ER_DUP_ENTRY'
  );
}

function isMissingFile(error: unknown): error is NodeJS.ErrnoException {
  return (
    error instanceof Error &&
    'code' in error &&
    error.code === 'ENOENT'
  );
}
