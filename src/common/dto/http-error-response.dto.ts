import { ApiProperty, ApiResponse } from '@nestjs/swagger';

export class HttpErrorResponseDto {
  @ApiProperty({ description: 'Código HTTP de la respuesta.' })
  statusCode: number;

  @ApiProperty({ description: 'Ruta solicitada, sin query string.' })
  path: string;

  @ApiProperty({ format: 'date-time' })
  timestamp: string;

  @ApiProperty({
    oneOf: [
      { type: 'string' },
      {
        type: 'object',
        properties: {
          message: { type: 'array', items: { type: 'string' } },
          error: { type: 'string' },
          statusCode: { type: 'number' },
        },
      },
    ],
    description: 'Mensaje HTTP o detalles de validación. Los errores 500 usan un mensaje genérico.',
  })
  message: string | Record<string, unknown>;
}

export function ApiHttpErrorResponse(
  status: number,
  description: string,
  path: string,
  message: string | Record<string, unknown>,
) {
  return ApiResponse({
    status,
    description,
    type: HttpErrorResponseDto,
    example: {
      statusCode: status,
      path,
      timestamp: '2026-12-01T12:00:00.000Z',
      message,
    },
  });
}
