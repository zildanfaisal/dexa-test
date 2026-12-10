    import { ConflictException } from '@nestjs/common';
    import { Test, TestingModule } from '@nestjs/testing';
    import { getRepositoryToken } from '@nestjs/typeorm';
    import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
    import { tmpdir } from 'node:os';
    import { join } from 'node:path';
    import { Readable } from 'node:stream';
    import { EmployeeRole } from '../auth/jwt.strategy.js';
    import type { AuthenticatedUser } from '../common/authenticated-user.interface.js';
    import { Attendance } from './attendance.entity.js';
    import { AttendancesService } from './attendances.service.js';

    describe('AttendancesService', () => {
      let attendancesService: AttendancesService;
      let uploadDirectory: string;
      let photoPath: string;
      const findOneBy = vi.fn();
      const create = vi.fn();
      const save = vi.fn();
      const user: AuthenticatedUser = {
        id: 8,
        name: 'Test Employee',
        role: EmployeeRole.EMPLOYEE,
      };

      beforeEach(async () => {
        uploadDirectory = await mkdtemp(join(tmpdir(), 'attendance-service-'));
        photoPath = join(uploadDirectory, '8-test.jpg');
        await writeFile(photoPath, Buffer.from([0xff, 0xd8, 0xff, 0x00]));
        findOneBy.mockReset();
        create
          .mockReset()
          .mockImplementation((values) => Object.assign(new Attendance(), values));
        save.mockReset();
        const app: TestingModule = await Test.createTestingModule({
          providers: [
            AttendancesService,
            {
              provide: getRepositoryToken(Attendance),
              useValue: { findOneBy, create, save },
            },
          ],
        }).compile();

        attendancesService = app.get<AttendancesService>(AttendancesService);
      });

      afterEach(async () => {
        await rm(uploadDirectory, { recursive: true, force: true });
      });

      it('creates attendance using server time and a safe photo URL', async () => {
        findOneBy.mockResolvedValue(null);
        save.mockImplementation(async (attendance: Attendance) =>
          Object.assign(attendance, {
            id: 1,
            createdAt: new Date(),
          }),
        );

        const result = await attendancesService.submit(
          user,
          { notes: 'Working from home' },
          createUploadedPhoto(photoPath),
        );

        const savedAttendance = create.mock.calls[0][0] as Attendance;
        const jakartaDateParts = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Jakarta',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).formatToParts(savedAttendance.attendedAt);
        const jakartaDate = `${jakartaDateParts.find((part) => part.type === 'year')?.value}-${jakartaDateParts.find((part) => part.type === 'month')?.value}-${jakartaDateParts.find((part) => part.type === 'day')?.value}`;

        expect(savedAttendance.attendanceDate).toBe(jakartaDate);
        expect(savedAttendance.employeeId).toBe(user.id);
        expect(savedAttendance.employeeName).toBe(user.name);
        expect(savedAttendance.attendedAt).toBeInstanceOf(Date);
        expect(result.photoUrl).toBe('/uploads/attendance/8-123.jpg');
        await expect(readFile(photoPath)).resolves.toBeDefined();
      });

      it('rejects a second daily attendance and removes its uploaded photo', async () => {
        findOneBy.mockResolvedValue(new Attendance());

        await expect(
          attendancesService.submit(user, {}, createUploadedPhoto(photoPath)),
        ).rejects.toBeInstanceOf(ConflictException);
        expect(save).not.toHaveBeenCalled();
        await expect(readFile(photoPath)).rejects.toMatchObject({ code: 'ENOENT' });
      });

      it('rejects image data that does not match its MIME type', async () => {
        await writeFile(photoPath, Buffer.from('not an image'));

        await expect(
          attendancesService.submit(user, {}, createUploadedPhoto(photoPath, 12)),
        ).rejects.toThrow('valid JPEG or PNG');
        expect(save).not.toHaveBeenCalled();
        await expect(readFile(photoPath)).rejects.toMatchObject({ code: 'ENOENT' });
      });
    });

    function createUploadedPhoto(
      path: string,
      size = 4,
    ): Express.Multer.File {
      return {
        fieldname: 'photo',
        originalname: 'user-supplied-name.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size,
        stream: Readable.from([]),
        destination: '',
        filename: '8-123.jpg',
        path,
        buffer: Buffer.alloc(0),
      };
    }
