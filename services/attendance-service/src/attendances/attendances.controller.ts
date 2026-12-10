import {
  BadRequestException,
  Body,
  Controller,
  Get,
  MaxFileSizeValidator,
  ParseFilePipe,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { diskStorage } from 'multer';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AuthenticatedUser } from '../common/authenticated-user.interface.js';
import { Roles } from '../common/roles.decorator.js';
import { RolesGuard } from '../common/roles.guard.js';
import { EmployeeRole } from '../auth/jwt.strategy.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AttendancesService } from './attendances.service.js';
import { ListAttendancesDto } from './dto/list-attendances.dto.js';
import { ListMyAttendancesDto } from './dto/list-my-attendances.dto.js';
import { SubmitAttendanceDto } from './dto/submit-attendance.dto.js';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}

@Controller('attendances')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AttendancesController {
  constructor(private readonly attendancesService: AttendancesService) {}

  @Post()
  @Roles(EmployeeRole.EMPLOYEE)
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: diskStorage({
        destination: (_request, _file, callback) => {
          const destination = resolve(
            process.env.UPLOAD_DIR || './uploads',
            'attendance',
          );
          try {
            mkdirSync(destination, { recursive: true });
            callback(null, destination);
          } catch (error) {
            callback(
              error instanceof Error ? error : new Error(String(error)),
              destination,
            );
          }
        },
        filename: (request, file, callback) => {
          if (!['image/jpeg', 'image/png'].includes(file.mimetype)) {
            callback(
              new BadRequestException('Only JPEG and PNG photos are allowed'),
              '',
            );
            return;
          }

          const authenticatedRequest = request as AuthenticatedRequest;
          const extension = file.mimetype === 'image/png' ? '.png' : '.jpg';
          callback(
            null,
            `${authenticatedRequest.user.id}-${Date.now()}${extension}`,
          );
        },
      }),
      limits: { fileSize: MAX_PHOTO_BYTES },
      fileFilter: (_request, file, callback) => {
        if (!['image/jpeg', 'image/png'].includes(file.mimetype)) {
          callback(
            new BadRequestException('Only JPEG and PNG photos are allowed'),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  submit(
    @Req() request: AuthenticatedRequest,
    @Body() body: SubmitAttendanceDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [new MaxFileSizeValidator({ maxSize: MAX_PHOTO_BYTES })],
      }),
    )
    photo: Express.Multer.File,
  ) {
    return this.attendancesService.submit(request.user, body, photo);
  }

  @Get('me')
  @Roles(EmployeeRole.EMPLOYEE)
  getMyHistory(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListMyAttendancesDto,
  ) {
    return this.attendancesService.getMyHistory(request.user.id, query);
  }

  @Get()
  @Roles(EmployeeRole.ADMIN)
  listAll(@Query() query: ListAttendancesDto) {
    return this.attendancesService.listAll(query);
  }
}
