import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

const courseLevels = ['beginner', 'intermediate', 'advanced'] as const;

export class CreateCourseDto {
  @ApiProperty({ example: 'Introducción a NestJS', description: 'Título del curso' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ enum: courseLevels, example: 'beginner' })
  @IsIn(courseLevels)
  level: string;
}

export class UpdateCourseDto {
  @ApiPropertyOptional({ example: 'NestJS avanzado' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @ApiPropertyOptional({ enum: courseLevels, example: 'advanced' })
  @IsOptional()
  @IsIn(courseLevels)
  level?: string;
}
