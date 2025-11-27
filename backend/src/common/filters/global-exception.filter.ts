import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

/**
 * Global Exception Filter
 *
 * Catches all exceptions and returns a consistent error response format
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = response<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let error = 'InternalServerError';
    let details: any = undefined;

    // Handle HTTP exceptions
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        message = (exceptionResponse as any).message || message;
        error = (exceptionResponse as any).error || error;
        details = (exceptionResponse as any).details;
      }
    }
    // Handle TypeORM query errors
    else if (exception instanceof QueryFailedError) {
      status = HttpStatus.BAD_REQUEST;
      message = 'Database query failed';
      error = 'QueryFailedError';

      // Parse specific database errors
      const dbError = exception as any;
      if (dbError.code === '23505') {
        // Unique constraint violation
        message = 'Duplicate entry detected';
        error = 'DuplicateEntryError';
        details = {
          constraint: dbError.constraint,
          table: dbError.table,
        };
      } else if (dbError.code === '23503') {
        // Foreign key constraint violation
        message = 'Referenced record not found';
        error = 'ForeignKeyError';
      } else if (dbError.code === '23502') {
        // Not null constraint violation
        message = 'Required field is missing';
        error = 'NotNullError';
      }

      // Don't expose raw SQL in production
      if (process.env.NODE_ENV !== 'development') {
        details = undefined;
      }
    }
    // Handle unknown errors
    else if (exception instanceof Error) {
      message = exception.message;
      error = exception.name;

      // Log stack trace for debugging
      this.logger.error(
        `Unhandled exception: ${exception.message}`,
        exception.stack,
      );
    }

    // Build error response
    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      error,
      message,
      ...(details && { details }),
      ...(process.env.NODE_ENV === 'development' && {
        stack: exception instanceof Error ? exception.stack : undefined,
      }),
    };

    // Log error (don't log 4xx client errors at error level)
    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} - ${status} - ${message}`,
        JSON.stringify(errorResponse),
      );
    } else if (status >= 400) {
      this.logger.warn(
        `${request.method} ${request.url} - ${status} - ${message}`,
      );
    }

    // Send response
    response.status(status).json(errorResponse);
  }
}
