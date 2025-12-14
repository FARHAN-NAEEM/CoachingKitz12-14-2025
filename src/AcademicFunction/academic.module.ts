import { Module } from '@nestjs/common';
import { ClassModule } from './class/class.module';
import { SubjectModule } from './subject/subject.module';
import { GroupModule } from './group/group.module';
import { BatchModule } from './btach/batch.module';
import { AttendanceModule } from './attendance/attendance.module';

@Module({
  imports: [ClassModule,
    SubjectModule,
    GroupModule,
    BatchModule,
    AttendanceModule
  ],
})
export class AcademicModule {}
