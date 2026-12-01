import { ExecutionContext } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { GqlExecutionContext } from '@nestjs/graphql';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { JwtAuthGuard } from '../../auth/jwt/jwt-auth.guard';
import { CoursesService } from '../courses.service';
import { CourseGraphqlType } from './course.graphql-type';
import { CoursesResolver } from './courses.resolver';

describe('CoursesResolver', () => {
  const course: CourseGraphqlType = {
    id: 1,
    title: 'Introducción a NestJS',
    level: 'beginner',
    createdByUserId: null,
  };
  const coursesService = { findOne: jest.fn() };
  let resolver: CoursesResolver;

  beforeEach(() => {
    jest.clearAllMocks();
    coursesService.findOne.mockResolvedValue(course);
    resolver = new CoursesResolver(coursesService as unknown as CoursesService);
  });

  it('protects the course query with the GraphQL JWT guard', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      CoursesResolver.prototype.findCourse,
    );

    expect(guards).toContain(JwtAuthGuard);
  });

  it('loads an existing course through CoursesService', async () => {
    await expect(resolver.findCourse(1)).resolves.toEqual(course);
    expect(coursesService.findOne).toHaveBeenCalledWith(1);
  });

  it('gives Passport the request from the GraphQL context', () => {
    const request = { headers: { authorization: 'Bearer test-token' } };
    const gqlContext = { getContext: () => ({ req: request }) };
    const createContext = jest
      .spyOn(GqlExecutionContext, 'create')
      .mockReturnValue(gqlContext as unknown as GqlExecutionContext);
    const guard = new JwtAuthGuard();
    const executionContext = {
      getType: () => 'graphql',
    } as unknown as ExecutionContext;

    expect(guard.getRequest(executionContext)).toBe(request);
    expect(createContext).toHaveBeenCalledTimes(1);
  });
});
