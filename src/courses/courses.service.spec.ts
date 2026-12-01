import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuthenticatedUser } from '../auth/jwt/jwt-payload.interface';
import { UserRole } from '../auth/roles/user-role.enum';
import { CoursesService } from './courses.service';
import { UpdateCourseDto } from './dto/create-course.dto';
import { CourseQueryDto } from './dto/course-query.dto';
import { Courses } from './entities/course.entity';

describe('CoursesService', () => {
  let service: CoursesService;
  let repository: {
    findAndCount: jest.Mock;
    findOneBy: jest.Mock;
    save: jest.Mock;
  };

  beforeEach(async () => {
    repository = {
      findAndCount: jest.fn(),
      findOneBy: jest.fn(),
      save: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoursesService,
        { provide: getRepositoryToken(Courses), useValue: repository },
      ],
    }).compile();

    service = module.get<CoursesService>(CoursesService);
    jest.clearAllMocks();
  });

  it('filters and sorts the requested course page', async () => {
    // Arrange
    const query = Object.assign(new CourseQueryDto(), {
      level: 'beginner',
      page: 2,
      limit: 5,
      sortBy: 'title' as const,
      order: 'DESC' as const,
    });
    const courses = [{ id: 8, title: 'NestJS', level: 'beginner' } as Courses];
    repository.findAndCount.mockResolvedValue([courses, 6]);

    // Act
    const result = await service.findAll(query);

    // Assert
    expect(repository.findAndCount).toHaveBeenCalledWith({
      where: { level: 'beginner' },
      order: { title: 'DESC', id: 'DESC' },
      skip: 5,
      take: 5,
    });
    expect(result).toEqual({
      items: courses,
      meta: { total: 6, page: 2, limit: 5, totalPages: 2 },
    });
  });

  it('allows the owner teacher to update a course', async () => {
    // Arrange
    const course = {
      id: 7,
      title: 'NestJS',
      level: 'beginner',
      createdByUserId: 4,
    } as Courses;
    const actor: AuthenticatedUser = {
      id: 4,
      email: 'teacher@example.com',
      role: UserRole.TEACHER,
    };
    const changes: UpdateCourseDto = { title: 'NestJS avanzado' };
    repository.findOneBy.mockResolvedValue(course);
    repository.save.mockImplementation(async (value: Courses) => value);

    // Act
    const result = await service.update(7, changes, actor);

    // Assert
    expect(result.title).toBe('NestJS avanzado');
    expect(repository.findOneBy).toHaveBeenCalledWith({ id: 7 });
    expect(repository.save).toHaveBeenCalledWith(course);
  });

  it('rejects an update when the course does not exist', async () => {
    // Arrange
    repository.findOneBy.mockResolvedValue(null);
    const actor: AuthenticatedUser = {
      id: 4,
      email: 'teacher@example.com',
      role: UserRole.TEACHER,
    };

    // Act and Assert
    await expect(service.update(404, { title: 'Cambio' }, actor)).rejects.toThrow(
      NotFoundException,
    );
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('rejects an update from a different teacher without saving', async () => {
    // Arrange
    repository.findOneBy.mockResolvedValue({
      id: 7,
      title: 'NestJS',
      level: 'beginner',
      createdByUserId: 4,
    } as Courses);
    const actor: AuthenticatedUser = {
      id: 9,
      email: 'other-teacher@example.com',
      role: UserRole.TEACHER,
    };

    // Act and Assert
    await expect(
      service.update(7, { title: 'Cambio' }, actor),
    ).rejects.toThrow(ForbiddenException);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('allows an admin to update a course owned by another teacher', async () => {
    // Arrange
    const course = {
      id: 7,
      title: 'NestJS',
      level: 'beginner',
      createdByUserId: 4,
    } as Courses;
    const admin: AuthenticatedUser = {
      id: 20,
      email: 'admin@example.com',
      role: UserRole.ADMIN,
    };
    repository.findOneBy.mockResolvedValue(course);
    repository.save.mockImplementation(async (value: Courses) => value);

    // Act
    const result = await service.update(7, { title: 'NestJS administrado' }, admin);

    // Assert
    expect(result.title).toBe('NestJS administrado');
    expect(repository.save).toHaveBeenCalledWith(course);
  });
});
