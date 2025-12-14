import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Attendance, AttendanceDocument } from './attendance.schema';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { AttendanceQueryDto } from './dto/attendance-query.dto';
import { Student, StudentDocument } from 'src/student/schemas/student.schema';

function timeToMinutes(value: string): number {
  const [h, m] = value.split(':').map((n) => Number(n));
  return h * 60 + m;
}

function normalizeDateOnly(date: Date): Date {
  // Keep the date value as-is (input is expected as YYYY-MM-DD).
  // Ensure it's a valid date.
  if (Number.isNaN(date.getTime())) {
    throw new BadRequestException('Invalid attendanceDate');
  }
  return date;
}

@Injectable()
export class AttendanceService {
  constructor(
    @InjectModel(Attendance.name)
    private readonly attendanceModel: Model<AttendanceDocument>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocument>,
  ) {}

  private async assertStudentMatchesClassAndBatch(params: {
    studentId: string;
    classId: string;
    batchId: string;
  }): Promise<void> {
    const { studentId, classId, batchId } = params;

    if (!Types.ObjectId.isValid(studentId)) {
      throw new BadRequestException('Invalid student ID');
    }
    if (!Types.ObjectId.isValid(classId)) {
      throw new BadRequestException('Invalid class ID');
    }
    if (!Types.ObjectId.isValid(batchId)) {
      throw new BadRequestException('Invalid batch ID');
    }

    const student = await this.studentModel
      .findById(studentId)
      .select('class batch')
      .exec();

    if (!student) {
      throw new NotFoundException(`Student with ID ${studentId} not found`);
    }

    const studentClass = student.class?.toString();
    const studentBatch = student.batch?.toString();

    if (studentClass !== classId) {
      throw new BadRequestException(
        'Selected class does not match the student class',
      );
    }

    if (studentBatch !== batchId) {
      throw new BadRequestException(
        'Selected batch does not match the student batch',
      );
    }
  }

  private validateTimes(dto: {
    classStartingTime?: string;
    classEndingTime?: string;
  }) {
    const { classStartingTime, classEndingTime } = dto;
    if (classStartingTime && classEndingTime) {
      if (timeToMinutes(classStartingTime) >= timeToMinutes(classEndingTime)) {
        throw new BadRequestException(
          'classStartingTime must be before classEndingTime',
        );
      }
    }
  }

  async create(dto: CreateAttendanceDto, createdBy: string): Promise<Attendance> {
    if (!Types.ObjectId.isValid(createdBy)) {
      throw new BadRequestException('Invalid user ID');
    }

    this.validateTimes(dto);

    await this.assertStudentMatchesClassAndBatch({
      studentId: dto.student,
      classId: dto.class,
      batchId: dto.batch,
    });

    const attendanceDate = normalizeDateOnly(new Date(dto.attendanceDate));

    // Check duplicates
    const existing = await this.attendanceModel.findOne({
      student: new Types.ObjectId(dto.student),
      batch: new Types.ObjectId(dto.batch),
      attendanceDate,
    });

    if (existing) {
      throw new ConflictException(
        'Attendance already exists for this student, batch and date',
      );
    }

    try {
      const attendance = new this.attendanceModel({
        class: new Types.ObjectId(dto.class),
        batch: new Types.ObjectId(dto.batch),
        student: new Types.ObjectId(dto.student),
        attendanceDate,
        classStartingTime: dto.classStartingTime,
        classEndingTime: dto.classEndingTime,
        attendanceType: dto.attendanceType,
        note: dto.note,
        isActive: dto.isActive ?? true,
        createdBy: new Types.ObjectId(createdBy),
      });

      return await attendance.save();
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException(
          'Attendance already exists for this student, batch and date',
        );
      }
      throw error;
    }
  }

  async findAll(query: AttendanceQueryDto): Promise<{
    data: Attendance[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const {
      search,
      class: classId,
      batch: batchId,
      student: studentId,
      attendanceType,
      dateFrom,
      dateTo,
      isActive,
      createdBy,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;
    const filter: any = {};

    if (classId) filter.class = new Types.ObjectId(classId);
    if (batchId) filter.batch = new Types.ObjectId(batchId);
    if (studentId) filter.student = new Types.ObjectId(studentId);
    if (attendanceType) filter.attendanceType = attendanceType;

    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }

    if (createdBy) {
      filter.createdBy = new Types.ObjectId(createdBy);
    }

    if (dateFrom || dateTo) {
      const from = dateFrom ? new Date(dateFrom) : new Date('1970-01-01');
      const to = dateTo ? new Date(dateTo) : new Date('2999-12-31');

      if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
        throw new BadRequestException('Invalid dateFrom/dateTo');
      }

      // inclusive end-of-day for dateTo
      const toInclusive = new Date(to);
      toInclusive.setHours(23, 59, 59, 999);

      filter.attendanceDate = { $gte: from, $lte: toInclusive };
    }

    if (search) {
      // Search in note OR in student fields (registrationId / nameEnglish)
      const studentMatches = await this.studentModel
        .find({
          $or: [
            { nameEnglish: { $regex: search, $options: 'i' } },
            { registrationId: { $regex: search, $options: 'i' } },
          ],
        })
        .select('_id')
        .limit(500)
        .exec();

      const studentIds = studentMatches.map((s) => s._id);

      filter.$or = [
        { note: { $regex: search, $options: 'i' } },
        ...(studentIds.length
          ? [{ student: { $in: studentIds } }]
          : []),
      ];

      // If no possible match (no students + no note), fast return
      if (studentIds.length === 0) {
        // still allow note search; if search is only for student and no note exists,
        // Mongo will just return empty — OK.
      }
    }

    const total = await this.attendanceModel.countDocuments(filter);

    const data = await this.attendanceModel
      .find(filter)
      .populate('class', 'classname')
      .populate('batch', 'batchName sessionYear')
      .populate('student', 'registrationId nameEnglish')
      .populate({ path: 'createdBy', select: 'username email adName role' })
      .populate({ path: 'updatedBy', select: 'username email adName role' })
      .skip(skip)
      .limit(limit)
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .exec();

    return {
      data,
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<Attendance> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid attendance ID');
    }

    const attendance = await this.attendanceModel
      .findById(id)
      .populate('class', 'classname')
      .populate('batch', 'batchName sessionYear')
      .populate('student', 'registrationId nameEnglish')
      .populate({ path: 'createdBy', select: 'username email adName role' })
      .populate({ path: 'updatedBy', select: 'username email adName role' })
      .exec();

    if (!attendance) {
      throw new NotFoundException(`Attendance with ID ${id} not found`);
    }

    return attendance;
  }

  async update(
    id: string,
    dto: UpdateAttendanceDto,
    updatedBy: string,
  ): Promise<Attendance> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid attendance ID');
    }

    if (!Types.ObjectId.isValid(updatedBy)) {
      throw new BadRequestException('Invalid user ID');
    }

    const existing = await this.attendanceModel.findById(id).exec();
    if (!existing) {
      throw new NotFoundException(`Attendance with ID ${id} not found`);
    }

    this.validateTimes(dto);

    const classId = dto.class || existing.class.toString();
    const batchId = dto.batch || existing.batch.toString();
    const studentId = dto.student || existing.student.toString();

    await this.assertStudentMatchesClassAndBatch({
      studentId,
      classId,
      batchId,
    });

    const attendanceDate = dto.attendanceDate
      ? normalizeDateOnly(new Date(dto.attendanceDate))
      : existing.attendanceDate;

    // Duplicate check if key fields changed
    const wouldDuplicate = await this.attendanceModel.findOne({
      _id: { $ne: new Types.ObjectId(id) },
      student: new Types.ObjectId(studentId),
      batch: new Types.ObjectId(batchId),
      attendanceDate,
    });

    if (wouldDuplicate) {
      throw new ConflictException(
        'Attendance already exists for this student, batch and date',
      );
    }

    const updateData: any = {
      ...dto,
      class: new Types.ObjectId(classId),
      batch: new Types.ObjectId(batchId),
      student: new Types.ObjectId(studentId),
      attendanceDate,
      updatedBy: new Types.ObjectId(updatedBy),
    };

    const updated = await this.attendanceModel
      .findByIdAndUpdate(id, updateData, { new: true, runValidators: true })
      .populate('class', 'classname')
      .populate('batch', 'batchName sessionYear')
      .populate('student', 'registrationId nameEnglish')
      .populate({ path: 'createdBy', select: 'username email adName role' })
      .populate({ path: 'updatedBy', select: 'username email adName role' })
      .exec();

    if (!updated) {
      throw new NotFoundException(`Attendance with ID ${id} not found`);
    }

    return updated;
  }

  async remove(id: string): Promise<void> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid attendance ID');
    }

    const deleted = await this.attendanceModel.findByIdAndDelete(id).exec();

    if (!deleted) {
      throw new NotFoundException(`Attendance with ID ${id} not found`);
    }
  }
}
