import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import { AuthenticatedUser } from '../auth/jwt/jwt-payload.interface';
import { UserRole } from '../auth/roles/user-role.enum';
import { JwtAuthGuard } from '../auth/jwt/jwt-auth.guard';
import { RolesGuard } from '../auth/roles/roles.guard';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { UpdateCourseDto } from './dto/create-course.dto';

describe('CoursesController.update', () => {
  let controller: CoursesController;
  let coursesService: {
    update: jest.Mock;
  };

  beforeEach(async () => {
    coursesService = { update: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CoursesController],
      providers: [{ provide: CoursesService, useValue: coursesService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({})
      .overrideGuard(RolesGuard)
      .useValue({})
      .compile();

    controller = module.get<CoursesController>(CoursesController);
    jest.clearAllMocks();
  });

  it('delegates update with the id, body, and authenticated user', async () => {
    // Arrange
    const actor: AuthenticatedUser = {
      id: 4,
      email: 'teacher@example.com',
      role: UserRole.TEACHER,
    };
    const dto: UpdateCourseDto = { title: 'NestJS avanzado' };
    const updatedCourse = { id: 7, ...dto };
    coursesService.update.mockResolvedValue(updatedCourse);

    // Act / Assert
    await expect(controller.update(7, dto, { user: actor } as never)).resolves.toEqual(
      updatedCourse,
    );
    expect(coursesService.update).toHaveBeenCalledWith(7, dto, actor);
  });

  it('propagates a forbidden error from the service', async () => {
    // Arrange
    const actor: AuthenticatedUser = {
      id: 9,
      email: 'other-teacher@example.com',
      role: UserRole.TEACHER,
    };
    const dto: UpdateCourseDto = { title: 'Cambio no permitido' };
    const forbidden = new ForbiddenException('You cannot modify this course');
    coursesService.update.mockRejectedValue(forbidden);

    // Act / Assert
    await expect(
      controller.update(7, dto, { user: actor } as never),
    ).rejects.toBe(forbidden);
    expect(coursesService.update).toHaveBeenCalledWith(7, dto, actor);
  });
});
