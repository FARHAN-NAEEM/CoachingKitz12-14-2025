import { PartialType } from '@nestjs/mapped-types';
import { CreateAttendanceDto } from './create-attendance.dto';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';

export class UpdateAttendanceDto extends PartialType(CreateAttendanceDto) {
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
}
