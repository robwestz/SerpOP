import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  BadRequestException,
} from '@nestjs/common';
import { Response } from 'express';

/**
 * Validation Exception Filter
 *
 * Formats validation errors from class-validator into a consistent format
 */
@Catch(BadRequestException)
export class ValidationExceptionFilter implements ExceptionFilter {
  catch(exception: BadRequestException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    // Check if it's a validation error
    if (
      typeof exceptionResponse === 'object' &&
      Array.isArray((exceptionResponse as any).message)
    ) {
      const validationErrors = (exceptionResponse as any).message;

      // Transform validation errors into a more user-friendly format
      const formattedErrors = validationErrors.reduce((acc: any, error: string) => {
        // Parse validation error message
        // Format: "propertyName must be valid"
        const match = error.match(/^(\w+)\s+(.+)$/);
        if (match) {
          const [, field, message] = match;
          if (!acc[field]) {
            acc[field] = [];
          }
          acc[field].push(message);
        }
        return acc;
      }, {});

      response.status(status).json({
        statusCode: status,
        timestamp: new Date().toISOString(),
        error: 'ValidationError',
        message: 'Validation failed',
        errors: formattedErrors,
      });
    } else {
      // Not a validation error, pass through
      response.status(status).json({
        statusCode: status,
        timestamp: new Date().toISOString(),
        error: 'BadRequest',
        message:
          typeof exceptionResponse === 'string'
            ? exceptionResponse
            : (exceptionResponse as any).message || 'Bad request',
      });
    }
  }
}
