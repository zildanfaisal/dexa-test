import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('attendances')
@Index('IDX_attendances_employee_id', ['employeeId'])
@Index('UQ_attendances_employee_date', ['employeeId', 'attendanceDate'], {
  unique: true,
})
export class Attendance {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'employee_id', type: 'int', unsigned: true })
  employeeId!: number;

  @Column({ name: 'employee_name', type: 'varchar', length: 100 })
  employeeName!: string;

  @Column({ name: 'attendance_date', type: 'date' })
  attendanceDate!: string;

  @Column({ name: 'attended_at', type: 'datetime' })
  attendedAt!: Date;

  @Column({ name: 'photo_path', type: 'varchar', length: 255 })
  photoPath!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  notes!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt!: Date;
}
