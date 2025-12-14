import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { AttendanceType } from '../attendance.schema';

export class CreateAttendanceDto {
  @ApiProperty({ description: 'Class ID', example: '507f1f77bcf86cd799439011' })
  @IsMongoId()
  @IsNotEmpty()
  class: string;

  @ApiProperty({ description: 'Batch ID', example: '507f1f77bcf86cd799439012' })
  @IsMongoId()
  @IsNotEmpty()
  batch: string;

  @ApiProperty({ description: 'Student ID', example: '507f1f77bcf86cd799439013' })
  @IsMongoId()
  @IsNotEmpty()
  student: string;

  @ApiProperty({ description: 'Attendance date', example: '2025-12-14' })
  @IsDateString()
  @IsNotEmpty()
  attendanceDate: string;

  @ApiPropertyOptional({ description: 'Class start time (HH:mm)', example: '09:00' })
  @IsString()
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'classStartingTime must be in format HH:mm' })
  classStartingTime?: string;

  @ApiPropertyOptional({ description: 'Class end time (HH:mm)', example: '10:30' })
  @IsString()
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'classEndingTime must be in format HH:mm' })
  classEndingTime?: string;

  @ApiPropertyOptional({ enum: AttendanceType, default: AttendanceType.PRESENT })
  @IsEnum(AttendanceType)
  @IsOptional()
  attendanceType?: AttendanceType;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  note?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
