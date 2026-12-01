import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { Courses } from './entities/course.entity';
import { AuthModule } from '../auth/auth.module';
import { CoursesResolver } from './graphql/courses.resolver';

@Module({
  imports: [TypeOrmModule.forFeature([Courses]), AuthModule],
  controllers: [CoursesController],
  providers: [CoursesService, CoursesResolver],
  exports: [CoursesService],
})
export class CoursesModule {}
