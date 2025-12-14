import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Batch } from '../btach/batch.schema';
import { Class } from '../class/class.schema';
import { Student } from 'src/student/schemas/student.schema';
import { User } from 'src/users/schemas/user.schema';

export type AttendanceDocument = Attendance & Document;

export enum AttendanceType {
  PRESENT = 'present',
  ABSENT = 'absent',
  LATE = 'late',
  LEAVE = 'leave',
}

@Schema({
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Attendance {
  @Prop({
    type: Types.ObjectId,
    ref: 'Class',
    required: true,
    index: true,
  })
  class: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Batch',
    required: true,
    index: true,
  })
  batch: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Student',
    required: true,
    index: true,
  })
  student: Types.ObjectId;

  @Prop({ required: true, type: Date, index: true })
  attendanceDate: Date;

  // Store time-only values (UI has time pickers)
  @Prop({
    type: String,
    required: false,
    validate: {
      validator: (value: string) => !value || /^([01]\d|2[0-3]):[0-5]\d$/.test(value),
      message: 'classStartingTime must be in format HH:mm',
    },
  })
  classStartingTime?: string;

  @Prop({
    type: String,
    required: false,
    validate: {
      validator: (value: string) => !value || /^([01]\d|2[0-3]):[0-5]\d$/.test(value),
      message: 'classEndingTime must be in format HH:mm',
    },
  })
  classEndingTime?: string;

  @Prop({
    type: String,
    enum: AttendanceType,
    default: AttendanceType.PRESENT,
    index: true,
  })
  attendanceType: AttendanceType;

  @Prop({ type: String, maxlength: 500 })
  note?: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  createdBy: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    default: null,
  })
  updatedBy?: Types.ObjectId | null;

  // Virtual populate helpers (optional)
  classDetails?: Class;
  batchDetails?: Batch;
  studentDetails?: Student;
  createdByUser?: User;
  updatedByUser?: User;
}

export const AttendanceSchema = SchemaFactory.createForClass(Attendance);

// One attendance record per student per batch per day
AttendanceSchema.index(
  { student: 1, batch: 1, attendanceDate: 1 },
  { unique: true },
);

AttendanceSchema.index({ class: 1, batch: 1, attendanceDate: -1 });
AttendanceSchema.index({ createdBy: 1, createdAt: -1 });

AttendanceSchema.virtual('classDetails', {
  ref: 'Class',
  localField: 'class',
  foreignField: '_id',
  justOne: true,
});

AttendanceSchema.virtual('batchDetails', {
  ref: 'Batch',
  localField: 'batch',
  foreignField: '_id',
  justOne: true,
});

AttendanceSchema.virtual('studentDetails', {
  ref: 'Student',
  localField: 'student',
  foreignField: '_id',
  justOne: true,
});

AttendanceSchema.virtual('createdByUser', {
  ref: 'User',
  localField: 'createdBy',
  foreignField: '_id',
  justOne: true,
});

AttendanceSchema.virtual('updatedByUser', {
  ref: 'User',
  localField: 'updatedBy',
  foreignField: '_id',
  justOne: true,
});
