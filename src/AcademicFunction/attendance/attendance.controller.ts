import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { UserRole } from 'src/shared/interfaces/user.interface';
import { AuthExceptionFilter } from 'src/shared/filters/auth-exception.filter';
import { AttendanceService } from './attendance.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { AttendanceQueryDto } from './dto/attendance-query.dto';
import {
  AttendanceListResponseDto,
  AttendanceResponseDto,
} from './dto/attendance-response.dto';
import { Attendance } from './attendance.schema';

@ApiTags('academic/attendance')
@ApiBearerAuth('JWT-auth')
@Controller('academic/attendance')
@UseGuards(JwtAuthGuard, RolesGuard)
@UseFilters(AuthExceptionFilter)
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.USER_ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Create a student attendance record' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Attendance created successfully',
    type: AttendanceResponseDto,
  })
  async create(
    @Body() dto: CreateAttendanceDto,
    @Req() req: Request,
  ): Promise<AttendanceResponseDto> {
    const user = req.user as any;
    if (!user || !user._id) {
      throw new Error('User authentication failed - no user ID found');
    }

    const created = await this.attendanceService.create(dto, user._id);
    return this.serializeAttendance(created);
  }

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.USER_ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Get attendance records with filtering and pagination' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Attendance list',
    type: AttendanceListResponseDto,
  })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'class', required: false, type: String })
  @ApiQuery({ name: 'batch', required: false, type: String })
  @ApiQuery({ name: 'student', required: false, type: String })
  @ApiQuery({ name: 'attendanceType', required: false, type: String })
  @ApiQuery({ name: 'dateFrom', required: false, type: String, example: '2025-12-01' })
  @ApiQuery({ name: 'dateTo', required: false, type: String, example: '2025-12-31' })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiQuery({ name: 'createdBy', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'sortBy', required: false, type: String, example: 'createdAt' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], example: 'desc' })
  async findAll(
    @Query() query: AttendanceQueryDto,
  ): Promise<AttendanceListResponseDto> {
    const result = await this.attendanceService.findAll(query);

    return {
      data: result.data.map((a) => this.serializeAttendance(a)),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  @Get(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.USER_ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Get one attendance record by ID' })
  @ApiParam({ name: 'id', description: 'Attendance ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Attendance record',
    type: AttendanceResponseDto,
  })
  async findOne(@Param('id') id: string): Promise<AttendanceResponseDto> {
    const attendance = await this.attendanceService.findOne(id);
    return this.serializeAttendance(attendance);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.USER_ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Update an attendance record' })
  @ApiParam({ name: 'id', description: 'Attendance ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Attendance updated successfully',
    type: AttendanceResponseDto,
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateAttendanceDto,
    @Req() req: Request,
  ): Promise<AttendanceResponseDto> {
    const user = req.user as any;
    if (!user || !user._id) {
      throw new Error('User authentication failed - no user ID found');
    }

    const updated = await this.attendanceService.update(id, dto, user._id);
    return this.serializeAttendance(updated);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an attendance record' })
  @ApiParam({ name: 'id', description: 'Attendance ID' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Attendance deleted successfully',
  })
  async remove(@Param('id') id: string): Promise<void> {
    await this.attendanceService.remove(id);
  }

  private serializeAttendance(attendance: any): AttendanceResponseDto {
    const plain = attendance?.toObject ? attendance.toObject({ virtuals: true }) : attendance;

    const getId = (obj: any): string => {
      if (!obj) return '';
      if (typeof obj === 'string') return obj;
      return (obj._id?.toString?.() || obj.id?.toString?.() || obj.toString?.()) as string;
    };

    const safeClass = (obj: any) => {
      if (!obj) return '';
      if (typeof obj === 'string') return obj;
      return {
        _id: getId(obj),
        classname: obj.classname || '',
      };
    };

    const safeBatch = (obj: any) => {
      if (!obj) return '';
      if (typeof obj === 'string') return obj;
      return {
        _id: getId(obj),
        batchName: obj.batchName || '',
        sessionYear: obj.sessionYear,
      };
    };

    const safeStudent = (obj: any) => {
      if (!obj) return '';
      if (typeof obj === 'string') return obj;
      return {
        _id: getId(obj),
        registrationId: obj.registrationId || '',
        nameEnglish: obj.nameEnglish || '',
      };
    };

    const safeUserRequired = (obj: any) => {
      if (!obj) return '';
      if (typeof obj === 'string') return obj;
      return {
        _id: getId(obj),
        username: obj.username || obj.adName || '',
        email: obj.email || '',
        firstName: obj.firstName,
        lastName: obj.lastName,
      };
    };

    const safeUserNullable = (obj: any) => {
      if (obj === null) return null;
      return safeUserRequired(obj);
    };

    return {
      _id: getId(plain),
      class: safeClass(plain.class),
      batch: safeBatch(plain.batch),
      student: safeStudent(plain.student),
      attendanceDate: plain.attendanceDate,
      classStartingTime: plain.classStartingTime,
      classEndingTime: plain.classEndingTime,
      attendanceType: plain.attendanceType,
      note: plain.note,
      isActive: plain.isActive ?? true,
      createdBy: safeUserRequired(plain.createdBy),
      updatedBy: safeUserNullable(plain.updatedBy),
      createdAt: plain.createdAt,
      updatedAt: plain.updatedAt,
    };
  }
}
