import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt/jwt-auth.guard';
import { CoursesService } from '../courses.service';
import { CourseGraphqlType } from './course.graphql-type';
import { Courses } from '../entities/course.entity';

@Resolver(() => CourseGraphqlType)
export class CoursesResolver {
  constructor(private readonly coursesService: CoursesService) {}

  @Query(() => CourseGraphqlType, {
    name: 'course',
    description: 'Obtiene un curso existente por su ID. Requiere un JWT válido.',
  })
  @UseGuards(JwtAuthGuard)
  findCourse(
    @Args('id', {
      type: () => Int,
      description: 'ID positivo del curso que se desea consultar.',
    })
    id: number,
  ): Promise<Courses> {
    return this.coursesService.findOne(id);
  }
}
