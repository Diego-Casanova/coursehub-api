import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CourseResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Introducción a NestJS' })
  title: string;

  @ApiProperty({ enum: ['beginner', 'intermediate', 'advanced'], example: 'beginner' })
  level: string;

  @ApiPropertyOptional({ example: 7, nullable: true, description: 'ID de la cuenta docente propietaria; null para cursos creados por administración.' })
  createdByUserId: number | null;
}

export class CoursePageResponseDto {
  @ApiProperty({ type: [CourseResponseDto] })
  items: CourseResponseDto[];

  @ApiProperty({
    example: { total: 25, page: 1, limit: 10, totalPages: 3 },
    properties: {
      total: { type: 'number' },
      page: { type: 'number' },
      limit: { type: 'number' },
      totalPages: { type: 'number' },
    },
  })
  meta: { total: number; page: number; limit: number; totalPages: number };
}
