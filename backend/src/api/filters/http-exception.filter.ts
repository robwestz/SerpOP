import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

    // Log error
    const errorLog = {
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      statusCode: status,
      message,
      user: (request as any).user?.userId || 'anonymous',
      ip: request.ip,
    };

    if (status >= 500) {
      this.logger.error('Server error', errorLog);
      if (exception instanceof Error) {
        this.logger.error(exception.stack);
      }
    } else if (status >= 400) {
      this.logger.warn('Client error', errorLog);
    }

    // Format response
    const errorResponse = this.formatErrorResponse(message, status, request);

    response.status(status).json(errorResponse);
  }

  private formatErrorResponse(message: any, statusCode: number, request: Request) {
    // If message is already an object, use it
    if (typeof message === 'object' && message !== null) {
      return {
        success: false,
        statusCode,
        timestamp: new Date().toISOString(),
        path: request.url,
        ...message,
      };
    }

    // Otherwise create standard format
    return {
      success: false,
      statusCode,
      message: typeof message === 'string' ? message : 'An error occurred',
      timestamp: new Date().toISOString(),
      path: request.url,
    };
  }
}
