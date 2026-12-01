import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { CoursesService } from './courses.service';
import { CreateCourseDto, UpdateCourseDto } from './dto/create-course.dto';
import { CourseQueryDto } from './dto/course-query.dto';
import { ParsePositiveIntPipe } from '../common/pipes/parse-positive-int.pipe';
import { JwtAuthGuard } from '../auth/jwt/jwt-auth.guard';
import { RolesGuard } from '../auth/roles/roles.guard';
import { Roles } from '../auth/roles/roles.decorator';
import { UserRole } from '../auth/roles/user-role.enum';
import type { AuthenticatedUser } from '../auth/jwt/jwt-payload.interface';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiHttpErrorResponse } from '../common/dto/http-error-response.dto';
import { CoursePageResponseDto, CourseResponseDto } from './dto/course-response.dto';

type AuthenticatedRequest = Request & { user: AuthenticatedUser };

@Controller('courses')
@ApiTags('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista cursos paginados', description: 'Admite filtros por nivel y ordenamiento. page inicia en 1 y limit acepta de 1 a 50.' })
  @ApiResponse({ status: 200, description: 'Página de cursos.', type: CoursePageResponseDto })
  @ApiHttpErrorResponse(400, 'Parámetros de consulta inválidos.', '/v1/courses', {
    message: ['page debe ser al menos 1'],
    error: 'Bad Request',
    statusCode: 400,
  })
  @ApiHttpErrorResponse(500, 'Error interno con mensaje genérico.', '/v1/courses', 'Internal server error')
  findAll(@Query() query: CourseQueryDto) {
    return this.coursesService.findAll(query);
  }

  @Get(':id') //ese : es para que en la URL no se revuelva todo y sea confuso, el nombre real es 'id'
  @ApiOperation({ summary: 'Obtiene un curso por ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Curso encontrado.', type: CourseResponseDto })
  @ApiHttpErrorResponse(400, 'El ID debe ser un entero positivo.', '/v1/courses/1', {
    message: ['El id debe ser un entero positivo'],
    error: 'Bad Request',
    statusCode: 400,
  })
  @ApiHttpErrorResponse(404, 'El curso no existe.', '/v1/courses/1', 'El curso con id 1 no existe')
  @ApiHttpErrorResponse(500, 'Error interno con mensaje genérico.', '/v1/courses/1', 'Internal server error')
  findOne(@Param('id', ParsePositiveIntPipe) id: number) {
    return this.coursesService.findOne(id);
  }

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crea un curso', description: 'Requiere un usuario teacher o admin autenticado. El propietario docente se obtiene del token.' })
  @ApiResponse({ status: 201, description: 'Curso creado.', type: CourseResponseDto })
  @ApiHttpErrorResponse(400, 'El cuerpo no cumple el DTO o incluye propiedades desconocidas.', '/v1/courses', {
    message: ['title should not be empty'],
    error: 'Bad Request',
    statusCode: 400,
  })
  @ApiHttpErrorResponse(401, 'Falta un Bearer JWT válido.', '/v1/courses', 'Unauthorized')
  @ApiHttpErrorResponse(403, 'El rol no permite crear cursos.', '/v1/courses', 'Forbidden resource')
  @ApiHttpErrorResponse(500, 'Error interno con mensaje genérico.', '/v1/courses', 'Internal server error')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  create(@Body() body: CreateCourseDto, @Req() request: AuthenticatedRequest) {
    return this.coursesService.create(body, request.user);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualiza un curso', description: 'Requiere Bearer JWT. Un teacher solo puede actualizar sus cursos; admin puede actualizar cualquiera.' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Curso actualizado.', type: CourseResponseDto })
  @ApiHttpErrorResponse(400, 'ID o cuerpo inválido.', '/v1/courses/1', {
    message: ['El id debe ser un entero positivo'],
    error: 'Bad Request',
    statusCode: 400,
  })
  @ApiHttpErrorResponse(401, 'Falta un Bearer JWT válido.', '/v1/courses/1', 'Unauthorized')
  @ApiHttpErrorResponse(403, 'El rol no permite actualizar o el teacher no es propietario.', '/v1/courses/1', 'Forbidden resource')
  @ApiHttpErrorResponse(404, 'El curso no existe.', '/v1/courses/1', 'El curso con id 1 no existe')
  @ApiHttpErrorResponse(500, 'Error interno con mensaje genérico.', '/v1/courses/1', 'Internal server error')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.TEACHER)
  update(
    @Param('id', ParsePositiveIntPipe) id: number,
    @Body() body: UpdateCourseDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.coursesService.update(id, body, request.user);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Elimina un curso', description: 'Requiere Bearer JWT con rol admin.' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Curso eliminado.', type: CourseResponseDto })
  @ApiHttpErrorResponse(400, 'El ID debe ser un entero positivo.', '/v1/courses/1', {
    message: ['El id debe ser un entero positivo'],
    error: 'Bad Request',
    statusCode: 400,
  })
  @ApiHttpErrorResponse(401, 'Falta un Bearer JWT válido.', '/v1/courses/1', 'Unauthorized')
  @ApiHttpErrorResponse(403, 'Se requiere rol admin.', '/v1/courses/1', 'Forbidden resource')
  @ApiHttpErrorResponse(404, 'El curso no existe.', '/v1/courses/1', 'El curso con id 1 no existe')
  @ApiHttpErrorResponse(500, 'Error interno con mensaje genérico.', '/v1/courses/1', 'Internal server error')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParsePositiveIntPipe) id: number) {
    return this.coursesService.remove(id);
  }
}
