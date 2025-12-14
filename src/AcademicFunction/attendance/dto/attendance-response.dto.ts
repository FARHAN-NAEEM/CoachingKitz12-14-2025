import { ApiProperty, ApiPropertyOptional, getSchemaPath } from '@nestjs/swagger';
import { AttendanceType } from '../attendance.schema';

export class AttendanceClassResponse {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  classname: string;
}

export class AttendanceBatchResponse {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  batchName: string;

  @ApiPropertyOptional()
  sessionYear?: string;
}

export class AttendanceStudentResponse {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  registrationId: string;

  @ApiProperty()
  nameEnglish: string;
}

export class AttendanceUserResponse {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  username: string;

  @ApiProperty()
  email: string;

  @ApiPropertyOptional()
  firstName?: string;

  @ApiPropertyOptional()
  lastName?: string;
}

export class AttendanceResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty({
    type: () => Object,
    oneOf: [{ type: 'string' }, { $ref: getSchemaPath(AttendanceClassResponse) }],
  })
  class: string | AttendanceClassResponse;

  @ApiProperty({
    type: () => Object,
    oneOf: [{ type: 'string' }, { $ref: getSchemaPath(AttendanceBatchResponse) }],
  })
  batch: string | AttendanceBatchResponse;

  @ApiProperty({
    type: () => Object,
    oneOf: [{ type: 'string' }, { $ref: getSchemaPath(AttendanceStudentResponse) }],
  })
  student: string | AttendanceStudentResponse;

  @ApiProperty()
  attendanceDate: Date;

  @ApiPropertyOptional()
  classStartingTime?: string;

  @ApiPropertyOptional()
  classEndingTime?: string;

  @ApiProperty({ enum: AttendanceType })
  attendanceType: AttendanceType;

  @ApiPropertyOptional()
  note?: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty({
    type: () => Object,
    oneOf: [{ type: 'string' }, { $ref: getSchemaPath(AttendanceUserResponse) }],
  })
  createdBy: string | AttendanceUserResponse;

  @ApiProperty({
    type: () => Object,
    oneOf: [{ type: 'string' }, { $ref: getSchemaPath(AttendanceUserResponse) }],
  })
  updatedBy: string | AttendanceUserResponse | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class AttendanceListResponseDto {
  @ApiProperty({ type: [AttendanceResponseDto] })
  data: AttendanceResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}
