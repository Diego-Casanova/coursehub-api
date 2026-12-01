import { IsIn, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CourseQueryDto extends PaginationQueryDto {
  @IsOptional()
  @ApiPropertyOptional({ enum: ['beginner', 'intermediate', 'advanced'] })
  @IsString()
  @IsIn(['beginner', 'intermediate', 'advanced'], {
    message: 'level no es válido',
  })
  level?: string;
 
  @IsOptional()
  @ApiPropertyOptional({ enum: ['id', 'title', 'level'], default: 'id' })
  @IsIn(['id', 'title', 'level'], {
    message: 'sortBy debe ser id, title o level',
  })
  sortBy: 'id' | 'title' | 'level' = 'id';

  @IsOptional()
  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], default: 'ASC' })
  @IsIn(['ASC', 'DESC'], { message: 'order debe ser ASC o DESC' })
  order: 'ASC' | 'DESC' = 'ASC';
}
