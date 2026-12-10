import { IsOptional, IsString, MaxLength } from 'class-validator';

export class SubmitAttendanceDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  notes?: string;
}
